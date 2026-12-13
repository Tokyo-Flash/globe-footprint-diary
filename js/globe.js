// 3D 지구본 렌더링 (Globe.gl)
window.GlobeView = (() => {
  const TEX = "https://cdn.jsdelivr.net/npm/three-globe/example/img/";
  let globe, countries = [], night = false;

  function init(el, onPointClick) {
    globe = Globe()(el)
      .globeImageUrl(TEX + "earth-blue-marble.jpg")
      .bumpImageUrl(TEX + "earth-topology.png")
      .backgroundImageUrl(TEX + "night-sky.png")
      .showAtmosphere(true).atmosphereColor("#4da6ff").atmosphereAltitude(0.18)
      .polygonAltitude(0.008)
      .polygonCapColor(() => "rgba(255,209,102,0.45)")
      .polygonSideColor(() => "rgba(255,209,102,0.08)")
      .polygonStrokeColor(() => "rgba(255,209,102,0.7)")
      .arcColor(() => ["rgba(126,232,250,0.1)", "rgba(126,232,250,0.95)"])
      .arcAltitudeAutoScale(0.35).arcStroke(0.7)
      .arcDashLength(0.5).arcDashGap(0.25).arcDashAnimateTime(2200)
      .pointColor(() => "#ffd166").pointAltitude(0.02).pointRadius(0.55)
      .onPointClick(onPointClick)
      .onLabelClick(onPointClick)
      .ringColor(() => t => `rgba(255,90,90,${1 - t})`)
      .ringMaxRadius(4.5).ringPropagationSpeed(2.2).ringRepeatPeriod(900)
      .labelText("city").labelSize(1.5).labelDotRadius(0.35)
      .labelColor(() => "#ffffff").labelAltitude(0.03).labelResolution(2);

    globe.controls().autoRotate = true;
    globe.controls().autoRotateSpeed = 0.35;
    globe.pointOfView({ lat: 32, lng: 120, altitude: 2.1 }, 0);

    fetch("https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries.geo.json")
      .then(r => r.json())
      .then(geo => { countries = geo.features; render(window.Timeline.state()); })
      .catch(() => { countries = []; });

    addEventListener("resize", () => globe.width(innerWidth).height(innerHeight));
    return globe;
  }

  // 현재 시점까지 도달한 방문만 표시 (미래 숨김)
  function render(s) {
    if (!globe) return;
    const reached = s.reached;
    const visitedIso = new Set(reached.map(v => v.iso));
    globe.polygonsData(countries.filter(f => visitedIso.has(f.id)));

    const arcs = [];
    for (let i = 1; i < reached.length; i++)
      arcs.push({ startLat: reached[i-1].lat, startLng: reached[i-1].lng,
                  endLat: reached[i].lat, endLng: reached[i].lng });
    globe.arcsData(arcs);
    globe.pointsData(reached);
    globe.labelsData(s.current ? [s.current] : []);
    globe.ringsData(s.current ? [s.current] : []);
  }

  function flyTo(v) {
    if (v && globe) globe.pointOfView({ lat: v.lat, lng: v.lng, altitude: 1.55 }, 1400);
  }
  function toggleNight() {
    night = !night;
    if (globe) globe.globeImageUrl(TEX + (night ? "earth-night.jpg" : "earth-blue-marble.jpg"));
    return night;
  }
  function setAutoRotate(on) { if (globe) globe.controls().autoRotate = on; }

  return { init, render, flyTo, toggleNight, setAutoRotate };
})();
