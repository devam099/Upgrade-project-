import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
interface RecognitionResult {
  isFinal: boolean;
  0?: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [n: number]: RecognitionResult | undefined };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: RecognitionEvent) => void) | null;
  addEventListener: (type: "error", listener: (e: { error: string }) => void) => void;
  onend: (() => void) | null;
}
declare global {
  interface Window {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  }
}
export function VoiceButton({ onText }: { onText: (s: string) => void }) {
  const [listening, setListening] = useState(false);
  const ref = useRef<Recognition | null>(null);
  const cb = useRef(onText);
  useEffect(() => {
    cb.current = onText;
  }, [onText]);
  useEffect(() => () => ref.current?.stop(), []);
  function toggle() {
    if (listening) {
      ref.current?.stop();
      return;
    }
    const C = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!C) {
      toast.error("Voice typing is not supported in this browser. Try Chrome.");
      return;
    }
    const r = new C();
    ref.current = r;
    r.lang = navigator.language;
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const v = e.results[i];
        if (v?.isFinal && v[0]) cb.current(v[0].transcript);
      }
    };
    r.addEventListener("error", (e) => {
      toast.error(
        e.error === "not-allowed"
          ? "Allow microphone access to use voice typing."
          : "Voice typing stopped. Please try again.",
      );
      setListening(false);
    });
    r.onend = () => setListening(false);
    try {
      r.start();
      setListening(true);
    } catch {
      toast.error("Could not start the microphone.");
    }
  }
  return (
    <Button
      type="button"
      variant={listening ? "default" : "ghost"}
      size="icon"
      onClick={toggle}
      aria-label={listening ? "Stop voice typing" : "Start voice typing"}
      title={listening ? "Stop voice typing" : "Voice typing"}
    >
      {listening ? <Square size={15} /> : <Mic size={17} />}
    </Button>
  );
}
