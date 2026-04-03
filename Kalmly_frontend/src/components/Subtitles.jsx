import React from "react";
import "./Subtitles.css";

export const Subtitles = ({ userText, aiText, isThinking }) => {
  return (
    <div className="subtitle-container">
      <div className="subtitle user">
        <span className="label">You:</span> {userText}
      </div>

      <div className="subtitle ai">
        <span className="label">AI:</span>{" "}
        {isThinking ? "Thinking…" : aiText}
      </div>
    </div>
  );
};