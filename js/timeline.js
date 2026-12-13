// 시간 여행 타임라인 상태 (기록 교체 가능)
window.Timeline = (() => {
  let visits = [], start = Date.now(), end = start + 1;
  const FULL_MS = 45000;
  let t = start, playing = false, speed = 1, last = null, homeMode = true;
  const listeners = [];
  function setVisits(v, keepTime) {
    visits = (v || []).slice().sort((a, b) => new Date(a.arrive) - new Date(b.arrive));
    if (visits.length) {
      start = new Date(visits[0].arrive).getTime();
      end = Math.max(start + 1, new Date(visits[visits.length - 1].depart).getTime());
    } else { start = Date.now(); end = start + 1; }
    t = keepTime ? Math.min(end, Math.max(start, t)) : start;
    emit();
  }
  function state() {
    const reached = visits.filter(v => new Date(v.arrive).getTime() <= t);
    let current = visits.find(v =>
      new Date(v.arrive).getTime() <= t && t <= new Date(v.depart).getTime()) || null;
    let atHome = false;
    if (!current && homeMode) { current = window.HOME_BASE; atHome = true; }
    if (!current) current = reached[reached.length - 1] || window.HOME_BASE;
    const stayDay = current && current.arrive
      ? Math.floor((t - new Date(current.arrive).getTime()) / 864e5) + 1 : null;
    return { t, start, end, visits, reached, current, atHome, stayDay,
             ratio: end > start ? (t - start) / (end - start) : 0 };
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
  return { state, on, setTime, setRatio, play, pause, jump, setVisits,
           isPlaying: () => playing, setSpeed: s => speed = s,
           setHomeMode: on_ => { homeMode = on_; emit(); } };
})();
