// 시간 여행 타임라인 상태
window.Timeline = (() => {
  const visits = window.VISITS;
  const start = new Date(visits[0].arrive).getTime();
  const end = new Date(visits[visits.length - 1].depart).getTime();
  const FULL_MS = 45000; // 1x에서 전체 재생 45초
  let t = start, playing = false, speed = 1, last = null, homeMode = true;
  const listeners = [];

  function state() {
    const reached = visits.filter(v => new Date(v.arrive).getTime() <= t);
    let current = visits.find(v =>
      new Date(v.arrive).getTime() <= t && t <= new Date(v.depart).getTime()) || null;
    let atHome = false;
    if (!current && homeMode) { current = window.HOME_BASE; atHome = true; }
    if (!current) current = reached[reached.length - 1] || null;
    const stayDay = current && current.arrive
      ? Math.floor((t - new Date(current.arrive).getTime()) / 864e5) + 1 : null;
    return { t, start, end, reached, current, atHome, stayDay,
             ratio: (t - start) / (end - start) };
  }
  function emit() { const s = state(); listeners.forEach(f => f(s)); }
  function on(f) { listeners.push(f); }
  function setTime(ms) { t = Math.min(end, Math.max(start, ms)); emit(); }
  function setRatio(r) { setTime(start + r * (end - start)); }

  function tick(now) {
    if (!playing) return;
    if (last) setTime(t + (now - last) / FULL_MS * (end - start) * speed);
    last = now;
    if (t >= end) { pause(); return; }
    requestAnimationFrame(tick);
  }
  function play() {
    if (t >= end) t = start;
    playing = true; last = null; requestAnimationFrame(tick); emit();
  }
  function pause() { playing = false; emit(); }
  function jump(dir) {
    const times = visits.map(v => new Date(v.arrive).getTime());
    const target = dir > 0 ? times.find(x => x > t + 1000)
                           : [...times].reverse().find(x => x < t - 1000);
    if (target != null) setTime(target);
  }
  return { state, on, setTime, setRatio, play, pause, jump,
           isPlaying: () => playing,
           setSpeed: s => speed = s,
           setHomeMode: on_ => { homeMode = on_; emit(); } };
})();
