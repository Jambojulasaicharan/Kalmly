import React from "react";
import "./Controls.css"
export const Controls = ({
  isRecording,
  onStart,
  onStop,
  isMuted,
  onToggleMute,
}) => {
  return (
    <div className="controls-container">
      <button
        className={`control-btn start-btn ${
          isRecording ? "disabled" : ""
        }`}
        onClick={onStart}
        disabled={isRecording}
      >
        🎤 Start
      </button>

      <button
        className={`control-btn stop-btn ${
          !isRecording ? "disabled" : ""
        }`}
        onClick={onStop}
        disabled={!isRecording}
      >
        ⏹ Stop
      </button>

      <button
        className={`control-btn mute-btn ${
          isMuted ? "muted" : ""
        }`}
        onClick={onToggleMute}
      >
        {isMuted ? "🔇 Unmute" : "🔊 Mute"}
      </button>
    </div>
  );
};