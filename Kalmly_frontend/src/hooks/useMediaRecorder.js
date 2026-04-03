import { useRef, useState, useEffect } from "react";
import { blobToArrayBuffer, isSilent } from "../lib/audio-utils";
import { AUDIO_CONFIG } from "../lib/constants";

export const useMediaRecorder = (onData) => {
  const mediaRecorder = useRef(null);
  const streamRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      streamRef.current = stream;

      mediaRecorder.current = new MediaRecorder(stream, {
        mimeType: AUDIO_CONFIG.mimeType,
      });

      mediaRecorder.current.ondataavailable = async (event) => {
        const audioURL = URL.createObjectURL(event.data);
const audio = new Audio(audioURL);
audio.play();
        if (event.data.size > 0 && !isMuted) {
          // 🔥 Convert using lib
          const buffer = await blobToArrayBuffer(event.data);

          // 🔥 Optional: skip silence
          if (!isSilent(buffer)) {
            onData(buffer);
          }
        }
      };

      mediaRecorder.current.start(AUDIO_CONFIG.chunkInterval);
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access error:", err);
    }
  };

  const stopRecording = () => {
    mediaRecorder.current?.stop();

    streamRef.current?.getTracks().forEach((track) => track.stop());

    setIsRecording(false);
  };

  const toggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return {
    startRecording,
    stopRecording,
    toggleMute,
    isRecording,
    isMuted,
  };
};