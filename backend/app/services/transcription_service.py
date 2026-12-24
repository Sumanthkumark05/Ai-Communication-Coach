"""
TranscriptionService — Groq Whisper (whisper-large-v3) implementation.

Architecture:
  audio file (WAV/OGG/MP3/WEBM/MP4/M4A/FLAC)
       │
       ▼
  Groq Audio Transcriptions API
  model: whisper-large-v3 (with fallback to whisper-large-v3-turbo if needed)
  response_format: verbose_json
       │
       ▼
  raw transcript text + segment metadata + confidence

Retry policy: up to 3 attempts with exponential backoff for transient failures
(rate limits, timeouts, network glitches). Auth/format/empty errors fail fast with
clear user-facing messages.
"""

import os
import math
import time
import logging
from typing import Optional, Dict, Any, List

from app.config import settings

logger = logging.getLogger("jam_analyzer")

# ── Constants ─────────────────────────────────────────────────────────────────

GROQ_WHISPER_MODEL = settings.GROQ_WHISPER_MODEL or "whisper-large-v3"
GROQ_WHISPER_FALLBACK_MODELS = [
    GROQ_WHISPER_MODEL,
    "whisper-large-v3-turbo",
]
# Deduplicate while preserving order
GROQ_WHISPER_MODELS = list(dict.fromkeys(GROQ_WHISPER_FALLBACK_MODELS))

MAX_RETRY_ATTEMPTS = 3
RETRY_BASE_DELAY_SEC = 1.5       # doubles each attempt: 1.5s -> 3s -> 6s
GROQ_STT_TIMEOUT_SEC = 120.0
GROQ_MAX_FILE_BYTES = 25 * 1024 * 1024  # 25 MB Groq Audio API limit


# ── Typed Transcription Errors ────────────────────────────────────────────────

class TranscriptionError(RuntimeError):
    """Base error for transcription failures with user-safe messages."""


class GroqAuthError(TranscriptionError):
    """Raised when GROQ_API_KEY is missing or rejected (HTTP 401/403)."""


class GroqRateLimitError(TranscriptionError):
    """Raised when Groq Whisper rate limits are exhausted (HTTP 429)."""


class TranscriptionTimeoutError(TranscriptionError):
    """Raised when Groq Whisper requests time out."""


class TranscriptionNetworkError(TranscriptionError):
    """Raised on connectivity/DNS failures reaching Groq API."""


class AudioFileLimitError(TranscriptionError):
    """Raised when audio exceeds Groq's 25 MB upload limit."""


class EmptyTranscriptError(TranscriptionError):
    """Raised when audio contains no recognizable speech."""


def _mime_type_for_audio(audio_path: str) -> str:
    ext = os.path.splitext(audio_path.lower())[1]
    return {
        ".wav": "audio/wav",
        ".mp3": "audio/mpeg",
        ".ogg": "audio/ogg",
        ".oga": "audio/ogg",
        ".opus": "audio/ogg",
        ".webm": "audio/webm",
        ".mp4": "audio/mp4",
        ".m4a": "audio/mp4",
        ".flac": "audio/flac",
        ".aac": "audio/aac",
    }.get(ext, "audio/wav")


# ── TranscriptionService ──────────────────────────────────────────────────────

class TranscriptionService:
    """
    Centralized Speech-to-Text service using Groq Whisper.
    """

    def __init__(self) -> None:
        self._verify_api_key()

    def _verify_api_key(self) -> None:
        """Raise at construction time if GROQ_API_KEY is missing."""
        if not settings.GROQ_API_KEY or not settings.GROQ_API_KEY.strip():
            raise GroqAuthError(
                "Groq API authentication failed: GROQ_API_KEY is not configured."
            )

    def _prepare_audio_for_groq(self, audio_path: str) -> tuple[str, Optional[str]]:
        """
        If the extracted WAV exceeds Groq's 25 MB limit, transcode to compact OGG/MP3
        via PyAV so long sessions still transcribe reliably. Returns (path_to_send, temp_path_to_clean).
        """
        file_size = os.path.getsize(audio_path)
        if file_size <= GROQ_MAX_FILE_BYTES:
            return audio_path, None

        logger.warning(
            f"[GROQ_STT] Audio file {os.path.basename(audio_path)} is {file_size:,} bytes (>25 MB). "
            "Compressing to OGG/Opus before upload..."
        )
        compressed_path = os.path.splitext(audio_path)[0] + "_groq_compact.ogg"
        try:
            import av
            in_container = av.open(audio_path)
            in_stream = next((s for s in in_container.streams if s.type == "audio"), None)
            if not in_stream:
                in_container.close()
                raise AudioFileLimitError("Audio stream missing while compressing large audio file.")

            out_container = av.open(compressed_path, mode="w", format="ogg")
            out_stream = out_container.add_stream("libopus", rate=16000)
            out_stream.bit_rate = 48000
            resampler = av.AudioResampler(format="flt", layout="mono", rate=16000)

            for frame in in_container.decode(in_stream):
                for resampled in resampler.resample(frame):
                    for packet in out_stream.encode(resampled):
                        out_container.mux(packet)
            for packet in out_stream.encode(None):
                out_container.mux(packet)

            out_container.close()
            in_container.close()

            new_size = os.path.getsize(compressed_path)
            if new_size > GROQ_MAX_FILE_BYTES:
                raise AudioFileLimitError(
                    f"Audio file is too large ({new_size / (1024 * 1024):.1f} MB) for Groq Whisper's 25 MB limit."
                )
            return compressed_path, compressed_path
        except AudioFileLimitError:
            if os.path.exists(compressed_path):
                os.remove(compressed_path)
            raise
        except Exception as comp_err:
            if os.path.exists(compressed_path):
                os.remove(compressed_path)
            raise AudioFileLimitError(
                f"Audio file ({file_size / (1024 * 1024):.1f} MB) exceeds Groq Whisper's 25 MB limit: {comp_err}"
            ) from comp_err

    # ── Core transcription ────────────────────────────────────────────────────

    def _call_groq_whisper(self, audio_path: str, model_name: str) -> Dict[str, Any]:
        """
        Single attempt to transcribe an audio file using the Groq SDK.
        """
        from groq import Groq

        audio_size = os.path.getsize(audio_path)
        mime_type = _mime_type_for_audio(audio_path)
        logger.info(
            f"[GROQ_STT] Opening audio: {os.path.basename(audio_path)} "
            f"({audio_size:,} bytes, mime={mime_type}, model={model_name})"
        )

        client = Groq(api_key=settings.GROQ_API_KEY, timeout=GROQ_STT_TIMEOUT_SEC)

        t_start = time.monotonic()

        with open(audio_path, "rb") as audio_file:
            response = client.audio.transcriptions.create(
                file=(os.path.basename(audio_path), audio_file, mime_type),
                model=model_name,
                language="en",
                response_format="verbose_json",
                temperature=0.0,
            )

        latency = time.monotonic() - t_start
        logger.info(f"[GROQ_STT] API call completed in {latency:.2f}s")

        text = ""
        language = "en"
        duration: Optional[float] = None
        segments: Optional[List[Dict[str, Any]]] = None
        confidence: Optional[float] = None

        if hasattr(response, "text"):
            text = (response.text or "").strip()
            language = getattr(response, "language", "en") or "en"
            duration = getattr(response, "duration", None)
            segments_raw = getattr(response, "segments", None)
        elif isinstance(response, dict):
            text = (response.get("text", "") or "").strip()
            language = response.get("language", "en") or "en"
            duration = response.get("duration")
            segments_raw = response.get("segments")
        else:
            text = str(response).strip()
            segments_raw = None

        if segments_raw:
            try:
                if isinstance(segments_raw, list):
                    segments = []
                    confidences = []
                    for seg in segments_raw:
                        if isinstance(seg, dict):
                            seg_data = {
                                "id": seg.get("id"),
                                "start": seg.get("start"),
                                "end": seg.get("end"),
                                "text": (seg.get("text") or "").strip(),
                            }
                            if "avg_logprob" in seg and seg["avg_logprob"] is not None:
                                conf = round(min(1.0, max(0.0, math.exp(float(seg["avg_logprob"])))), 4)
                                seg_data["confidence"] = conf
                                confidences.append(conf)
                            elif "confidence" in seg and seg["confidence"] is not None:
                                conf = float(seg["confidence"])
                                seg_data["confidence"] = conf
                                confidences.append(conf)
                            segments.append(seg_data)
                        elif hasattr(seg, "text"):
                            seg_data = {
                                "id": getattr(seg, "id", None),
                                "start": getattr(seg, "start", None),
                                "end": getattr(seg, "end", None),
                                "text": (getattr(seg, "text", "") or "").strip(),
                            }
                            avg_lp = getattr(seg, "avg_logprob", None)
                            if avg_lp is not None:
                                conf = round(min(1.0, max(0.0, math.exp(float(avg_lp)))), 4)
                                seg_data["confidence"] = conf
                                confidences.append(conf)
                            segments.append(seg_data)
                    if confidences:
                        confidence = round(sum(confidences) / len(confidences), 4)
            except Exception as seg_err:
                logger.warning(f"[GROQ_STT] Could not parse segments: {seg_err}")
                segments = None

        logger.info(
            f"[GROQ_STT] Transcript: {len(text)} chars | "
            f"language={language} | duration={duration}s | "
            f"segments={len(segments) if segments else 0} | "
            f"confidence={confidence} | latency={latency:.2f}s"
        )

        return {
            "text": text,
            "language": language,
            "duration": duration,
            "segments": segments,
            "confidence": confidence,
            "latency_sec": round(latency, 3),
        }

    def _classify_exception(self, exc: Exception) -> tuple[bool, TranscriptionError]:
        """
        Classify SDK/HTTP exceptions into (is_retryable, typed_error).
        """
        err_str = str(exc)
        err_lower = err_str.lower()
        status_code = getattr(exc, "status_code", None)

        if status_code in (401, 403) or "invalid_api_key" in err_lower or "invalid api key" in err_lower or "authentication" in err_lower or "unauthorized" in err_lower:
            return False, GroqAuthError(
                "Groq API authentication failed: Invalid or unauthorized GROQ_API_KEY."
            )

        if status_code == 413 or "file too large" in err_lower or "maximum content size" in err_lower:
            return False, AudioFileLimitError(
                "Uploaded audio exceeds Groq Whisper's 25 MB limit."
            )

        if status_code == 400 and ("format" in err_lower or "could not process file" in err_lower or "invalid media" in err_lower or "unsupported" in err_lower):
            return False, TranscriptionError(
                "Unsupported or corrupted audio file rejected by Groq Whisper."
            )

        if status_code == 429 or "rate_limit" in err_lower or "rate limit" in err_lower or "quota" in err_lower:
            return True, GroqRateLimitError(
                "Groq Whisper rate limit exceeded. Please retry transcription in a moment."
            )

        if "timeout" in err_lower or "timed out" in err_lower or type(exc).__name__ in ("APITimeoutError", "TimeoutError", "ReadTimeout"):
            return True, TranscriptionTimeoutError(
                "Groq Whisper request timed out. Please retry transcription."
            )

        if "connection" in err_lower or "dns" in err_lower or "name resolution" in err_lower or type(exc).__name__ in ("APIConnectionError", "ConnectError"):
            return True, TranscriptionNetworkError(
                "Network error reaching Groq Whisper API. Check your internet connection and retry."
            )

        return True, TranscriptionError(f"Transcription service failure: {err_str}")

    # ── Public API ────────────────────────────────────────────────────────────

    def transcribe(self, audio_path: str) -> str:
        """
        Transcribe an audio file and return the raw transcript text string.
        """
        return self.transcribe_full(audio_path)["text"]

    def transcribe_full(self, audio_path: str) -> Dict[str, Any]:
        """
        Transcribe an audio file and return the full structured result.
        """
        if not os.path.exists(audio_path):
            raise FileNotFoundError(
                f"Audio file not found for transcription: {audio_path}"
            )

        audio_size = os.path.getsize(audio_path)
        if audio_size == 0:
            raise EmptyTranscriptError("Audio file is empty (0 bytes).")

        upload_path, temp_compressed = self._prepare_audio_for_groq(audio_path)
        try:
            last_typed_error: Optional[TranscriptionError] = None

            for model_name in GROQ_WHISPER_MODELS:
                logger.info(
                    f"[GROQ_STT] Starting transcription | "
                    f"file={os.path.basename(upload_path)} | "
                    f"size={os.path.getsize(upload_path):,} bytes | "
                    f"model={model_name}"
                )

                for attempt in range(1, MAX_RETRY_ATTEMPTS + 1):
                    try:
                        logger.info(f"[GROQ_STT] Attempt {attempt}/{MAX_RETRY_ATTEMPTS} ({model_name})...")
                        result = self._call_groq_whisper(upload_path, model_name)

                        text = result.get("text", "")
                        if not text.strip():
                            logger.warning(
                                "[GROQ_STT] Empty transcript returned by Groq — likely silent audio."
                            )
                            raise EmptyTranscriptError(
                                "No clear speech detected in the audio recording. Please speak clearly and retry."
                            )

                        logger.info(
                            f"[GROQ_STT] SUCCESS on attempt {attempt} ({model_name}). "
                            f"Transcript preview: '{text[:80]}'"
                        )
                        return result

                    except EmptyTranscriptError:
                        raise

                    except Exception as e:
                        is_retryable, typed_err = self._classify_exception(e)
                        last_typed_error = typed_err
                        logger.warning(
                            f"[GROQ_STT] Attempt {attempt} ({model_name}) FAILED: "
                            f"{type(e).__name__}: {e}"
                        )
                        if not is_retryable:
                            raise typed_err from e
                        if attempt < MAX_RETRY_ATTEMPTS:
                            delay = RETRY_BASE_DELAY_SEC * (2 ** (attempt - 1))
                            logger.info(f"[GROQ_STT] Retrying in {delay:.1f}s...")
                            time.sleep(delay)

                logger.warning(f"[GROQ_STT] Model {model_name} exhausted. Trying next fallback if available...")

            assert last_typed_error is not None
            logger.error(f"[GROQ_STT] All attempts failed. Last error: {last_typed_error}")
            raise last_typed_error
        finally:
            if temp_compressed and os.path.exists(temp_compressed):
                try:
                    os.remove(temp_compressed)
                except Exception:
                    pass
