// HUD · 통계 · 플레이어 · 설정 · 시점 검색 UI
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s || "").replace(/[&<>"]/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = ms => {
    const d = new Date(ms), p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const toLocal = ms => fmt(ms).replace(" ", "T");
  const haversine = (a, b) => {
    const R = 6371, rad = x => x * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  let track = true, lastCity = null, cardVisit = null;
  const shown = {}; // 통계 카운트업 현재 표시값
  function countUp(id, target) {
    const from = shown[id] || 0;
    if (from === target) { $(id).textContent = target.toLocaleString(); return; }
    shown[id] = target;
    const t0 = performance.now(), dur = 450;
    const step = now => {
      if (shown[id] !== target) return;
      const r = Math.min(1, (now - t0) / dur);
      $(id).textContent = Math.round(from + (target - from) * r).toLocaleString();
      if (r < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // 지구본/편집기 초기화가 실패해도 기록 로딩과 통계 표시는 계속 진행
  try { GlobeView.init($("globe"), v => { Timeline.pause(); showCard(v); }); }
  catch (e) { console.error("지구본 초기화 실패", e); }
  try { Editor.init(); } catch (e) { console.error("편집기 초기화 실패", e); }

  function showCard(v) {
    if (!v || !v.arrive) return;
    cardVisit = v;
    $("card-title").textContent = v.title ? `${v.city} · ${v.title}` : v.city;
    $("card-meta").textContent = `${fmt(new Date(v.arrive))} → ${fmt(new Date(v.depart))} · ${v.country}`;
    $("card-memo").textContent = v.memo || "";
    $("card-photos").innerHTML = (v.photos || []).map(u =>
      `<img src="${esc(u)}" alt="여행 사진">`).join("");
    $("card-photos").querySelectorAll("img").forEach(img =>
      img.onclick = () => { $("lightbox-img").src = img.src; $("lightbox").hidden = false; });
    $("card").hidden = false;
  }
  $("card-close").onclick = () => $("card").hidden = true;
  $("lightbox").onclick = () => $("lightbox").hidden = true;
  $("card-edit").onclick = () => { if (cardVisit) Editor.open(cardVisit, afterSave); };
  $("card-delete").onclick = async () => {
    if (!cardVisit || !confirm(`"${cardVisit.city}" 기록을 삭제할까요?`)) return;
    try { await Store.deleteVisit(cardVisit.id); $("card").hidden = true; refresh(true); }
    catch (e) { alert(e.message); }
  };
  // 바텀시트 아래로 쓸어 닫기 (아이폰)
  [["card"], ["drawer"]].forEach(([id]) => {
    let y0 = null;
    $(id).addEventListener("touchstart", e => y0 = e.touches[0].clientY, { passive: true });
    $(id).addEventListener("touchend", e => {
      if (y0 != null && e.changedTouches[0].clientY - y0 > 70 && $(id).scrollTop <= 0)
        $(id).hidden = true;
      y0 = null;
    }, { passive: true });
  });

  function renderDrawer(visits) {
    const box = $("drawer-list");
    if (!visits.length) {
      box.innerHTML = `<p class="drawer-empty">아직 기록이 없어요.<br>＋ 버튼으로 첫 발자취를 추가해 보세요.</p>`;
      return;
    }
    let year = null, html = "";
    [...visits].reverse().forEach(v => { // 최신순, 연도별
      const y = new Date(v.arrive).getFullYear();
      if (y !== year) { year = y; html += `<div class="drawer-year">${y}년</div>`; }
      html += `<div class="drawer-item" data-id="${esc(v.id)}"><b>${esc(v.city)}</b>${v.title ? " · " + esc(v.title) : ""}
        <small>${fmt(new Date(v.arrive))} · ${esc(v.country)}</small></div>`;
    });
    box.innerHTML = html;
    box.querySelectorAll(".drawer-item").forEach(el =>
      el.onclick = () => {
        const v = Store.visits.find(x => String(x.id) === el.dataset.id);
        if (!v) return;
        Timeline.pause();
        Timeline.setTime(new Date(v.arrive).getTime());
        GlobeView.flyTo(v); showCard(v);
        if (innerWidth <= 640) $("drawer").hidden = true;
      });
  }

  function badge() {
    $("demo-badge").textContent = Store.mode === "real"
      ? "내 기록 모드 · Supabase 연결됨"
      : "데모 모드 · 샘플 데이터 (⚙️에서 Supabase 연결)";
    $("set-mode").textContent = Store.mode === "real"
      ? "지금은 내 기록 모드예요. 기록이 Supabase에 저장돼요."
      : "지금은 데모 모드예요. 샘플 기록으로 둘러볼 수 있고, 추가·수정도 이 기기에만 저장돼요.";
  }
  function refresh(keepTime) {
    renderDrawer(Store.visits);
    badge();
    Timeline.setVisits(Store.visits, keepTime);
  }
  function afterSave(saved) {
    refresh(true);
    if (saved) {
      Timeline.setTime(new Date(saved.arrive).getTime());
      GlobeView.flyTo(saved); showCard(saved);
    } else $("card").hidden = true;
  }

  Timeline.on(s => {
    GlobeView.render(s);
    $("hud-date").textContent = fmt(s.t);
    $("hud-place").textContent = s.current ? `${s.current.city}, ${s.current.country}` : "—";
    $("hud-day").textContent = s.atHome ? "기본 거주지"
      : s.stayDay ? `체류 ${s.stayDay}일차` : "";
    if (document.activeElement !== $("scrub"))
      $("scrub").value = Math.round(s.ratio * 1000);
    $("btn-play").textContent = Timeline.isPlaying() ? "⏸" : "▶";

    countUp("st-countries", new Set(s.reached.map(v => v.iso)).size);
    countUp("st-cities", new Set(s.reached.map(v => v.city)).size);
    countUp("st-visits", s.reached.length);
    countUp("st-days", Math.round(s.reached.reduce((sum, v) =>
      sum + Math.max(0, Math.min(s.t, new Date(v.depart)) - new Date(v.arrive)) / 864e5, 0)));
    let km = 0;
    for (let i = 1; i < s.reached.length; i++) km += haversine(s.reached[i - 1], s.reached[i]);
    countUp("st-km", Math.round(km));

    const reachedIds = new Set(s.reached.map(v => String(v.id)));
    document.querySelectorAll(".drawer-item").forEach(el =>
      el.classList.toggle("active", reachedIds.has(el.dataset.id)));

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
  $("btn-night").onclick = e => e.currentTarget.textContent = GlobeView.toggleNight() ? "☀️" : "🌙";
  $("btn-track").onclick = e => { track = !track; e.currentTarget.classList.toggle("on", track); };
  let home = true;
  $("btn-home").onclick = e => { home = !home; e.currentTarget.classList.toggle("on", home); Timeline.setHomeMode(home); };
  $("btn-list").onclick = () => $("drawer").hidden = !$("drawer").hidden;
  $("btn-add").onclick = () => Editor.open(null, afterSave);

  // 날짜·시간 시점 검색
  const describeAt = ms => {
    const v = Store.visits.find(x =>
      new Date(x.arrive) <= ms && ms <= new Date(x.depart));
    if (v) return `${fmt(ms)}에는 ${v.city}, ${v.country}에 있었어요.`;
    const prev = [...Store.visits].reverse().find(x => new Date(x.depart) < ms);
    const next = Store.visits.find(x => new Date(x.arrive) > ms);
    let s = `${fmt(ms)}에는 여행 기록이 없어요. 기본 거주지(${window.HOME_BASE.city})로 표시돼요.`;
    if (prev) s += ` 직전은 ${prev.city},`;
    if (next) s += ` 다음은 ${next.city}(${fmt(new Date(next.arrive))})예요.`;
    return s;
  };
  $("btn-search").onclick = () => {
    $("se-when").value = toLocal(Timeline.state().t);
    $("se-result").textContent = describeAt(Timeline.state().t);
    $("searcher").hidden = false;
  };
  $("se-when").onchange = e => {
    if (e.target.value) $("se-result").textContent = describeAt(new Date(e.target.value).getTime());
  };
  $("se-today").onclick = () => {
    $("se-when").value = toLocal(Date.now());
    $("se-result").textContent = describeAt(Date.now());
  };
  $("se-go").onclick = () => {
    const v = $("se-when").value;
    if (!v) return;
    Timeline.pause();
    Timeline.setTime(new Date(v).getTime());
    const cur = Timeline.state().current;
    if (cur) GlobeView.flyTo(cur);
    $("searcher").hidden = true;
  };
  $("se-close").onclick = () => $("searcher").hidden = true;
  $("searcher").addEventListener("click", e => { if (e.target.id === "searcher") $("searcher").hidden = true; });

  // 설정 · Supabase 연결 · 기본 거주지
  let homePick = null;
  $("btn-settings").onclick = () => {
    const c = Store.cfg();
    $("set-url").value = c ? c.url : "";
    $("set-key").value = c ? c.key : "";
    $("set-home").value = window.HOME_BASE.city;
    $("set-home-picked").textContent =
      `${window.HOME_BASE.city}, ${window.HOME_BASE.country} (${window.HOME_BASE.iso})`;
    $("set-error").textContent = "";
    badge();
    $("settings").hidden = false;
  };
  $("set-close").onclick = () => $("settings").hidden = true;
  $("settings").addEventListener("click", e => { if (e.target.id === "settings") $("settings").hidden = true; });
  $("set-home").addEventListener("input", e => {
    homePick = null;
    CitySearch.search(e.target.value, rows => {
      const box = $("set-home-suggest");
      if (!rows.length) { box.hidden = true; return; }
      box.innerHTML = rows.map((c, i) =>
        `<div class="suggest-item" data-i="${i}"><b>${esc(c.city)}</b> · ${esc(c.country)} <small>${esc(c.iso)}</small></div>`).join("");
      box.hidden = false;
      box.querySelectorAll(".suggest-item").forEach(el =>
        el.onclick = async () => {
          homePick = rows[+el.dataset.i];
          $("set-home").value = homePick.city;
          $("set-home-picked").textContent = `${homePick.city}, ${homePick.country} (${homePick.iso})`;
          box.hidden = true;
          await Store.saveHomeBase(homePick);
          Timeline.setVisits(Store.visits, true);
        });
    });
  });
  $("set-connect").onclick = async () => {
    const btn = $("set-connect");
    btn.disabled = true; btn.textContent = "연결 중…";
    try {
      await Store.connect($("set-url").value, $("set-key").value);
      refresh(false);
      $("set-error").textContent = "";
      $("settings").hidden = true;
    } catch (e) {
      $("set-error").textContent = e.message;
    } finally {
      btn.disabled = false; btn.textContent = "연결";
    }
  };
  $("set-demo").onclick = async () => {
    await Store.disconnect();
    refresh(false);
    $("settings").hidden = true;
  };
  $("set-reset-demo").onclick = async () => {
    if (Store.mode !== "demo") await Store.disconnect();
    Store.resetDemo();
    refresh(false);
    $("settings").hidden = true;
  };

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      ["editor", "searcher", "settings", "lightbox"].forEach(id => $(id).hidden = true);
      $("card").hidden = true; $("drawer").hidden = true;
    }
    if (e.code === "Space" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault();
      Timeline.isPlaying() ? Timeline.pause() : Timeline.play();
    }
  });

  (async () => {
    let loadError = null;
    try {
      await Store.load();
    } catch (e) {
      // 연결 정보가 잘못됐으면 데모로 폴백하고 이유 표시
      loadError = e;
      try { await Store.disconnect(); } catch (e2) { console.error(e2); }
    }
    try {
      refresh(false);
    } catch (e) {
      console.error(e);
      $("demo-badge").textContent = "기록을 불러오지 못했어요. 새로고침해 주세요.";
      return;
    }
    if (loadError)
      $("demo-badge").textContent = loadError.message + " · 데모 모드로 열었어요";
  })();
})();
