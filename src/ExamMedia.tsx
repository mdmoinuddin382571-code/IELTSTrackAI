import AudioBar from "./AudioBar";
import { trackSource } from "./audioTracks";
import { useEffect, useRef, useState } from "react";
import { Mic, Play } from "lucide-react";
import { api, session, temporaryClips as clips } from "./store";
import { clock } from "./Exam";
export function ListeningPlayer({
  data,
  part,
  now,
  busy,
  play,
}: {
  data: { played: number[]; practice: boolean };
  part: number;
  now: number;
  busy: boolean;
  play: (track: number) => void;
}) {
  const player = useRef<HTMLAudioElement>(null),
    [duration, D] = useState(0),
    [pos, P] = useState(0),
    [err, E] = useState(""),
    [volume, V] = useState(0.85);
  const track = data.practice ? part : Math.max(0, data.played.length - 1),
    started = data.played[track],
    elapsed = started ? (now - started) / 1000 : 0;
  const playing = !!started && (!duration || elapsed < duration);
  const review =
    started && duration && track < 3 && !playing
      ? Math.max(0, Math.ceil(duration + 30 - elapsed))
      : 0;
  function resume() {
    const a = player.current;
    if (!a || !started || data.practice || !a.duration || elapsed >= a.duration) return;
    a.currentTime = Math.max(0, elapsed);
    a.play()
      .then(() => E(""))
      .catch(() => E("Enable audio to join the track in progress."));
  }
  useEffect(() => {
    resume();
  }, [started, track, duration]);
  return (
    <div className="audioDeck">
      <b>Track {track + 1} / 4</b>
      {data.practice ? (
        <AudioBar key={track} src={trackSource(track)} />
      ) : (
        <audio
          key={track}
          ref={player}
          src={trackSource(track)}

          preload="metadata"
          onError={() => E("Audio failed to load. Check connection.")}
          onLoadedMetadata={(e) => {
            D(e.currentTarget.duration);
            e.currentTarget.volume = volume;
            P(0);
          }}
          onWaiting={() => {
            if (!data.practice && started) E("Buffering. The exam clock continues.");
          }}
          onPlaying={() => E("")}
          onTimeUpdate={(e) => P(e.currentTarget.currentTime)}
        />
      )}
      {!data.practice && (
        <>
          <button
            aria-label={`Play section ${data.played.length + 1}`}
            title="Play next section"
            disabled={busy || playing || !!review || data.played.length >= 4 || !duration}
            onClick={() => play(data.played.length)}
          >
            <Play size={15} />
          </button>
          <span role="status">
            {!duration
              ? "Loading…"
              : playing
                ? "Playing"
                : review
                  ? `Review · ${clock(review)}`
                  : data.played.length === 4
                    ? "Finished"
                    : ""}
          </span>
          <progress aria-label="Playback" max={duration || 1} value={pos} />
          <small>
            {clock(Math.floor(pos))} / {clock(Math.floor(duration))}
          </small>
          <input
            aria-label="Volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => {
              V(+e.target.value);
              player.current!.volume = +e.target.value;
            }}
          />
        </>
      )}
      {err && (
        <button
          onClick={() => {
            player.current?.load();
            E("");
            resume();
          }}
        >
          {err} Retry
        </button>
      )}
    </div>
  );
}

export function Clip({
  id,
  part,
  blob = clips.get(id + ":" + part),
}: {
  id: string;
  part: number;
  blob?: Blob;
}) {
  const [url, setUrl] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!blob) return;
    const src = URL.createObjectURL(blob);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [blob]);
  async function manage(action: string) {
    if (
      action === "save" &&
      !confirm(
        "Save this recording privately in your account? This replaces any previous recording for this part.",
      )
    )
      return;
    if (action === "remove" && !confirm("Delete the account copy of this recording?")) return;
    setBusy(true);
    try {
      let audio;
      if (action === "save" && blob) {
        if (blob.size > 4000000)
          throw Error("Recording exceeds 4 MB. Download the temporary copy instead.");
        audio = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(Error("Cannot read recording."));
          reader.readAsDataURL(blob);
        });
      }
      const response = await api("recording", {
        action,
        id,
        part,
        audio,
        consent: action === "save",
      });
      if (action === "read" && response.audio) setUrl(response.audio);
      if (action === "remove" && url.startsWith("data:")) setUrl("");
      setMessage(
        action === "read"
          ? response.audio
            ? "Account copy loaded."
            : "No account recording."
          : action === "save"
            ? "Recording saved."
            : "Account recording removed.",
      );
    } catch (e: any) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap gap-3 items-center my-2">
      {url && (
        <>
          <audio aria-label={`Part ${part + 1} recording`} src={url} controls />
          <a download={`part-${part + 1}`} href={url}>
            Download recording
          </a>
        </>
      )}
      {session() && (
        <>
          {blob && (
            <button disabled={busy} onClick={() => manage("save")}>
              Save temporary recording to account
            </button>
          )}
          <button disabled={busy} onClick={() => manage("read")}>
            Load saved recording
          </button>
          {url.startsWith("data:") && (
            <button disabled={busy} onClick={() => manage("remove")}>
              Delete saved recording
            </button>
          )}
        </>
      )}
      <small role="status">{message}</small>
    </div>
  );
}
export function Recorder({
  part,
  prompt,
  value,
  write,
  id,
  practice,
  elapsed,
}: {
  part: number;
  prompt: string;
  value: string;
  write: (v: string) => void;
  id: string;
  practice: boolean;
  elapsed: number;
}) {
  const [msg, M] = useState(""),
    [recording, R] = useState(false),
    [blob, U] = useState(() => clips.get(id + ":" + part)),
    [follow, F] = useState(""),
    [busy, B] = useState(false),
    [base, setBase] = useState(elapsed);
  const rec = useRef<MediaRecorder | null>(null),
    speech = useRef<any>(null),
    alive = useRef(true);
  const seconds = elapsed - base,
    prep = part === 1 && seconds < 60,
    remaining = [240, 180, 360][part] - seconds;
  function stop() {
    if (rec.current?.state === "recording") rec.current.stop();
    rec.current?.stream.getTracks().forEach((t) => t.stop());
    speech.current?.stop();
    R(false);
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stop();
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    if (remaining <= 0 && recording) stop();
  }, [remaining, recording]);
  async function record() {
    let stream:MediaStream|undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const chunks: Blob[] = [];
      const r = (rec.current = new MediaRecorder(stream, { audioBitsPerSecond: 48000 }));
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        const clip = new Blob(chunks, { type: r.mimeType.split(";")[0] });
        if (!clip.size) return;
        clips.set(id + ":" + part, clip);
        if (alive.current) U(clip);
      };
      r.start();
      R(true);
      M("");
      const Recognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!Recognition) {
        M("Speech recognition not supported. Type your transcript below.");
        return;
      }
      const engine = (speech.current = new Recognition());
      engine.lang = "en-GB";
      engine.continuous = true;
      engine.onresult = (e: any) => {
        if (alive.current)
          write(
            (value + " " + Array.from(e.results, (x: any) => x[0].transcript).join(" "))
              .trim()
              .slice(0, 14000),
          );
      };
      engine.onerror = (e:{error:string}) => M(e.error==='not-allowed'?'Speech recognition permission denied. Your recording continues. Type the transcript below.':e.error==='no-speech'?'No speech detected. Check the microphone or type below.':'Transcription unavailable. Your recording continues. Type the transcript below.');
      try{engine.start()}catch{M('Speech recognition could not start. Recording continues; type your transcript below.')}

    } catch {
      stop();
      stream?.getTracks().forEach(t=>t.stop()); M("Cannot start recording. Check microphone access and browser support.");
    }
  }
  return (
    <div className="voiceDesk">
      <b>
        {prep ? `Preparation ${clock(60 - seconds)}` : `Speaking ${clock(Math.max(0, remaining))}`}
      </b>
      <p>
        Recordings stay in this tab unless you download or explicitly save one. Only your transcript
        is assessed. Browser transcription may process audio remotely.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className="btn light"
          disabled={!window.speechSynthesis}
          onClick={() => {
            speechSynthesis.cancel();
            speechSynthesis.speak(new SpeechSynthesisUtterance(follow || prompt));
          }}
        >
          Hear prompt
        </button>
        <button
          className="btn"
          disabled={!recording && (prep || remaining <= 0)}
          onClick={recording ? stop : record}
        >
          <Mic size={16} />
          {recording ? "Stop" : "Record & transcribe"}
        </button>
        {practice && <button onClick={() => setBase(elapsed)}>Restart part timer</button>}
      </div>
      <Clip id={id} part={part} blob={blob} />
      {part !== 1 && (
        <button
          disabled={busy || !value.trim() || recording}
          onClick={async () => {
            B(true);
            try {
              const r = await api(
                "ai",
                `Part ${part + 1}. Topic: ${prompt}. Previous question: ${follow}. Ask a different relevant question based on this response: ${value}`,
                "examiner",
              );
              F(r.text);
            } catch (e: any) {
              M(e.message);
            } finally {
              B(false);
            }
          }}
        >
          {busy ? "Thinking…" : "Ask AI follow-up"}
        </button>
      )}
      {follow && <p>{follow}</p>}
      <p role="status">{msg}</p>
      <b>Transcript</b>
    </div>
  );
}
