// Each film has its own score and six small localized voice tracks.
// The MP4 playback clock controls both the narration and captions.
export function addVoice(video: HTMLVideoElement, url: string, resume: () => void) {
  const controller = new AbortController();
  const { signal } = controller;
  let context: AudioContext | undefined;
  let voice: AudioBuffer | undefined;
  let source: AudioBufferSourceNode | undefined;
  let started = 0;
  let playing = false;
  let waiting = true;
  let held = false;
  function stop() {
    source?.stop();
    source = undefined;
  }
  function sync() {
    if (!context || !voice || !playing || video.paused || video.muted || video.seeking || video.ended) return stop();
    if (source && Math.abs(context.currentTime - started - video.currentTime) < .16) return;
    stop();
    if (video.currentTime >= voice.duration) return;
    source = context.createBufferSource();
    source.buffer = voice;
    const gain = context.createGain();
    gain.gain.value = video.volume;
    source.connect(gain).connect(context.destination);
    started = context.currentTime - video.currentTime;
    source.start(0, video.currentTime);
  }
  const halt = () => { playing = false; stop(); };
  video.addEventListener("playing", () => {
    // The video may reach its first frame before the narration downloads.
    // Hold that frame so a slow connection doesn't skip the opening line.
    if (waiting && !video.muted) {
      held = true;
      video.pause();
      return;
    }
    playing = true;
    sync();
  }, { signal });
  for (const event of ["pause", "waiting", "seeking", "ended", "error"]) video.addEventListener(event, halt, { signal });
  for (const event of ["volumechange", "timeupdate", "seeked"]) video.addEventListener(event, sync, { signal });

  // Unlock audio during the original tap. If loading fails, keep the score
  // and captions available. Never start a recording from a closed preview.
  video.dataset.voice = "loading";
  function ready(buffer?: AudioBuffer) {
    if (signal.aborted || !waiting) return;
    clearTimeout(timer);
    waiting = false;
    voice = buffer;
    video.dataset.voice = buffer ? "ready" : "fallback";
    if (held && !document.hidden && !video.error && video.paused) resume();
    else sync();
  }
  const timer = window.setTimeout(() => ready(), 4000);
  async function load() {
    try {
      context = new AudioContext();
      const [, response] = await Promise.all([context.resume(), fetch(url, { signal })]);
      if (!response.ok) throw new Error("Missing preview narration");
      ready(await context.decodeAudioData(await response.arrayBuffer()));
    } catch {
      ready();
    }
  }
  void load();
  return () => {
    clearTimeout(timer);
    controller.abort();
    stop();
    delete video.dataset.voice;
    void context?.close();
  };
}
