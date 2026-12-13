// 방문 기록 추가·수정 모달 (도시 자동완성 + 사진 최대 3장)
window.Editor = (() => {
  const $ = id => document.getElementById(id);
  let editing = null, picked = null, keptPhotos = [], newFiles = [], onDone = null;

  const toLocal = iso => {
    const d = new Date(iso), p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const esc = s => String(s || "").replace(/[&<>"]/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function renderPhotos() {
    const box = $("ed-photos");
    box.innerHTML = keptPhotos.map((u, i) =>
      `<span class="thumb"><img src="${esc(u)}" alt=""><button type="button" data-k="${i}">✕</button></span>`).join("")
      + newFiles.map((f, i) =>
      `<span class="thumb"><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-n="${i}">✕</button></span>`).join("");
    box.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { keptPhotos.splice(+b.dataset.k, 1); renderPhotos(); });
    box.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { newFiles.splice(+b.dataset.n, 1); renderPhotos(); });
    $("ed-photo-btn").disabled = keptPhotos.length + newFiles.length >= 3;
  }

  function pick(c) {
    picked = c;
    $("ed-city").value = c.city;
    $("ed-picked").textContent = `${c.city}, ${c.country} (${c.iso}) · ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`;
    $("ed-suggest").hidden = true;
  }

  function open(visit, done) {
    editing = visit || null; onDone = done;
    picked = visit ? { city: visit.city, country: visit.country, iso: visit.iso, lat: visit.lat, lng: visit.lng } : null;
    keptPhotos = visit ? (visit.photos || []).slice() : [];
    newFiles = [];
    $("ed-heading").textContent = visit ? "기록 수정" : "발자취 추가";
    $("ed-city").value = visit ? visit.city : "";
    $("ed-picked").textContent = picked
      ? `${picked.city}, ${picked.country} (${picked.iso}) · ${picked.lat.toFixed(4)}, ${picked.lng.toFixed(4)}` : "";
    $("ed-arrive").value = visit ? toLocal(visit.arrive) : "";
    $("ed-depart").value = visit ? toLocal(visit.depart) : "";
    $("ed-title").value = visit ? visit.title : "";
    $("ed-memo").value = visit ? visit.memo : "";
    $("ed-error").textContent = "";
    $("ed-delete").hidden = !visit;
    $("ed-suggest").hidden = true;
    renderPhotos();
    $("editor").hidden = false;
    setTimeout(() => $("ed-city").focus(), 50);
  }
  const close = () => { $("editor").hidden = true; };

  async function save() {
    const err = $("ed-error");
    if (!picked) { err.textContent = "도시를 검색해서 목록에서 골라 주세요."; return; }
    const arrive = $("ed-arrive").value, depart = $("ed-depart").value;
    if (!arrive || !depart) { err.textContent = "도착·출발 일시를 입력해 주세요."; return; }
    if (new Date(depart) < new Date(arrive)) { err.textContent = "출발이 도착보다 빠를 수 없어요."; return; }
    const btn = $("ed-save");
    btn.disabled = true; btn.textContent = "저장 중…";
    try {
      const uploaded = newFiles.length ? await Store.uploadPhotos(newFiles) : [];
      const saved = await Store.saveVisit({
        id: editing ? editing.id : undefined,
        city: picked.city, country: picked.country, iso: picked.iso,
        lat: picked.lat, lng: picked.lng, arrive, depart,
        title: $("ed-title").value.trim(), memo: $("ed-memo").value.trim(),
        photos: keptPhotos.concat(uploaded).slice(0, 3)
      });
      close();
      if (onDone) onDone(saved);
    } catch (e) {
      err.textContent = e.message;
    } finally {
      btn.disabled = false; btn.textContent = "저장";
    }
  }

  function init() {
    $("ed-city").addEventListener("input", e => {
      picked = null; $("ed-picked").textContent = "";
      CitySearch.search(e.target.value, rows => {
        const box = $("ed-suggest");
        if (!rows.length) { box.hidden = true; return; }
        box.innerHTML = rows.map((c, i) =>
          `<div class="suggest-item" data-i="${i}"><b>${esc(c.city)}</b> · ${esc(c.country)} <small>${esc(c.iso)}</small></div>`).join("");
        box.hidden = false;
        box.querySelectorAll(".suggest-item").forEach(el =>
          el.onclick = () => pick(rows[+el.dataset.i]));
      });
    });
    $("ed-photo-btn").onclick = () => $("ed-file").click();
    $("ed-file").onchange = e => {
      const room = 3 - keptPhotos.length - newFiles.length;
      newFiles = newFiles.concat([...e.target.files].slice(0, Math.max(0, room)));
      e.target.value = "";
      renderPhotos();
    };
    $("ed-save").onclick = save;
    $("ed-cancel").onclick = close;
    $("ed-close").onclick = close;
    $("editor").addEventListener("click", e => { if (e.target.id === "editor") close(); });
    $("ed-delete").onclick = async () => {
      if (!editing || !confirm(`"${editing.city}" 기록을 삭제할까요?`)) return;
      try {
        await Store.deleteVisit(editing.id);
        close();
        if (onDone) onDone(null);
      } catch (e) { $("ed-error").textContent = e.message; }
    };
  }
  return { init, open, close };
})();
