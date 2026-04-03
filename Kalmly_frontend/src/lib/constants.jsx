export const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:8000/ws/voice";

export const AUDIO_CONFIG = {
  mimeType: "audio/webm",
  sampleRate: 16000,
  channels: 1,
  chunkInterval: 100
};

export const SOCKET_CONFIG = {
  reconnectInterval: 2000,
  pingInterval: 10000
};