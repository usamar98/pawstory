"use client";

import { AudioLines, Music2, Pause, Play, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { inspectMusic, type CustomTrack } from "@/lib/client/custom-music";
import type { EditorText } from "@/lib/marketing/video-editor";
import { videoMusic, type VideoMusic } from "@/lib/video";

export type Soundtrack = { music: VideoMusic; upload?: CustomTrack };
export function musicReady(value: Soundtrack) {
  return value.music !== "upload" || !!value.upload;
}

const time = (seconds: number) => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");

type Props = {
  t: EditorText;
  value: Soundtrack;
  change: (value: Soundtrack) => void;
  duration: number;
};

export function MusicPicker({ t, value, change, duration }: Props) {
  const { music, upload } = value;
  const player = useRef<HTMLAudioElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [playing, setPlaying] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<"badMusic" | "playError">();
  const custom = music === "upload";
  const file = custom ? upload?.file : undefined;
  const start = custom ? upload?.start ?? 0 : 0;
  const volume = custom ? upload?.volume ?? 100 : 100;
  const short = duration === 5;
  const canListen = music !== "silent" && musicReady(value);

  useEffect(() => {
    const audio = player.current;
    if (!audio || music === "silent" || music === "upload" && !file) return;
    const url = file ? URL.createObjectURL(file) : "/music/" + music + (short ? "-short" : "") + ".m4a";
    audio.src = url;
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (file) URL.revokeObjectURL(url);
    };
  }, [music, file, short]);
  useEffect(() => {
    if (player.current) player.current.volume = volume / 100;
  }, [volume]);

  async function choose(input: File) {
    setChecking(true);
    setPlaying(false);
    setError(undefined);
    change({ music: "upload" });
    try {
      const track = await inspectMusic(input);
      change({ music: "upload", upload: track });
    } catch {
      setError("badMusic");
    } finally {
      setChecking(false);
    }
  }

  function listen() {
    const audio = player.current;
    if (!audio) return;
    if (playing) { audio.pause(); return; }
    setError(undefined);
    audio.closest("form")?.querySelector("video")?.pause();
    if (audio.currentTime < start || audio.ended || audio.currentTime >= start + duration) audio.currentTime = start;
    void audio.play().catch(() => setError("playError"));
  }

  return <div className="movie-score">
    <div className="movie-music">
      <label className="movie-format"><Music2 aria-hidden="true" size={16} />{t.music}
        <select value={music} disabled={checking} onChange={event => {
          setPlaying(false);
          setError(undefined);
          change({ ...value, music: event.target.value as VideoMusic });
        }}>
          {videoMusic.map(style => <option key={style} value={style}>{t[style]}</option>)}
        </select>
      </label>
      <audio ref={player} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={event => {
          if (event.currentTarget.currentTime >= start + duration) event.currentTarget.pause();
        }} />
      {canListen && <button className="movie-listen" type="button" onClick={listen}>
        {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? t.stop : t.listen}
      </button>}
    </div>
    {custom && <div className="movie-upload-track">
      <input type="file" hidden ref={picker} accept=".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav" aria-label={t.pickMusic}
        onChange={event => {
          const selected = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (selected) void choose(selected);
        }} />
      <div className="movie-audio-file">
        {upload && <><AudioLines size={20} aria-hidden="true"/><span title={upload.file.name}>{upload.file.name}</span><small>{time(upload.seconds)}</small></>}
        <button type="button" className="movie-link" disabled={checking} onClick={() => picker.current?.click()}>
          {!upload && <Upload size={17} aria-hidden="true" />}{checking ? t.checkingMusic : upload ? t.replaceMusic : t.pickMusic}
        </button>
        {upload && <button type="button" className="movie-delete" aria-label={t.removeMusic} onClick={() => {
          setError(undefined);
          setPlaying(false);
          change({ music: "upload" });
        }}><X size={16} /></button>}
      </div>
      {upload ? <>
        <label className="movie-slider">{t.trackStart}
          <input type="range" min={0} max={Math.max(0, Math.floor(upload.seconds - 1))} step="1" value={start}
            aria-valuetext={time(start)} disabled={upload.seconds < 2}
            onChange={e => {
              const from = Number(e.target.value);
              if (player.current) player.current.currentTime = from;
              change({ music, upload: { ...upload, start: from } });
            }} />
          <span>{time(start)}</span>
        </label>
        <label className="movie-slider">{t.trackVolume}
          <input type="range" min={1} max={100} step="1" value={volume} aria-valuetext={volume + "%"}
            onChange={e => change({ music, upload: { ...upload, volume: Number(e.target.value) } })} />
          <span>{volume}%</span>
        </label>
        <p>{upload.seconds - start < duration ? t.loopMusic : t.trimMusic}</p>
      </> : <p>MP3, M4A, WAV · 25 MB · 10 min</p>}
      <p>{t.trackHelp}</p>
    </div>}
    {error && <p role="alert" className="studio-error">{t[error]}</p>}
  </div>;
}
