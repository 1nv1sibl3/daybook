import { useRef, useEffect, useState } from "react";
import { Mic, Square, Volume2, VolumeX, Send } from "lucide-react";
import { api, encode, type Data } from "./api.ts";
import type { Lang } from "./types.ts";
let sequence = 0;
export function silence() {
  sequence++;
  window.speechSynthesis?.cancel();
}
export async function speak(text: string, lang: Lang, done: () => void) {
  silence();
  const id = sequence,
    short = text.slice(0, 320);
  if (sequence !== id) return;
  if (!window.speechSynthesis) {
    done();
    return;
  }
  const msg = new SpeechSynthesisUtterance(short);
  msg.lang = lang + "-IN";
  msg.onend = msg.onerror = () => {
    if (sequence === id) done();
  };
  window.speechSynthesis.speak(msg);
}
export default function Voice({
  lang,
  voice,
  t,
  send,
  busy,
  initial,
  reply,
  canContinue,
}: {
  lang: Lang;
  voice: Data["voice"];
  t: (k: string) => string;
  send: (s: string) => void;
  busy: boolean;
  initial: boolean;
  reply: string;
  canContinue: boolean;
}) {
  const [browser, setBrowser] = useState(false);
  const provider = browser ? "browser" : voice.provider;
  const cloud = provider === "groq" || provider === "xai";
  const canSwitch =
    voice.provider !== "browser" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  const mimeType = ["audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find(
    (type) => window.MediaRecorder?.isTypeSupported?.(type),
  );
  const label =
    provider === "groq"
      ? "Groq Whisper"
      : provider === "xai"
        ? "xAI Grok"
        : provider === "invalid"
          ? t("Speechconfig")
          : "Web Speech";
  const [status, state] = useState(""),
    [value, set] = useState(""),
    [auto, detect] = useState(false),
    [continuous, loop] = useState(false),
    [mute, toggle] = useState(false);
  const wave = useRef<HTMLCanvasElement>(null),
    cleanup = useRef<(discard: boolean) => void>(() => {}),
    active = useRef(true);
  const again = useRef(false);
  again.current = continuous && canContinue;
  async function start() {
    if (provider === "invalid") return state("Speechconfig");
    if (cloud && !mimeType) return state("Speechformat");
    silence();
    cleanup.current(true);
    set("");
    state("listen");
    let stream: MediaStream | undefined,
      ctx: AudioContext | undefined,
      rec: any,
      frame = 0,
      closed = false,
      aborted = false;
    const finish = (discard: boolean) => {
      aborted = discard || !rec;
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      if (rec && rec.state !== "inactive") {
        if (discard && rec.abort) rec.abort();
        else rec.stop();
      }
      stream?.getTracks().forEach((tr) => tr.stop());
      void ctx?.close();
      if (active.current) state(aborted ? "" : cloud ? "wait" : "");
    };
    cleanup.current = finish;
    const result = (s: string) => {
      if (aborted || !active.current) return;
      set(s);
      state(s ? "" : "Voice");
      if (s && again.current) {
        send(s);
        set("");
      }
    };
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (closed) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      if (cloud) {
        rec = new MediaRecorder(stream, { mimeType });
        const chunks: Blob[] = [];
        rec.ondataavailable = (e: BlobEvent) => chunks.push(e.data);
        rec.onstop = async () => {
          if (aborted) return;
          try {
            const audio = await encode(new Blob(chunks));
            const data = await api("speech", { audio, lang, auto });
            result(data.text || "");
          } catch (e) {
            if (!aborted && active.current)
              state(
                e instanceof Error &&
                  /^(Speech\w+|Limit|Login|Api|Storage)$/.test(e.message)
                  ? e.message
                  : "Speechservice",
              );
          }
        };
        rec.start();
      } else {
        const w = window as any;
        rec = new (w.SpeechRecognition || w.webkitSpeechRecognition)();
        rec.lang = lang + "-IN";
        rec.interimResults = true;
        let transcript = "";
        rec.onresult = (e: any) => {
          transcript = Array.from(e.results)
            .map((r: any) => r[0].transcript)
            .join(" ");
          set(transcript);
        };
        rec.onerror = () => {
          finish(false);
          result("");
        };
        rec.onend = () => {
          finish(false);
          result(transcript);
        };
        rec.start();
      }
      const begin = performance.now();
      let last = 0;
      const draw = () => {
        if (closed) return;
        analyser.getByteTimeDomainData(samples);
        const c = wave.current?.getContext("2d");
        c?.clearRect(0, 0, 300, 68);
        let level = 0;
        for (let i = 0; i < 50; i++) {
          const h = Math.min(64, 3 + Math.abs(samples[i * 34] - 128) * 2);
          level += h;
          if (c) {
            c.fillStyle = "#138676";
            c.fillRect(i * 6, 34 - h / 2, 3, h);
          }
        }
        const now = performance.now();
        if (level > 450) last = now;
        if (
          now - begin > 25000 ||
          (last && now - last > 1500) ||
          (!last && now - begin > 7500)
        )
          finish(false);
        else frame = requestAnimationFrame(draw);
      };
      draw();
    } catch {
      finish(true);
      state("Voice");
    }
  }
  useEffect(() => {
    active.current = true;
    if (initial) void start();
    return () => {
      active.current = false;
      cleanup.current(true);
      silence();
    };
  }, []);
  useEffect(() => {
    if (reply && !mute) {
      state("speaking");
      void speak(reply, lang, () => {
        state("");
        if (again.current) void start();
      });
    }
  }, [reply]);
  const live = status === "listen";
  return (
    <div className="voice">
      <div className="spread">
        <small>
          {lang.toUpperCase()} · {label}{" "}
          {cloud && voice.model && <span>· {voice.model}</span>}
        </small>
        <button
          aria-label="Audio"
          onClick={() => {
            silence();
            toggle(!mute);
            if (status === "speaking") state("");
          }}
        >
          {mute ? <VolumeX /> : <Volume2 />}
        </button>
      </div>
      <button
        disabled={busy || status === "wait" || provider === "invalid"}
        aria-label={t(live ? "stop" : "tap")}
        className={"orb " + (live ? "live" : "")}
        onClick={() => (live ? cleanup.current(false) : start())}
      >
        {live ? <Square /> : <Mic />}
      </button>
      <b>{t(busy ? "wait" : status || "tap")}</b>
      {canSwitch && (
        <label className="row">
          <input
            type="checkbox"
            checked={browser}
            disabled={
              live || busy || status === "wait" || status === "speaking"
            }
            onChange={(e) => {
              setBrowser(e.target.checked);
              state("");
            }}
          />
          {t("browserSpeech")}
        </label>
      )}
      {live && <canvas width="300" height="68" ref={wave} />}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) {
            silence();
            send(value);
            set("");
          }
        }}
      >
        <input
          value={value}
          placeholder={t("ask")}
          onChange={(e) => set(e.target.value)}
        />
        <button
          className="primary"
          aria-label={t("send")}
          disabled={live || busy || status === "wait" || !value.trim()}
        >
          <Send />
        </button>
      </form>
      <div className="row wrap">
        <label className="row">
          <input
            type="checkbox"
            checked={continuous}
            onChange={() => loop(!continuous)}
          />
          {t("continuous")}
        </label>
        {cloud && (
          <label className="row">
            <input
              type="checkbox"
              checked={auto}
              onChange={() => detect(!auto)}
            />
            {t("auto")}
          </label>
        )}
      </div>
    </div>
  );
}
