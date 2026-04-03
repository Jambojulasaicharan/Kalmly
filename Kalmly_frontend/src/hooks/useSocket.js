import { useEffect, useRef, useState } from "react";
import { SOCKET_CONFIG } from "../lib/constants";
import { MESSAGE_TYPES } from "../types/socket";

export const useSocket = (url, onMessage) => {
  const ws = useRef(null);
  const reconnectAttempts = useRef(0);
  const pingIntervalRef = useRef(null);

  const [isConnected, setIsConnected] = useState(false);

  const connect = () => {

    ws.current = new WebSocket(url);
    ws.current.binaryType = "arraybuffer";

    ws.current.onopen = () => {
      console.log("✅ Connected");
      setIsConnected(true);
      reconnectAttempts.current = 0;
      startPing();
    };

    ws.current.onmessage = (event) => {
      if (!onMessage) return;

      let message;

      // 🔥 Normalize all incoming messages
      if (typeof event.data === "string") {
        try {
          const parsed = JSON.parse(event.data);

          message = {
            type: parsed.type || MESSAGE_TYPES.EVENT,
            payload: parsed.payload ?? parsed.content ?? parsed,
            timestamp: parsed.timestamp || Date.now(),
            emotion: parsed.emotion,
            crisis: parsed.crisis,
          };
        } catch {
          message = {
            type: MESSAGE_TYPES.TEXT,
            payload: event.data,
            timestamp: Date.now(),
          };
        }
      } else {
        // binary → always audio
        message = {
          type: MESSAGE_TYPES.AUDIO,
          payload: event.data,
          timestamp: Date.now(),
        };
      }

      onMessage(message);
    };

    ws.current.onclose = () => {
      console.log("❌ Disconnected");
      setIsConnected(false);
      stopPing();
      reconnect();
    };

    ws.current.onerror = (err) => {
      console.error("WS Error:", err);
    };
  };

  // 🔁 Reconnect with backoff
  const reconnect = () => {
    const delay = Math.min(1000 * 2 ** reconnectAttempts.current, 10000);
    reconnectAttempts.current++;

    console.log(`🔁 Reconnecting in ${delay}ms...`);

    setTimeout(connect, delay);
  };

  // 🔥 Ping system
  const startPing = () => {
    stopPing();

    pingIntervalRef.current = setInterval(() => {
      sendJSON({
        type: MESSAGE_TYPES.PING,
        timestamp: Date.now(),
      });
    }, SOCKET_CONFIG.pingInterval);
  };

  const stopPing = () => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  };

  useEffect(() => {
    connect();

    return () => {
      stopPing();
      ws.current?.close();
    };
    // connect intentionally created per render; setup runs once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🔥 RAW SEND (for audio)
  const send = (data) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(data);
    } else {
      console.warn("⚠️ Socket not ready | state:", ws.current?.readyState);
    }
  };

  // 🔥 STRUCTURED SEND (for JSON messages)
  const sendJSON = (obj) => {
    send(JSON.stringify(obj));
  };

  // 3. sendText (depends on send)
  const sendText = (text) => {
    send(JSON.stringify({ type: MESSAGE_TYPES.TEXT, payload: text }));
  };

  // 🔥 Manual disconnect
  const disconnect = () => {
    stopPing();
    ws.current?.close();
  };

  return {
    send,        // for audio (ArrayBuffer)
    sendJSON,
    sendText,    // for structured messages
    isConnected,
    disconnect,
  };
};