/* Tebing Pabeasan 125 — 3D scrollytelling (ArcGIS Maps SDK for JavaScript 4.34) */
require([
  "esri/Map",
  "esri/views/SceneView",
  "esri/layers/GeoJSONLayer",
  "esri/Camera",
  "esri/geometry/Point",
  "esri/core/reactiveUtils"
], (Map, SceneView, GeoJSONLayer, Camera, Point, reactiveUtils) => {
  // ---------- language ----------
  let lang = "id";
  try { lang = localStorage.getItem("p125-lang") || "id"; } catch (e) {}
  const t = (k) => (window.I18N[lang] && window.I18N[lang][k]) || k;

  // ---------- geometry helpers ----------
  const WALL = { lon: 107.45457, lat: -6.834354, heading: 170 }; // base of the north face; camera looks S at the N-facing wall
  const R = 6378137;
  function offset(lon, lat, distM, bearingDeg) {
    const b = (bearingDeg * Math.PI) / 180;
    const dn = distM * Math.cos(b), de = distM * Math.sin(b);
    return [lon + (de / (R * Math.cos((lat * Math.PI) / 180))) * 180 / Math.PI, lat + (dn / R) * 180 / Math.PI];
  }

  // ---------- renderers ----------
  const COLORS = { 1: [56, 214, 140], 2: [64, 160, 255], 3: [255, 159, 67], 4: [255, 82, 92] };
  const tube = (c) => ({
    type: "line-3d",
    symbolLayers: [{ type: "path", profile: "circle", width: 0.35, height: 0.35, material: { color: c }, cap: "round", join: "round" }]
  });
  const routeRenderer = {
    type: "unique-value",
    field: "band",
    uniqueValueInfos: [1, 2, 3, 4].map((b) => ({ value: b, symbol: tube(COLORS[b]) }))
  };

  const routes = new GeoJSONLayer({
    url: "data/routes_north_wall.geojson",
    title: "North Wall 125 routes",
    hasZ: true,
    elevationInfo: { mode: "relative-to-ground" },
    renderer: routeRenderer,
    outFields: ["*"],
    labelingInfo: [{
      labelExpressionInfo: { expression: "$feature.no" },
      symbol: {
        type: "label-3d",
        symbolLayers: [{ type: "text", material: { color: "white" }, halo: { color: [10, 14, 20, 0.9], size: 1.2 }, size: 11, font: { weight: "bold" } }],
        verticalOffset: { screenLength: 22, maxWorldLength: 30, minWorldLength: 4 },
        callout: { type: "line", size: 0.6, color: [255, 255, 255, 0.7] }
      },
      labelPlacement: "above-center"
    }],
    popupTemplate: { title: "{nama}", content: popupContent }
  });

  const wall = new GeoJSONLayer({
    url: "data/wall_north.geojson",
    title: "North Wall panel (illustrative)",
    hasZ: true,
    elevationInfo: { mode: "relative-to-ground" },
    popupEnabled: false,
    renderer: {
      type: "simple",
      symbol: {
        type: "line-3d",
        symbolLayers: [{ type: "path", profile: "quad", width: 0.3, height: 16, anchor: "bottom", material: { color: [230, 226, 214, 0.28] } }]
      }
    }
  });

  const poi = new GeoJSONLayer({
    url: "data/poi.geojson",
    title: "Sectors",
    popupTemplate: { title: "{nama}", content: (f) => (lang === "id" ? f.graphic.attributes.ket_id : f.graphic.attributes.ket_en) },
    renderer: {
      type: "simple",
      symbol: {
        type: "point-3d",
        symbolLayers: [{ type: "icon", resource: { primitive: "circle" }, size: 12, material: { color: [255, 214, 102] }, outline: { color: [20, 20, 20], size: 1.5 } }],
        verticalOffset: { screenLength: 40, maxWorldLength: 200, minWorldLength: 20 },
        callout: { type: "line", size: 1, color: [255, 214, 102] }
      }
    },
    labelingInfo: [{
      labelExpressionInfo: { expression: "$feature.nama" },
      symbol: { type: "label-3d", symbolLayers: [{ type: "text", material: { color: "white" }, halo: { color: [0, 0, 0, 0.8], size: 1 }, size: 12 }] }
    }]
  });

  function popupContent(f) {
    const a = f.graphic.attributes;
    const row = (k, v) => `<tr><th>${t(k)}</th><td>${v === null || v === undefined || v === "" ? t("na") : v}</td></tr>`;
    const stars = a.bintang ? "★".repeat(a.bintang) : t("na");
    return `<table class="pop">${row("grade", a.grade)}${row("len", a.panjang_m ? a.panjang_m + " m" : null)}${row("bolts", a.bolt)}${row("stars", stars)}${row("sector", a.sektor)}${a.fa ? row("fa", a.fa) : ""}${row("src", a.sumber)}</table><p class="pop-note">${t("disclaimer")}</p>`;
  }

  // ---------- map & view ----------
  const map = new Map({ basemap: "satellite", ground: "world-elevation", layers: [poi, wall, routes] });
  const view = new SceneView({
    container: "viewDiv",
    map,
    qualityProfile: "high",
    environment: { atmosphereEnabled: true, lighting: { type: "sun", date: new Date("2026-08-15T09:30:00Z"), directShadowsEnabled: true } },
    camera: { position: { longitude: 107.47, latitude: -6.90, z: 9000 }, heading: 340, tilt: 55 },
    popup: { dockEnabled: true, dockOptions: { position: "top-right", breakpoint: false, buttonEnabled: false } },
    ui: { components: ["zoom", "compass", "navigation-toggle"] }
  });
  view.ui.move(["zoom", "compass", "navigation-toggle"], "bottom-right");

  // ---------- cameras ----------
  let groundZ = 770;
  async function initGround() {
    try {
      const r = await map.ground.queryElevation(new Point({ longitude: WALL.lon, latitude: WALL.lat }));
      groundZ = r.geometry.z;
    } catch (e) { /* keep default */ }
  }
  function camAt(dist, bearingFromWall, height, heading, tilt, anchor) {
    const a = anchor || WALL;
    const [lon, lat] = offset(a.lon, a.lat, dist, bearingFromWall);
    return new Camera({ position: { longitude: lon, latitude: lat, z: groundZ + height }, heading, tilt });
  }
  let siberat = { lon: WALL.lon, lat: WALL.lat };
  const CAMS = {
    intro: () => camAt(560, 350, 230, 170, 60),
    region: () => camAt(4200, 20, 2600, 200, 52),
    history: () => camAt(300, 300, 140, 120, 66),
    karst: () => camAt(700, 70, 330, 250, 60),
    wall: () => camAt(75, 350, 14, 170, 82),
    closeup: () => camAt(28, 345, 9, 165, 82, siberat)
  };
  let current = null;
  function fly(key) {
    if (!CAMS[key] || key === current) return;
    current = key;
    view.goTo(CAMS[key](), { duration: key === "region" ? 3200 : 2400, easing: "in-out-cubic" }).catch(() => {});
  }

  // ---------- route list / filters ----------
  let lv = null, highlight = null, allFeatures = [];
  const activeBands = new Set([1, 2, 3, 4]);

  function renderFilters() {
    const el = document.getElementById("filters");
    el.innerHTML = [1, 2, 3, 4].map((b) =>
      `<button class="chip ${activeBands.has(b) ? "on" : ""}" data-band="${b}" style="--c: rgb(${COLORS[b].join(",")})">${t("b" + b)}</button>`
    ).join("");
    el.querySelectorAll(".chip").forEach((btn) => btn.addEventListener("click", () => {
      const b = +btn.dataset.band;
      activeBands.has(b) ? activeBands.delete(b) : activeBands.add(b);
      if (activeBands.size === 0) [1, 2, 3, 4].forEach((x) => activeBands.add(x));
      applyFilter(); renderFilters(); renderList();
    }));
  }
  function applyFilter() {
    routes.definitionExpression = `band IN (${[...activeBands].join(",")})`;
  }
  function renderList() {
    const el = document.getElementById("routeList");
    el.innerHTML = allFeatures
      .filter((f) => activeBands.has(f.attributes.band))
      .map((f) => {
        const a = f.attributes;
        return `<li><button data-oid="${a.__OBJECTID}" style="--c: rgb(${COLORS[a.band].join(",")})">
          <span class="no">${a.no}</span><span class="nm">${a.nama}</span><span class="gr">${a.grade}</span></button></li>`;
      }).join("");
    el.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => focusRoute(+btn.dataset.oid)));
  }
  function focusRoute(oid) {
    const f = allFeatures.find((x) => x.attributes.__OBJECTID === oid);
    if (!f) return;
    if (highlight) highlight.remove();
    if (lv) highlight = lv.highlight(oid);
    const p = f.geometry.paths[0][0];
    current = null;
    view.goTo(camAt(26, 350, 8, 170, 82, { lon: p[0], lat: p[1] }), { duration: 1400 }).catch(() => {});
    view.openPopup({ features: [f], location: f.geometry.extent.center });
  }

  function renderLegend() {
    document.getElementById("legend").innerHTML = `<h4>${t("legend")}</h4>` +
      [1, 2, 3, 4].map((b) => `<div><i style="background: rgb(${COLORS[b].join(",")})"></i>${t("b" + b)}</div>`).join("");
  }

  // ---------- i18n ----------
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
    renderFilters(); renderList(); renderLegend();
    view.closePopup && view.closePopup();
  }
  document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => {
    lang = b.dataset.lang;
    try { localStorage.setItem("p125-lang", lang); } catch (e) {}
    applyLang();
  }));

  // ---------- boot ----------
  applyLang();
  view.when(async () => {
    await initGround();
    const q = routes.createQuery(); q.where = "1=1"; q.outFields = ["*"]; q.returnGeometry = true;
    const res = await routes.queryFeatures(q);
    allFeatures = res.features.sort((a, b) => a.attributes.no - b.attributes.no);
    const sb = allFeatures.find((f) => f.attributes.nama === "Siberat");
    if (sb) { const p = sb.geometry.paths[0][0]; siberat = { lon: p[0], lat: p[1] }; }
    renderList();
    lv = await view.whenLayerView(routes);

    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          document.querySelectorAll(".chapter").forEach((c) => c.classList.toggle("active", c === e.target));
          fly(e.target.dataset.cam);
          document.getElementById("legend").classList.toggle("show", ["wall", "closeup"].includes(e.target.dataset.cam));
        }
      });
    }, { root: document.getElementById("story"), threshold: 0.5 });
    document.querySelectorAll(".chapter").forEach((c) => obs.observe(c));
    window.__p125 = { view, routes, ready: true };
  });
});
