import { useRef, useState } from "react";
import { Play, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react";
import "./player.css";
const time = (v: number) => Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0");
export default function AudioBar({ src }: { src: string }) {
  const ref = useRef<HTMLAudioElement>(null),
    [playing, set] = useState(false),
    [position, seek] = useState(0),
    [duration, load] = useState(0),
    [volume, adjust] = useState(1),
    [muted, mute] = useState(false),
    [error, fail] = useState(false);
  const play = () => ref.current?.play().catch(() => fail(true));
  const label = playing
    ? "Pause audio"
    : position > 0 && position < duration
      ? "Resume audio"
      : "Play audio";
  const sound = muted || !volume ? "Unmute audio" : "Mute audio";
  return (
    <div className="soundBar" role="group" aria-label="Audio controls">
      <audio
        src={src}
        preload="metadata"
        ref={ref}
        onLoadedMetadata={(e) => {
          load(e.currentTarget.duration);
          fail(false);
        }}
        onPlaying={() => set(true)}
        onPause={() => set(false)}
        onEnded={() => set(false)}
        onError={() => fail(true)}
        onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
        onVolumeChange={(e) => {
          adjust(e.currentTarget.volume);
          mute(e.currentTarget.muted);
        }}
      />
      <button
        disabled={!duration}
        title={label}
        aria-label={label}
        onClick={() => (playing ? ref.current?.pause() : play())}
      >
        {playing ? <Pause /> : <Play />}
      </button>
      <button
        disabled={!duration}
        title="Replay audio"
        aria-label="Replay audio"
        onClick={() => {
          ref.current!.currentTime = 0;
          play();
        }}
      >
        <RotateCcw />
      </button>
      <div>
        <input
          type="range"
          title="Seek audio"
          aria-label="Seek audio"
          aria-valuetext={time(position) + " of " + time(duration)}
          disabled={!duration}
          value={position}
          min={0}
          max={duration || 1}
          step={0.1}
          onChange={(e) => (ref.current!.currentTime = +e.target.value)}
        />
        <span>
          {time(position)} / {time(duration)}
        </span>
      </div>
      <button
        title={sound}
        aria-label={sound}
        onClick={() => {
          const a = ref.current!;
          if (!a.volume) {
            a.volume = 1;
            a.muted = false;
          } else a.muted = !a.muted;
        }}
      >
        {muted || !volume ? <VolumeX /> : <Volume2 />}
      </button>
      <input
        type="range"
        title="Adjust volume"
        aria-label="Adjust volume"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(e) => {
          ref.current!.volume = +e.target.value;
          ref.current!.muted = false;
        }}
      />
      {error && (
        <span role="alert">
          Audio unavailable. <button onClick={() => ref.current?.load()}>Retry</button>
        </span>
      )}
    </div>
  );
}
