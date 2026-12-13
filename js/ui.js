// HUD · 통계 · 플레이어 UI
(() => {
  const $ = id => document.getElementById(id);
  const fmt = ms => {
    const d = new Date(ms), p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const haversine = (a, b) => {
    const R = 6371, rad = x => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat/2)**2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng/2)**2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  let track = true, lastCity = null;
  GlobeView.init($("globe"), v => showCard(v));

  function showCard(v) {
    if (!v || !v.title) return;
    $("card-title").textContent = `${v.city} · ${v.title}`;
    $("card-meta").textContent = `${fmt(new Date(v.arrive))} → ${fmt(new Date(v.depart))} · ${v.country}`;
    $("card-memo").textContent = v.memo || "";
    $("card").hidden = false;
  }
  $("card-close").onclick = () => $("card").hidden = true;

  Timeline.on(s => {
    GlobeView.render(s);
    $("hud-date").textContent = fmt(s.t);
    $("hud-place").textContent = s.current ? `${s.current.city}, ${s.current.country}` : "—";
    $("hud-day").textContent = s.atHome ? "기본 거주지"
      : s.stayDay ? `체류 ${s.stayDay}일차` : "";
    $("scrub").value = Math.round(s.ratio * 1000);
    $("btn-play").textContent = Timeline.isPlaying() ? "⏸" : "▶";

    $("st-countries").textContent = new Set(s.reached.map(v => v.iso)).size;
    $("st-cities").textContent = new Set(s.reached.map(v => v.city)).size;
    let km = 0;
    for (let i = 1; i < s.reached.length; i++) km += haversine(s.reached[i-1], s.reached[i]);
    $("st-km").textContent = Math.round(km).toLocaleString();

    document.querySelectorAll(".drawer-item").forEach((el, i) =>
      el.classList.toggle("active", s.reached.includes(window.VISITS[i])));

    const key = s.current && (s.current.city + (s.current.arrive || ""));
    if (track && key && key !== lastCity) GlobeView.flyTo(s.current);
    lastCity = key;
    GlobeView.setAutoRotate(!Timeline.isPlaying());
  });

  $("btn-play").onclick = () => Timeline.isPlaying() ? Timeline.pause() : Timeline.play();
  $("btn-prev").onclick = () => Timeline.jump(-1);
  $("btn-next").onclick = () => Timeline.jump(1);
  $("scrub").oninput = e => Timeline.setRatio(e.target.value / 1000);
  $("speed").onchange = e => Timeline.setSpeed(+e.target.value);
  $("jump").onchange = e => e.target.value && Timeline.setTime(new Date(e.target.value).getTime());
  $("btn-night").onclick = e => e.target.textContent = GlobeView.toggleNight() ? "☀️" : "🌙";
  $("btn-track").onclick = e => { track = !track; e.target.classList.toggle("on", track); };
  let home = true;
  $("btn-home").onclick = e => { home = !home; e.target.classList.toggle("on", home); Timeline.setHomeMode(home); };
  $("btn-list").onclick = () => $("drawer").hidden = !$("drawer").hidden;

  $("drawer-list").innerHTML = window.VISITS.map((v, i) =>
    `<div class="drawer-item" data-i="${i}"><b>${v.city}</b> · ${v.title}
     <small>${fmt(new Date(v.arrive))} · ${v.country}</small></div>`).join("");
  document.querySelectorAll(".drawer-item").forEach(el =>
    el.onclick = () => {
      const v = window.VISITS[+el.dataset.i];
      Timeline.setTime(new Date(v.arrive).getTime());
      GlobeView.flyTo(v); showCard(v);
    });

  Timeline.setRatio(0);
})();
