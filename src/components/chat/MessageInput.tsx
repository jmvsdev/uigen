"use client";

import { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { Mic, MicOff, Send } from "lucide-react";
import { useVoiceInput } from "@/hooks/useVoiceInput";

interface MessageInputProps {
  input: string;
  setInput: (value: string) => void;
  handleInputChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  handleSubmit: (e: FormEvent<HTMLFormElement>) => void;
  isLoading: boolean;
}

export function MessageInput({
  input,
  setInput,
  handleInputChange,
  handleSubmit,
  isLoading,
}: MessageInputProps) {
  const { state: voiceState, toggle: toggleVoice } = useVoiceInput({
    onTranscript: (text) => setInput(text),
  });

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const form = e.currentTarget.form;
      if (form) {
        form.requestSubmit();
      }
    }
  };

  const isListening = voiceState === "listening";
  const isUnsupported = voiceState === "unsupported";

  return (
    <form onSubmit={handleSubmit} className="relative p-4 bg-white border-t border-neutral-200/60">
      <div className="relative max-w-4xl mx-auto">
        <textarea
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? "Listening…" : "Describe the React component you want to create..."}
          disabled={isLoading}
          className={`w-full min-h-[80px] max-h-[200px] pl-4 ${isUnsupported ? "pr-14" : "pr-24"} py-3.5 rounded-xl border bg-neutral-50/50 text-neutral-900 resize-none focus:outline-none focus:ring-2 focus:bg-white transition-all placeholder:text-neutral-400 text-[15px] font-normal shadow-sm ${
            isListening
              ? "border-red-400/70 focus:ring-red-500/10 focus:border-red-500/50"
              : "border-neutral-200 focus:ring-blue-500/10 focus:border-blue-500/50"
          }`}
          rows={3}
        />

        <div className="absolute right-3 bottom-3 flex items-center gap-1">
          {!isUnsupported && (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => toggleVoice(input)}
              title={isListening ? "Stop recording" : "Speak your prompt"}
              data-testid="mic-button"
              className={`p-2.5 rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed group ${
                isListening
                  ? "bg-red-50 hover:bg-red-100 text-red-500"
                  : "hover:bg-neutral-100 text-neutral-400 hover:text-neutral-600"
              }`}
            >
              {isListening ? (
                <span className="relative flex items-center justify-center">
                  <span className="absolute h-7 w-7 rounded-full bg-red-400/30 animate-ping" />
                  <MicOff className="h-4 w-4 relative" />
                </span>
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
          )}

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            data-testid="send-button"
            className="p-2.5 rounded-lg transition-all hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent group"
          >
            <Send
              className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                isLoading || !input.trim() ? "text-neutral-300" : "text-blue-600"
              }`}
            />
          </button>
        </div>
      </div>

      {isListening && (
        <div className="max-w-4xl mx-auto mt-1.5 flex items-center gap-1.5 px-1">
          <span className="flex gap-0.5 items-end h-3">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="w-0.5 bg-red-400 rounded-full animate-bounce"
                style={{ height: `${8 + (i % 2) * 4}px`, animationDelay: `${i * 80}ms` }}
              />
            ))}
          </span>
          <span className="text-xs text-red-500 font-medium">Recording — click mic to stop</span>
        </div>
      )}
    </form>
  );
}
