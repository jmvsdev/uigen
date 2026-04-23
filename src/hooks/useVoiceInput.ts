"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type VoiceState = "idle" | "listening" | "unsupported";

interface UseVoiceInputOptions {
  onTranscript: (text: string) => void;
}

export function useVoiceInput({ onTranscript }: UseVoiceInputOptions) {
  const [state, setState] = useState<VoiceState>("idle");
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const accumulatedRef = useRef<string>("");

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setState("unsupported");
    }
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const start = useCallback(
    (currentInput: string) => {
      const SpeechRecognition =
        window.SpeechRecognition ?? window.webkitSpeechRecognition;
      if (!SpeechRecognition) return;

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "es-ES";

      accumulatedRef.current = currentInput;

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interim = "";
        let newFinal = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            newFinal += result[0].transcript;
          } else {
            interim += result[0].transcript;
          }
        }
        if (newFinal) {
          const base = accumulatedRef.current;
          const sep = base && !base.endsWith(" ") ? " " : "";
          accumulatedRef.current = base + sep + newFinal.trim();
        }
        const displayed = interim
          ? accumulatedRef.current +
            (accumulatedRef.current ? " " : "") +
            interim
          : accumulatedRef.current;
        onTranscript(displayed);
      };

      recognition.onerror = () => {
        setState("idle");
      };

      recognition.onend = () => {
        setState("idle");
      };

      recognitionRef.current = recognition;
      recognition.start();
      setState("listening");
    },
    [onTranscript]
  );

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setState("idle");
  }, []);

  const toggle = useCallback(
    (currentInput: string) => {
      if (state === "listening") {
        stop();
      } else {
        start(currentInput);
      }
    },
    [state, start, stop]
  );

  return { state, toggle };
}
