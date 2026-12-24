import React, { useState, useEffect, useRef } from "react";
import { X, Loader2, AlertCircle, Download, Play, Pause, Square } from "lucide-react";
import { api, BACKEND_ROOT } from "../utils/api";
import SafeVideo from "./common/SafeVideo";
import { pauseOtherMediaElements, stopElementPlayback } from "../utils/mediaController";

interface SessionVideoPlayerProps {
  sessionId: string;
  onClose: () => void;
}

interface FetchState {
  sessionId: string;
  videoUrl: string | null;
  error: string | null;
}

export default function SessionVideoPlayer({ sessionId, onClose }: SessionVideoPlayerProps) {
  const [fetchState, setFetchState] = useState<FetchState | null>(null);
  const [playbackError, setPlaybackError] = useState<{ sessionId: string; message: string } | null>(null);
  const [playingSessionId, setPlayingSessionId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isCurrentLoaded = fetchState?.sessionId === sessionId;
  const loading = !isCurrentLoaded;
  const videoUrl = isCurrentLoaded ? fetchState.videoUrl : null;
  const error =
    (playbackError?.sessionId === sessionId ? playbackError.message : null) ??
    (isCurrentLoaded ? fetchState.error : null);
  const isPlaying = playingSessionId === sessionId;

  useEffect(() => {
    let active = true;
    const videoEl = videoRef.current;
    stopElementPlayback(videoEl);

    async function fetchVideo() {
      try {
        const data = await api.getSessionVideo(sessionId);

        if (!active) return;

        if (data && data.video_url) {
          const fullUrl = data.video_url.startsWith("http")
            ? data.video_url
            : `${BACKEND_ROOT}${data.video_url}`;
          setFetchState({ sessionId, videoUrl: fullUrl, error: null });
        } else {
          setFetchState({
            sessionId,
            videoUrl: null,
            error: "This presentation recording is unavailable.",
          });
        }
      } catch (err: unknown) {
        if (!active) return;
        console.error("Failed to load session recording:", err);
        setFetchState({
          sessionId,
          videoUrl: null,
          error: "This presentation recording is unavailable.",
        });
      }
    }

    fetchVideo();

    return () => {
      active = false;
      stopElementPlayback(videoEl, { clearSource: true });
    };
  }, [sessionId]);

  const handleClose = () => {
    stopElementPlayback(videoRef.current, { clearSource: true });
    setPlayingSessionId(null);
    onClose();
  };

  const handlePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    pauseOtherMediaElements(el);
    el.play().catch((err: unknown) => {
      console.warn("Playback start prevented:", err);
    });
  };

  const handlePause = () => {
    const el = videoRef.current;
    if (!el) return;
    el.pause();
  };

  const handleStop = () => {
    stopElementPlayback(videoRef.current);
    setPlayingSessionId(null);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
          <div>
            <h3 className="text-xs font-extrabold text-slate-200 uppercase tracking-widest">Session Recording Playback</h3>
            <p className="text-[10px] text-slate-500 font-semibold mt-0.5">ID: {sessionId.substring(0, 8)}</p>
          </div>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800/80 transition-colors cursor-pointer"
            aria-label="Close recording player"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Player Area */}
        <div className="relative bg-black flex items-center justify-center" style={{ aspectRatio: "16/9" }}>
          {loading && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-950 text-slate-400">
              <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
              <span className="text-xs font-semibold tracking-wide">Retrieving session video...</span>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-950 text-slate-400 text-center p-6">
              <AlertCircle className="w-10 h-10 text-amber-500" />
              <p className="text-xs font-bold text-slate-300">{error}</p>
            </div>
          )}

          {videoUrl && (
            <SafeVideo
              key={sessionId}
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-contain z-10"
              videoError={error ?? undefined}
              onPlay={() => setPlayingSessionId(sessionId)}
              onPause={() => setPlayingSessionId((prev) => (prev === sessionId ? null : prev))}
              onEnded={() => setPlayingSessionId((prev) => (prev === sessionId ? null : prev))}
              onError={() =>
                setPlaybackError({ sessionId, message: "This presentation recording is unavailable." })
              }
              _debugName="SessionVideoPlayer"
            />
          )}
        </div>

        {/* Footer */}
        {videoUrl && !error && !loading && (
          <div className="px-5 py-4 border-t border-slate-800 bg-slate-950 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="flex items-center gap-2">
              {!isPlaying ? (
                <button
                  type="button"
                  onClick={handlePlay}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5" /> Play
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePause}
                  className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Pause className="w-3.5 h-3.5" /> Pause
                </button>
              )}
              <button
                type="button"
                onClick={handleStop}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
              <span className="text-[10px] text-slate-500 font-semibold hidden md:inline ml-2">
                Click Play to listen to this session recording.
              </span>
            </div>
            <a
              href={videoUrl}
              download={`recording_${sessionId}.webm`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Download Recording
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
