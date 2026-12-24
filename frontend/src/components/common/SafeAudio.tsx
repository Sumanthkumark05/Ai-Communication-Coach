/**
 * SafeAudio — Drop-in replacement for <audio> that prevents empty-src warnings,
 * enforces single-active-player playback, and cleans up playback on unmount.
 */
"use client";

import React, { useState, useRef, useEffect, useCallback, forwardRef, AudioHTMLAttributes } from "react";
import { safeSrc } from "../../utils/safeSrc";
import {
  registerPlaybackElement,
  unregisterPlaybackElement,
  pauseOtherMediaElements,
  stopElementPlayback,
} from "../../utils/mediaController";
import { Volume2, AlertCircle, Loader2 } from "lucide-react";

// Omit native `src` to redefine it as accepting null
export interface SafeAudioProps extends Omit<AudioHTMLAttributes<HTMLAudioElement>, "src"> {
  src?: string | null | undefined;
  isLoading?: boolean;
  audioError?: string | null;
  fallback?: React.ReactNode;
  _debugName?: string;
}

const SafeAudio = forwardRef<HTMLAudioElement, SafeAudioProps>(
  ({ src, isLoading = false, audioError = null, fallback, onError, onPlay, _debugName = "SafeAudio", ...rest }, ref) => {
    const [internalErrorState, setInternalErrorState] = useState<{ src?: string; message: string } | null>(null);
    const localRef = useRef<HTMLAudioElement | null>(null);
    const safeSrcValue = safeSrc(src);
    const internalError =
      internalErrorState && internalErrorState.src === safeSrcValue
        ? internalErrorState.message
        : null;

    const setMergedRef = useCallback(
      (node: HTMLAudioElement | null) => {
        if (localRef.current && localRef.current !== node) {
          unregisterPlaybackElement(localRef.current);
        }
        localRef.current = node;
        if (node) {
          registerPlaybackElement(node);
        }
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLAudioElement | null>).current = node;
        }
      },
      [ref]
    );

    useEffect(() => {
      const el = localRef.current;
      if (el) {
        stopElementPlayback(el);
      }
    }, [safeSrcValue]);

    useEffect(() => {
      return () => {
        const el = localRef.current;
        if (el) {
          stopElementPlayback(el, { clearSource: true });
          unregisterPlaybackElement(el);
        }
      };
    }, []);

    if (process.env.NODE_ENV === "development" && src !== undefined && src !== null && !safeSrcValue) {
      console.warn(
        `[SafeMedia] Invalid media source detected\n` +
        `  Component: ${_debugName}\n  Prop: src\n  Value: ${JSON.stringify(src)}`
      );
    }

    const handleError = (e: React.SyntheticEvent<HTMLAudioElement>) => {
      setInternalErrorState({ src: safeSrcValue, message: "Audio unavailable" });
      if (onError) onError(e);
    };

    const handlePlay = (e: React.SyntheticEvent<HTMLAudioElement>) => {
      pauseOtherMediaElements(e.currentTarget);
      if (onPlay) onPlay(e);
    };

    if (isLoading) {
      return (
        <div className="flex items-center gap-2 text-slate-400 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading audio...</span>
        </div>
      );
    }

    const displayError = audioError || internalError;
    if (displayError) {
      return (
        <div className="flex items-center gap-2 text-amber-500 text-xs">
          <AlertCircle className="w-4 h-4" />
          <span>{displayError}</span>
        </div>
      );
    }

    if (!safeSrcValue) {
      return (
        <>
          {fallback ?? (
            <div className="flex items-center gap-2 text-slate-500 text-xs">
              <Volume2 className="w-4 h-4 opacity-30" />
              <span className="opacity-50">No audio available</span>
            </div>
          )}
        </>
      );
    }

    return <audio ref={setMergedRef} src={safeSrcValue} onError={handleError} onPlay={handlePlay} {...rest} />;
  }
);

SafeAudio.displayName = "SafeAudio";
export default SafeAudio;
