import { useRef, useState, useEffect } from "react";

// Added onSilenceDetected as a second argument
export const useSpeechRecognition = (onFinalText, onSilenceDetected) => {
  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);
  const mediaStreamRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [liveText, setLiveText] = useState("");
  const [mediaStream, setMediaStream] = useState(null);

  const fullSentenceBuffer = useRef("");
  const silenceTimer = useRef(null);
  const hasFiredFinal = useRef(false);
  
  const onFinalTextRef = useRef(onFinalText);
  const onSilenceDetectedRef = useRef(onSilenceDetected);

  // Sync refs with latest callbacks to avoid stale closures
  useEffect(() => {
    onFinalTextRef.current = onFinalText;
    onSilenceDetectedRef.current = onSilenceDetected;
  }, [onFinalText, onSilenceDetected]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Chrome required");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";

    recognition.onresult = (event) => {
      let interim = "";

      if (silenceTimer.current) clearTimeout(silenceTimer.current);

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          fullSentenceBuffer.current += " " + transcript;
        } else {
          interim += transcript;
        }
      }

      setLiveText(interim);

      // This acts as the Voice Activity Detection (VAD) trigger
      silenceTimer.current = setTimeout(() => {
        const finalOutput = fullSentenceBuffer.current.trim();
        if (finalOutput) {
          hasFiredFinal.current = true;
          
          // 1. Send the text to the backend
          onFinalTextRef.current(finalOutput);
          
          // 2. TRIGGER SILENCE: Tell the app we are done talking 
          if (onSilenceDetectedRef.current) {
            onSilenceDetectedRef.current();
          }

          fullSentenceBuffer.current = "";
          setLiveText("");
        }
      }, 1200); // 1.2s is the standard "end-of-turn" silence threshold
    };

    recognition.onstart = () => {
      isListeningRef.current = true;
      hasFiredFinal.current = false;
      setIsListening(true);
    };

    recognition.onend = () => {
      if (!hasFiredFinal.current && fullSentenceBuffer.current.trim()) {
        onFinalTextRef.current(fullSentenceBuffer.current.trim());
        if (onSilenceDetectedRef.current) onSilenceDetectedRef.current();
        fullSentenceBuffer.current = "";
      }
      hasFiredFinal.current = false;
      isListeningRef.current = false;
      setIsListening(false);
      setLiveText("");
    };

    recognitionRef.current = recognition;

    return () => {
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      recognition.stop();
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    };
  }, []);

  const startListening = async () => {
    if (!recognitionRef.current || isListeningRef.current) return;
    try {
      fullSentenceBuffer.current = "";
      hasFiredFinal.current = false;
      recognitionRef.current.start();
  
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        setMediaStream(stream);
      } catch (err) {
        console.warn("Visualizer stream failed (non-fatal):", err);
      }
    } catch (err) {
      console.warn("Recognition start error:", err);
    }
  };

  const stopListening = () => {
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      setMediaStream(null);
    }
    if (recognitionRef.current) recognitionRef.current.stop();
  };

  return { isListening, liveText, startListening, stopListening, mediaStream };
};