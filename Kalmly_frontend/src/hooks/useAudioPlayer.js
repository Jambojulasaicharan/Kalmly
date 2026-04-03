import { useRef, useEffect } from "react";

// Add onAllFinished as a parameter to signal when the AI is done talking
export const useAudioPlayer = (onAllFinished) => {
  const queue = useRef([]);
  const isPlaying = useRef(false);
  const currentAudio = useRef(null);
  const isMuted = useRef(false);
  
  // Use a ref for the callback to prevent stale closures in event listeners
  const onAllFinishedRef = useRef(onAllFinished);
  useEffect(() => {
    onAllFinishedRef.current = onAllFinished;
  }, [onAllFinished]);

  const playNext = () => {
    if (queue.current.length === 0) {
      isPlaying.current = false;
      // AUTO-RESUME TRIGGER: Notify the app that audio has finished 
      if (onAllFinishedRef.current) {
        onAllFinishedRef.current();
      }
      return;
    }

    isPlaying.current = true;
    const url = queue.current.shift();
    const audio = new Audio(url);
    currentAudio.current = audio;
    audio.muted = isMuted.current;

    audio.onended = () => {
      URL.revokeObjectURL(url);
      playNext();
    };

    audio.onerror = (e) => {
      console.error("Audio playback error", e);
      URL.revokeObjectURL(url);
      playNext();
    };

    audio.play().catch((e) => {
      console.error("Play failed:", e);
      // If play fails, try to move to the next item so the queue doesn't get stuck
      playNext();
    });
  };

  const enqueue = (chunk) => {
    // Process the binary audio bytes received from the backend [cite: 174-175]
    const blob = new Blob([chunk], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    queue.current.push(url);
    
    if (!isPlaying.current) {
      playNext();
    }
  };

  const stop = () => {
    // Clean up all blob URLs to prevent memory leaks
    queue.current.forEach((u) => URL.revokeObjectURL(u));
    queue.current = [];
    if (currentAudio.current) {
      currentAudio.current.pause();
      currentAudio.current = null;
    }
    isPlaying.current = false;
  };

  const setMuted = (value) => {
    isMuted.current = value;
    if (currentAudio.current) {
      currentAudio.current.muted = value;
    }
  };

  return { enqueue, stop, setMuted };
};