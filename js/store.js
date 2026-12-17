// 데이터층: 데모 모드(localStorage) ↔ Supabase 실제 기록 모드
window.Store = (() => {
  const CFG = "globe-sb-config", DEMO = "globe-real-visits-v1", HOME = "globe-home-base";
  let client = null, mode = "demo", visits = [];

  const cfg = () => { try { return JSON.parse(localStorage.getItem(CFG)); } catch (e) { return null; } };
  const sort = v => v.sort((a, b) => new Date(a.arrive) - new Date(b.arrive));
  const norm = v => ({ id: v.id || ("v" + Math.random().toString(36).slice(2, 10)),
    city: v.city, country: v.country, iso: v.iso, lat: +v.lat, lng: +v.lng,
    arrive: v.arrive, depart: v.depart, title: v.title || "", memo: v.memo || "",
    photos: Array.isArray(v.photos) ? v.photos.slice(0, 3) : [] });

  function demoVisits() {    
    const seed = (window.DEMO_VISITS || window.VISITS || []).map((v, i) => norm({ ...v, id: "demo-" + (i + 1) }));
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO));
      if (Array.isArray(saved)) { 
        const rows = saved.map(norm); 
        const key = v => [v.city, v.arrive].join("|"); 
        const seen = new Set(rows.map(key)); 
        return sort(rows.concat(seed.filter(v => !seen.has(key(v))))); 
      }
    } catch (e) {}
    return sort(seed);
  }
  const saveDemo = () => localStorage.setItem(DEMO, JSON.stringify(visits));

  function makeClient(c) {
    if (!c || !c.url || !c.key || !window.supabase) return null;
    return window.supabase.createClient(c.url.replace(/\/+$/, ""), c.key);
  }

  async function load() {
    const home = (() => { try { return JSON.parse(localStorage.getItem(HOME)); } catch (e) { return null; } })();
    if (home && home.city) window.HOME_BASE = home;
    client = makeClient(cfg());
    if (client) {
      const { data, error } = await client.from("visits").select("*").order("arrive");
      if (error) throw new Error("Supabase 연결 실패: " + error.message);
      mode = "real"; visits = sort((data || []).map(norm));
      try {
        const s = await client.from("settings").select("value").eq("key", "home_base").maybeSingle();
        if (s.data && s.data.value && s.data.value.city) window.HOME_BASE = s.data.value;
      } catch (e) {}
    } else {
      mode = "demo"; visits = demoVisits();
    }
    return { mode, visits };
  }

  async function connect(url, key) {
    const c = { url: url.trim(), key: key.trim() };
    const test = makeClient(c);
    if (!test) throw new Error("URL과 Anon Key를 모두 입력해 주세요.");
    const { error } = await test.from("visits").select("id").limit(1);
    if (error) throw new Error("연결 실패: " + error.message + " (schema.sql을 먼저 실행했는지 확인해 주세요)");
    localStorage.setItem(CFG, JSON.stringify(c));
    return load();
  }
  async function disconnect() {
    localStorage.removeItem(CFG); client = null;
    return load();
  }
  const resetDemo = () => { localStorage.removeItem(DEMO); visits = demoVisits(); return visits; };

  // 사진 리사이징: 긴 변 1600px, JPEG
  function resizePhoto(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(b => b ? res(b) : rej(new Error("사진 변환 실패")), "image/jpeg", 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("사진을 읽지 못했어요")); };
      img.src = url;
    });
  }
  const blobToDataUrl = b => new Promise(r => {
    const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b);
  });

  // 새 사진 파일들을 업로드(실제 모드) 또는 dataURL 변환(데모)해 URL 배열 반환
  async function uploadPhotos(files) {
    const out = [];
    for (const f of files.slice(0, 3)) {
      const blob = await resizePhoto(f);
      if (mode === "real" && client) {
        const path = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
        const { error } = await client.storage.from("visit-photos")
          .upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw new Error("사진 업로드 실패: " + error.message);
        out.push(client.storage.from("visit-photos").getPublicUrl(path).data.publicUrl);
      } else {
        out.push(await blobToDataUrl(blob));
      }
    }
    return out;
  }

  async function saveVisit(v) {
    const row = norm(v);
    if (mode === "real" && client) {
      const payload = { city: row.city, country: row.country, iso: row.iso, lat: row.lat,
        lng: row.lng, arrive: new Date(row.arrive).toISOString(),
        depart: new Date(row.depart).toISOString(), title: row.title,
        memo: row.memo, photos: row.photos };
      let q = v.id && !String(v.id).startsWith("demo-") && !String(v.id).startsWith("v")
        ? client.from("visits").update(payload).eq("id", v.id)
        : client.from("visits").insert(payload);
      const { data, error } = await q.select().single();
      if (error) throw new Error("저장 실패: " + error.message);
      const saved = norm(data);
      visits = sort(visits.filter(x => x.id !== v.id).concat(saved));
      return saved;
    }
    visits = sort(visits.filter(x => x.id !== row.id).concat(row));
    saveDemo();
    return row;
  }

  async function deleteVisit(id) {
    if (mode === "real" && client) {
      const { error } = await client.from("visits").delete().eq("id", id);
      if (error) throw new Error("삭제 실패: " + error.message);
    }
    visits = visits.filter(x => x.id !== id);
    if (mode === "demo") saveDemo();
  }

  async function saveHomeBase(home) {
    window.HOME_BASE = home;
    localStorage.setItem(HOME, JSON.stringify(home));
    if (mode === "real" && client) {
      await client.from("settings").upsert({ key: "home_base", value: home });
    }
  }

  return { load, connect, disconnect, resetDemo, uploadPhotos, saveVisit, deleteVisit,
           saveHomeBase, cfg, get mode() { return mode; }, get visits() { return visits; } };
})();
