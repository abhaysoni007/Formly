import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { toast } from "sonner";

// Minimal types for the Web Speech API (not in lib.dom).
type SpeechResult = { transcript: string };
type SpeechAlt = { 0: SpeechResult; isFinal: boolean; length: number };
type SpeechResults = { length: number; [i: number]: SpeechAlt };
type SpeechEvent = { resultIndex: number; results: SpeechResults };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function MicButton({
  onTranscript,
  className = "",
}: {
  onTranscript: (text: string, isFinal: boolean) => void;
  className?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    setSupported(Boolean(Ctor));
  }, []);

  function start() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error("Speech recognition not supported in this browser. Try Chrome.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const alt = e.results[i];
        const t = alt[0].transcript;
        if (alt.isFinal) finalText += t;
        else interimText += t;
      }
      if (finalText) onTranscript(finalText, true);
      else if (interimText) onTranscript(interimText, false);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed") toast.error("Microphone permission denied.");
      else if (e.error && e.error !== "aborted") toast.error(`Mic error: ${e.error}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  function stop() {
    recRef.current?.stop();
    setListening(false);
  }

  useEffect(() => () => { recRef.current?.stop(); }, []);

  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={listening ? stop : start}
      title={listening ? "Stop listening" : "Speak to type"}
      aria-pressed={listening}
      className={`relative inline-flex items-center justify-center h-9 w-9 rounded-xl transition-all ${
        listening
          ? "bg-destructive text-destructive-foreground shadow-soft"
          : "glass-soft text-mocha hover:bg-secondary"
      } ${className}`}
    >
      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
      {listening && (
        <span className="absolute -inset-1 rounded-xl border-2 border-destructive/40 animate-ping pointer-events-none" />
      )}
    </button>
  );
}
