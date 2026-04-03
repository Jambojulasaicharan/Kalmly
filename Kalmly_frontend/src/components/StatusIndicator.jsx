import React from "react";
import "./StatusIndicator.css";

export const StatusIndicator = ({ isConnected, latency }) => {
  return (
    <div className="status-container">
      <div className="status-item">
        <span
          className={`status-dot ${
            isConnected ? "online" : "offline"
          }`}
        />
        <span className="status-text">
          {isConnected ? "Connected" : "Disconnected"}
        </span>
      </div>

      <div className="status-item">
        <span className="latency-label">Latency:</span>
        <span className="latency-value">
          {latency ? `${latency} ms` : "--"}
        </span>
      </div>
    </div>
  );
};