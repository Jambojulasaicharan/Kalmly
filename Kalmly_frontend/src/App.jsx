import React, { useState } from "react";
import { Controls } from "./components/Controls";
import { Visualizer } from "./components/Visualizer";
import { StatusIndicator } from "./components/StatusIndicator";
import { useSpeechRecognition } from "./hooks/useSpeechRecognition";
import { useSocket } from "./hooks/useSocket";
import { useAudioPlayer } from "./hooks/useAudioPlayer";

import { MESSAGE_TYPES } from "./types/socket";
import { WS_URL } from "./lib/constants";
import "./App.css";
import { Subtitles } from "./components/Subtitles";

export default function App() {
  const [latency, setLatency] = useState(null);
  const [userText, setUserText] = useState("");
  const [aiText, setAIText] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [isThinking, setIsThinking] = useState(false);

  // MODIFIED: Pass an "Auto-Resume" callback to useAudioPlayer
  // This triggers when the AI finishes its last audio sentence [cite: 17]
  const { enqueue, stop: stopAudio, setMuted } = useAudioPlayer(() => {
    // If the AI is done talking and we aren't currently listening, start the mic [cite: 17]
    if (!isListening && !isThinking) {
      console.log("AI finished speaking. Re-activating microphone automatically...");
      handleStart();
    }
  });

  const { sendText, sendJSON, isConnected } = useSocket(
    WS_URL,
    (msg) => {
      switch (msg.type) {
        case MESSAGE_TYPES.AUDIO:
          setIsThinking(false);
          enqueue(msg.payload); 
          break;

        case MESSAGE_TYPES.TEXT:
          setIsThinking(false);
          setAIText(msg.payload);
          break;

        case MESSAGE_TYPES.STATUS:
          if (msg.payload === "thinking") {
            setIsThinking(true);
          }
          break;

        case MESSAGE_TYPES.PONG:
          setLatency(Date.now() - msg.timestamp);
          break;

        case MESSAGE_TYPES.ERROR:
          setIsThinking(false);
          console.error("Server error:", msg.payload);
          break;

        default:
          console.warn("Unhandled message:", msg);
      }
    }
  );

  const {
    startListening,
    stopListening,
    isListening,
    liveText,
    mediaStream,
  } = useSpeechRecognition(
    (text) => {
      setUserText(text);
      sendText(text);
    },
    () => {
      // Automatic silence detection handover [cite: 16]
      handleStop();
    }
  );

  const handleStart = () => {
    if (isListening) return;
    stopAudio();
    setIsThinking(false);
    setUserText("🎤 Listening...");
    
    sendJSON({
      type: MESSAGE_TYPES.EVENT,
      payload: "start_speaking",
      timestamp: Date.now(),
    });

    startListening();
  };

  const handleStop = () => {
    setIsThinking(true); 
    stopListening();

    sendJSON({
      type: MESSAGE_TYPES.EVENT,
      payload: "stop_speaking",
      timestamp: Date.now(),
    });
  };

  const handleMute = () => {
    setIsMuted((prev) => {
      setMuted(!prev);
      return !prev;
    });
    sendJSON({
      type: MESSAGE_TYPES.EVENT,
      payload: "toggle_mute",
      timestamp: Date.now(),
    });
  };

  return (
    <div className="app-container">
      <h1 className="app-title">Voice AI Assistant</h1>

      <StatusIndicator
        isConnected={isConnected}
        latency={latency}
      />
      <Subtitles
        userText={liveText.length > 0 ? liveText : userText}
        aiText={aiText}
        isThinking={isThinking}
      />

      <Visualizer stream={mediaStream} isListening={isListening} />

      <Controls
        isRecording={isListening}
        onStart={handleStart}
        onStop={handleStop}
        isMuted={isMuted}
        onToggleMute={handleMute}
      />
    </div>
  );
}