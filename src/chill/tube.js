let api = null;
function loadApi() {
  return (api ??= new Promise((done, fail) => {
    window.onYouTubeIframeAPIReady = () => done(window.YT);
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; s.remove(); fail(new Error('YouTube could not load')); };
    document.head.append(s);
  }));
}
export const youtubeId = (url) => /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/|shorts\/))([\w-]{11})/.exec(url)?.[1];

export function createTube(host, on) {
  let yt = null, ready = false, starting = false, id = '', wanted = false, loud = 50, late = 0, goal = null, goalEnds = 0;
  const fail = () => { clearTimeout(late); starting = false; on.error(); };
  async function begin() {
    if (starting) return; starting = true;
    late = setTimeout(fail, 12000);
    try {
      const YT = await loadApi(), spot = host.appendChild(document.createElement('div'));
      yt?.destroy(); host.replaceChildren(spot); ready = false;
      yt = new YT.Player(spot, {
        host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', videoId: id, playerVars: { playsinline: 1, rel: 0, fs: 0, origin: location.origin },
        events: {
          onReady() { clearTimeout(late); ready = true; yt.setVolume(loud); if (yt.getVideoData?.()?.video_id !== id) yt.cueVideoById(id); if (wanted) yt.playVideo(); on.change(); },
          onStateChange({ data }) { if (data === 1) on.played(); else if (data === 2) on.halted(); else if (data === 0) on.ended(); on.change(); },
          onError: () => on.error(),
        },
      });
    } catch { fail(); }
  }
  const state = () => (ready ? yt.getPlayerState() : -1);
  return {
    load(next) { id = next; goal = null; if (ready) yt.cueVideoById(id); else begin(); },
    play() { wanted = true; if (ready) yt.playVideo(); else begin(); },
    pause() { wanted = false; if (ready) yt.pauseVideo(); },
    get title() { const d = ready && yt.getVideoData?.(); return d && d.video_id === id ? d.title || '' : ''; },
    get paused() { return ![1, 3].includes(state()); },
    get time() {
      const t = ready ? yt.getCurrentTime() || 0 : 0;
      if (goal !== null && (Math.abs(t - goal) < 1.5 || performance.now() > goalEnds)) goal = null;
      return goal ?? t;
    }, get length() { return ready ? yt.getDuration() || 0 : 0; },
    seek(s) { if (!ready) return; goal = s; goalEnds = performance.now() + 4000; yt.seekTo(s, true); },
    bars(n) { const t = performance.now() / 1000; return Array.from({ length: n }, (_, i) => { const x = i / n; return (0.82 - x * 0.5) * (0.55 + 0.25 * Math.sin(t * (2.1 + x * 3) + i * 1.7) + 0.2 * Math.sin(t * (5.3 - x * 2) + i * 2.9)); }); },
    volume(v) { loud = Math.round(v * 100); if (ready) yt.setVolume(loud); },
  };
}
