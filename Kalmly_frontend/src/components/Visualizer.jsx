import React, { useEffect, useState } from "react";
import "./Visualizer.css";

export const Visualizer = ({ stream, isListening }) => {
  const [level, setLevel] = useState(0);

  const active = Boolean(stream && isListening);
  const displayedLevel = active ? level : 0;

  useEffect(() => {
    if (!active) return;

    let audioContext = null;
    let source = null;
    let analyser = null;
    let rafId = null;
    const dataArray = new Uint8Array(256);

    const tick = () => {
      if (!analyser) return;
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const avg = sum / dataArray.length / 255;
      setLevel(Math.min(1, avg * 2.2));
      rafId = requestAnimationFrame(tick);
    };

    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      source = audioContext.createMediaStreamSource(stream);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      rafId = requestAnimationFrame(tick);
    } catch (e) {
      console.warn("Visualizer AudioContext:", e);
    }

    return () => {
      if (rafId != null) cancelAnimationFrame(rafId);
      if (source) {
        try {
          source.disconnect();
        } catch {
          /* noop */
        }
      }
      if (audioContext && audioContext.state !== "closed") {
        audioContext.close().catch(() => {});
      }
    };
  }, [stream, isListening, active]);

  return (
    <div className="visualizer-container">
      <div className="visualizer-bar-bg">
        <div
          className="visualizer-bar-fill"
          style={{ width: `${displayedLevel * 100}%` }}
        />
      </div>

      <p className={`visualizer-label ${isListening ? "active" : ""}`}>
        {isListening ? "Listening..." : "Idle"}
      </p>
    </div>
  );
};
