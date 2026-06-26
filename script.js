
const NASA_KEY       = "DEMO_KEY";
const NASA_APOD_BASE = "https://api.nasa.gov/planetary/apod";
const LAUNCHES_URL   = "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=10&offset=0";
const SOLAR_BASE     = "https://api.le-systeme-solaire.net/rest/bodies/";

const PLANET_API_IDS = {
  mercury: "mercure",
  venus:   "venus",
  earth:   "terre",
  mars:    "mars",
  jupiter: "jupiter",
  saturn:  "saturne",
  uranus:  "uranus",
  neptune: "neptune",
};

const PLANET_AU = {
  mercury: 0.39, venus: 0.72, earth: 1.00, mars: 1.52,
  jupiter: 5.20, saturn: 9.58, uranus: 19.22, neptune: 30.05,
};

const PLANET_COLORS = {
  mercury: "#eab308", venus: "#f97316", earth: "#3b82f6", mars: "#ef4444",
  jupiter: "#fb923c", saturn: "#facc15", uranus: "#06b6d4", neptune: "#2563eb",
};

const PLANET_TYPE = {
  mercury: { label: "Terrestrial", cls: "badge-terrestrial" },
  venus:   { label: "Terrestrial", cls: "badge-terrestrial" },
  earth:   { label: "Terrestrial", cls: "badge-terrestrial" },
  mars:    { label: "Terrestrial", cls: "badge-terrestrial" },
  jupiter: { label: "Gas Giant",   cls: "badge-gas" },
  saturn:  { label: "Gas Giant",   cls: "badge-gas" },
  uranus:  { label: "Ice Giant",   cls: "badge-ice" },
  neptune: { label: "Ice Giant",   cls: "badge-ice" },
};

const PLANET_DESCRIPTIONS = {
  mercury: "Mercury is the smallest planet and closest to the Sun. It has almost no atmosphere, causing extreme temperature swings between day and night.",
  venus:   "Venus is the second planet from the Sun and the hottest in the Solar System, with surface temperatures exceeding 465°C due to its dense CO₂ atmosphere.",
  earth:   "Earth is the third planet from the Sun and the only known world to harbour life. About 71% of Earth's surface is covered with water.",
  mars:    "Mars is the fourth planet from the Sun, known as the Red Planet. It has the tallest volcano (Olympus Mons) and longest canyon (Valles Marineris) in the Solar System.",
  jupiter: "Jupiter is the largest planet in the Solar System. Its Great Red Spot is a centuries-old storm. It has at least 95 known moons.",
  saturn:  "Saturn is the sixth planet from the Sun and second-largest in the Solar System, best known for its stunning ring system made of ice and rock.",
  uranus:  "Uranus is the seventh planet from the Sun. It has the coldest atmosphere in the Solar System and rotates on its side with an axial tilt of 98°.",
  neptune: "Neptune is the eighth and farthest planet from the Sun, known for supersonic winds exceeding 2,100 km/h — the fastest in the Solar System.",
};

const PLANET_FACTS = {
  mercury: ["Closest planet to the Sun", "No moons and no rings", "A year lasts only 88 Earth days", "Temperatures swing from −180°C to 430°C"],
  venus:   ["Hottest planet in the Solar System", "Rotates backwards compared to most planets", "A day on Venus is longer than its year", "Has over 1,600 major volcanoes"],
  earth:   ["Only known planet with liquid water on surface", "Atmosphere is 78% nitrogen", "Magnetic field protects us from solar wind", "Formed approximately 4.54 billion years ago"],
  mars:    ["Home to the tallest volcano in the Solar System", "Two small moons: Phobos and Deimos", "A Martian day is 24 hours 37 minutes", "Ancient river valleys indicate past liquid water"],
  jupiter: ["Largest planet — 1,300 Earths could fit inside", "Great Red Spot is a 300-year-old storm", "Has at least 95 known moons", "Powerful magnetic field, 20,000× Earth's"],
  saturn:  ["Least dense planet — it would float on water", "Rings span 282,000 km but are only ~1 km thick", "Has 146 known moons", "Winds can reach 1,800 km/h"],
  uranus:  ["Rotates on its side — axial tilt of 98°", "Has 13 known rings", "Coldest atmosphere: −224°C", "27 moons named after Shakespeare characters"],
  neptune: ["Farthest planet from the Sun", "Winds exceed 2,100 km/h — fastest in Solar System", "Has a Great Dark Spot storm system", "Takes 165 Earth years to orbit the Sun"],
};

const planetCache = {};
let currentPlanetId = "earth";
const favorites = JSON.parse(localStorage.getItem("cosmos_favs") || "{}");
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = (val !== undefined && val !== null) ? val : "—";
}

function todays() {
  return new Date().toISOString().split("T")[0];
}

function formatDateFull(dateStr) {
  if (!dateStr) return "TBD";
  const d = new Date(dateStr);
  return isNaN(d) ? dateStr : d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

function formatDateShort(dateStr) {
  if (!dateStr) return "TBD";
  const d = new Date(dateStr);
  return isNaN(d) ? "TBD" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTimeUTC(dateStr) {
  if (!dateStr) return "TBD";
  const d = new Date(dateStr);
  if (isNaN(d)) return "TBD";
  const h = String(d.getUTCHours()).padStart(2, "0");
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m} UTC`;
}

function formatOrbitalPeriod(days) {
  if (!days) return "—";
  if (days >= 365) return `${(days / 365.25).toFixed(1)} years`;
  return `${Math.round(days)} days`;
}

function statusBadgeClass(abbrev) {
  if (!abbrev) return "bg-secondary";
  const a = abbrev.toLowerCase();
  if (a === "go")  return "bg-success";
  if (a === "tbc") return "bg-warning text-dark";
  return "bg-info text-dark";
}
document.querySelectorAll(".nav-link[data-section]").forEach(link => {
  link.addEventListener("click", e => {
    e.preventDefault();
    const secId = link.dataset.section;

    // Update active nav
    document.querySelectorAll(".nav-link[data-section]").forEach(l => l.classList.remove("active"));
    link.classList.add("active");

    // Show section
    document.querySelectorAll(".app-section").forEach(s => s.classList.add("d-none"));
    document.getElementById(secId)?.classList.remove("d-none");

    // Close sidebar on mobile
    if (window.innerWidth < 992) {
      document.getElementById("sidebar")?.classList.remove("show");
    }
  });
});

// Mobile sidebar toggle
document.getElementById("sidebar-toggle")?.addEventListener("click", () => {
  document.getElementById("sidebar")?.classList.toggle("show");
});
const apodDateInput = document.getElementById("apod-date-input");
if (apodDateInput) {
  apodDateInput.max   = todays();
  apodDateInput.value = todays();
}

async function loadAPOD(date) {
  const loading   = document.getElementById("apod-loading");
  const imgEl     = document.getElementById("apod-image");
  const iframeEl  = document.getElementById("apod-iframe");
  const container = document.getElementById("apod-image-container");

  // Show loader
  if (loading) loading.classList.remove("d-none");
  if (imgEl)   imgEl.style.display = "none";
  if (iframeEl)iframeEl.classList.add("d-none");
  container?.querySelector(".apod-error-msg")?.remove();

  try {
    const res  = await fetch(`${NASA_APOD_BASE}?api_key=${NASA_KEY}&date=${date}`);
    if (!res.ok) throw new Error(`NASA API error: HTTP ${res.status}`);
    const data = await res.json();

    setText("apod-title",      data.title);
    setText("apod-explanation", data.explanation);
    setText("apod-date-info",   data.date);
    setText("apod-media-type",  data.media_type === "video" ? "Video" : "Image");

    const dateEl = document.getElementById("apod-date");
    if (dateEl) dateEl.textContent = `Astronomy Picture of the Day – ${data.date}`;

    const dateDetailEl = document.getElementById("apod-date-detail");
    if (dateDetailEl) dateDetailEl.innerHTML = `<i class="far fa-calendar me-1"></i>${data.date}`;

    const copyEl = document.getElementById("apod-copyright");
    if (copyEl) copyEl.innerHTML = data.copyright
      ? `&copy; ${data.copyright.trim()}`
      : "&copy; NASA / Public Domain";

    if (loading) loading.classList.add("d-none");

    // Media
    if (data.media_type === "video") {
      if (imgEl)    imgEl.style.display = "none";
      if (iframeEl) {
        iframeEl.src = data.url;
        iframeEl.classList.remove("d-none");
        iframeEl.style.display = "block";
      }
    } else {
      if (iframeEl) iframeEl.classList.add("d-none");
      if (imgEl) {
        imgEl.src   = data.hdurl || data.url;
        imgEl.alt   = data.title || "APOD";
        imgEl.style.display = "block";
      }
    }

  } catch (err) {
    if (loading) loading.classList.add("d-none");
    if (imgEl)   imgEl.style.display = "none";
    setText("apod-title",       "Failed to load");
    setText("apod-explanation", "Could not fetch data from NASA API. Please check your connection or try again later.");
    console.error("APOD Error:", err);
  }
}

document.getElementById("load-date-btn")?.addEventListener("click", () => {
  loadAPOD(apodDateInput?.value || todays());
});
document.getElementById("today-apod-btn")?.addEventListener("click", () => {
  if (apodDateInput) apodDateInput.value = todays();
  loadAPOD(todays());
});

// ============================================================
// LAUNCHES – SpaceDevs
// ============================================================
async function loadLaunches() {
  try {
    const res  = await fetch(LAUNCHES_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const launches = data.results || [];

    setText("launches-count", `${launches.length} Launches`);

    if (launches.length > 0) renderFeaturedLaunch(launches[0]);
    renderLaunchGrid(launches.slice(1));

  } catch (err) {
    document.getElementById("launches-grid").innerHTML = `
      <div class="col-12 text-center py-5 text-danger">
        <i class="fas fa-exclamation-triangle fs-1 d-block mb-3"></i>
        <p>Failed to load launches.<br><small class="text-muted">${err.message}</small></p>
      </div>`;
    document.getElementById("featured-launch").innerHTML = `<p class="text-danger">Failed to load featured launch.</p>`;
  }
}

function renderFeaturedLaunch(launch) {
  const net    = launch.net ? new Date(launch.net) : null;
  const status = launch.status?.abbrev || "TBD";
  const org    = launch.launch_service_provider?.name || "—";
  const rocket = launch.rocket?.configuration?.name   || "—";
  const loc    = launch.pad?.location?.name           || "—";
  const country= launch.pad?.location?.country_code   || "—";
  const desc   = launch.mission?.description          || "Details TBD.";
  const img    = launch.image?.image_url;
  const days   = net ? Math.max(0, Math.ceil((net - Date.now()) / 86400000)) : null;

  const featStatus = document.getElementById("featured-status");
  if (featStatus) {
    featStatus.textContent  = status;
    featStatus.className    = `badge rounded-pill px-3 ${statusBadgeClass(status)}`;
  }

  setText("featured-name",     launch.name || "Unknown Mission");
  setText("featured-org",      org);
  setText("featured-rocket",   rocket);
  setText("featured-date",     net ? formatDateFull(launch.net) : "TBD");
  setText("featured-time",     net ? formatTimeUTC(launch.net)  : "TBD");
  setText("featured-location", loc);
  setText("featured-country",  country);
  setText("featured-desc",     desc);

  if (days !== null) setText("featured-days", days);

  
  const featImg  = document.getElementById("featured-img");
  const featPh   = document.getElementById("featured-img-placeholder");
  if (img && featImg && featPh) {
    featImg.src = img;
    featImg.classList.remove("d-none");
    featPh.classList.add("d-none");
  }

  const detailsBtn = document.getElementById("featured-details-btn");
  if (detailsBtn) detailsBtn.onclick = () => window.open(launch.url || "#", "_blank");

  const favBtn = document.getElementById("featured-fav-btn");
  if (favBtn) {
    updateFavBtn(favBtn, launch.id);
    favBtn.onclick = () => toggleFav(favBtn, launch.id);
  }
}

function renderLaunchGrid(launches) {
  const grid = document.getElementById("launches-grid");
  if (!grid) return;

  if (!launches.length) { grid.innerHTML = ""; return; }

  grid.innerHTML = launches.map(launch => {
    const net    = launch.net ? new Date(launch.net) : null;
    const status = launch.status?.abbrev || "TBD";
    const org    = launch.launch_service_provider?.name || "—";
    const rocket = launch.rocket?.configuration?.name   || "—";
    const loc    = launch.pad?.location?.name           || "—";
    const img    = launch.image?.image_url;
    const isFav  = !!favorites[launch.id];

    return `
    <div class="col-md-6 col-lg-4">
      <div class="launch-card">
        <div class="launch-card-img">
          ${img
            ? `<img src="${img}" alt="${launch.name}" loading="lazy"/>`
            : `<i class="fas fa-rocket fs-1 text-secondary opacity-25"></i>`
          }
          <span class="launch-status badge ${statusBadgeClass(status)}">${status}</span>
        </div>
        <div class="launch-card-body">
          <p class="launch-card-title">${launch.name || "Unknown"}</p>
          <p class="text-muted x-small mb-2"><i class="fas fa-building me-1"></i>${org}</p>
          <p class="text-muted x-small mb-1"><i class="fas fa-calendar me-1"></i>${net ? formatDateShort(launch.net) : "TBD"}</p>
          <p class="text-muted x-small mb-1"><i class="fas fa-clock me-1"></i>${net ? formatTimeUTC(launch.net) : "TBD"}</p>
          <p class="text-muted x-small mb-1"><i class="fas fa-rocket me-1"></i>${rocket}</p>
          <p class="text-muted x-small mb-0"><i class="fas fa-map-marker-alt me-1"></i>${loc}</p>
        </div>
        <div class="launch-card-footer">
          <button class="btn btn-sm btn-secondary flex-grow-1" onclick="window.open('${launch.url || "#"}','_blank')">Details</button>
          <button class="btn btn-sm btn-secondary fav-btn ${isFav ? "favorited" : ""}" data-launch-id="${launch.id}">
            <i class="${isFav ? "fas" : "far"} fa-heart"></i>
          </button>
        </div>
      </div>
    </div>`;
  }).join("");

  // Attach fav listeners
  grid.querySelectorAll(".fav-btn[data-launch-id]").forEach(btn => {
    btn.addEventListener("click", () => toggleFav(btn, btn.dataset.launchId));
  });
}

// Favorites
function toggleFav(btn, id) {
  if (!id) return;
  const icon = btn.querySelector("i");
  if (favorites[id]) {
    delete favorites[id];
    btn.classList.remove("favorited");
    if (icon) { icon.classList.remove("fas"); icon.classList.add("far"); }
  } else {
    favorites[id] = true;
    btn.classList.add("favorited");
    if (icon) { icon.classList.remove("far"); icon.classList.add("fas"); }
  }
  localStorage.setItem("cosmos_favs", JSON.stringify(favorites));
}

function updateFavBtn(btn, id) {
  const icon = btn.querySelector("i");
  if (favorites[id]) {
    btn.classList.add("favorited");
    if (icon) { icon.classList.remove("far"); icon.classList.add("fas"); }
  }
}

async function fetchPlanet(planetId) {
  const apiId = PLANET_API_IDS[planetId];
  if (!apiId) throw new Error("Unknown planet: " + planetId);
  if (planetCache[planetId]) return planetCache[planetId];
  const res = await fetch(SOLAR_BASE + apiId);
  if (!res.ok) throw new Error(`Solar API HTTP ${res.status}`);
  const data = await res.json();
  planetCache[planetId] = data;
  return data;
}

async function showPlanetDetail(planetId) {
  currentPlanetId = planetId;

  document.querySelectorAll(".planet-card").forEach(card => {
    card.classList.toggle("active", card.dataset.planetId === planetId);
  });

  document.querySelectorAll("#planet-comparison-tbody tr[data-planet]").forEach(row => {
    row.classList.toggle("table-active", row.dataset.planet === planetId);
  });

  const detailImg = document.getElementById("planet-detail-image");
  if (detailImg) {
    detailImg.src = `./assets/images/${planetId}.png`;
    detailImg.alt = planetId;
  }
  setText("planet-detail-name",        capitalize(planetId));
  setText("planet-detail-description", PLANET_DESCRIPTIONS[planetId] || "");

  const factsList = document.getElementById("planet-facts");
  if (factsList) {
    const facts = PLANET_FACTS[planetId] || [];
    factsList.innerHTML = facts.map(f => `
      <li class="d-flex align-items-start gap-2 mb-2">
        <i class="fas fa-check text-success mt-1 flex-shrink-0"></i>
        <span class="text-muted">${f}</span>
      </li>`).join("");
  }

  const favBtn = document.getElementById("planet-fav-btn");
  if (favBtn) {
    updateFavBtn(favBtn, `planet-${planetId}`);
    favBtn.onclick = () => toggleFav(favBtn, `planet-${planetId}`);
  }

  const statsIds = [
    "planet-distance","planet-radius","planet-mass","planet-density",
    "planet-orbital-period","planet-rotation","planet-moons","planet-gravity",
    "planet-discoverer","planet-discovery-date","planet-body-type","planet-volume",
    "planet-perihelion","planet-aphelion","planet-eccentricity","planet-inclination",
    "planet-axial-tilt","planet-temp","planet-escape"
  ];
  statsIds.forEach(id => setText(id, "Loading…"));

  try {
    const d = await fetchPlanet(planetId);

    setText("planet-distance",       d.semimajorAxis ? `${(d.semimajorAxis / 1e6).toFixed(1)}M km` : `${PLANET_AU[planetId]} AU`);
    setText("planet-radius",         d.meanRadius     ? `${Number(d.meanRadius).toLocaleString()} km`          : "—");
    setText("planet-mass",           d.mass           ? `${d.mass.massValue} × 10^${d.mass.massExponent} kg`   : "—");
    setText("planet-density",        d.density        ? `${d.density} g/cm³`                                   : "—");
    setText("planet-orbital-period", formatOrbitalPeriod(d.sideralOrbit));
    setText("planet-rotation",       d.sideralRotation ? `${Math.abs(d.sideralRotation).toFixed(2)} hours`     : "—");
    setText("planet-moons",          d.moons           ? d.moons.length                                         : "0");
    setText("planet-gravity",        d.gravity         ? `${d.gravity} m/s²`                                   : "—");

    setText("planet-discoverer",     d.discoveredBy  || "Known since antiquity");
    setText("planet-discovery-date", d.discoveryDate || "Ancient times");
    setText("planet-body-type",      d.bodyType      || "Planet");
    setText("planet-volume",         d.vol           ? `${d.vol.volValue} × 10^${d.vol.volExponent} km³`       : "—");

    setText("planet-perihelion",   d.perihelion    ? `${(d.perihelion / 1e6).toFixed(1)}M km` : "—");
    setText("planet-aphelion",     d.aphelion      ? `${(d.aphelion  / 1e6).toFixed(1)}M km` : "—");
    setText("planet-eccentricity", d.eccentricity  ? d.eccentricity.toFixed(5)               : "—");
    setText("planet-inclination",  d.inclination   ? `${d.inclination}°`                     : "—");
    setText("planet-axial-tilt",   d.axialTilt     ? `${d.axialTilt}°`                       : "—");
    setText("planet-temp",         d.avgTemp       ? `${(d.avgTemp - 273.15).toFixed(0)}°C`  : "—");
    setText("planet-escape",       d.escape        ? `${(d.escape / 1000).toFixed(2)} km/s`  : "—");

  } catch (err) {
    console.error("Planet detail error:", err);
    statsIds.forEach(id => setText(id, "—"));
  }
}

async function buildComparisonTable() {
  const tbody = document.getElementById("planet-comparison-tbody");
  if (!tbody) return;

  const planets = Object.keys(PLANET_API_IDS);
  const results = await Promise.allSettled(planets.map(p => fetchPlanet(p)));

  const earthMassKg = 5.972e24;

  tbody.innerHTML = planets.map((planetId, i) => {
    const res = results[i];
    if (res.status !== "fulfilled") {
      return `<tr data-planet="${planetId}"><td colspan="7" class="text-danger small py-3">${capitalize(planetId)}: load error</td></tr>`;
    }
    const d = res.value;

    const diameter  = d.meanRadius ? Number(Math.round(d.meanRadius * 2)).toLocaleString() : "—";
    const massRel   = d.mass
      ? ((d.mass.massValue * Math.pow(10, d.mass.massExponent)) / earthMassKg).toFixed(3)
      : "—";
    const orbital   = formatOrbitalPeriod(d.sideralOrbit);
    const moons     = d.moons ? d.moons.length : 0;
    const type      = PLANET_TYPE[planetId] || { label: "Planet", cls: "badge-terrestrial" };
    const isActive  = planetId === currentPlanetId ? "table-active" : "";

    return `
      <tr data-planet="${planetId}" class="${isActive}" style="cursor:pointer" onclick="handleTableRowClick('${planetId}')">
        <td class="sticky-col">
          <div class="d-flex align-items-center gap-2">
            <span class="planet-dot" style="background:${PLANET_COLORS[planetId]}"></span>
            <strong>${capitalize(planetId)}</strong>
          </div>
        </td>
        <td class="text-secondary">${PLANET_AU[planetId]}</td>
        <td class="text-secondary">${diameter}</td>
        <td class="text-secondary">${massRel}</td>
        <td class="text-secondary">${orbital}</td>
        <td class="text-secondary">${moons}</td>
        <td><span class="badge ${type.cls} rounded-2 px-2 py-1">${type.label}</span></td>
      </tr>`;
  }).join("");
}

function handleTableRowClick(planetId) {
  // Switch to planets section if not already there
  const planetsSection = document.getElementById("planets");
  if (planetsSection?.classList.contains("d-none")) {
    document.querySelectorAll(".app-section").forEach(s => s.classList.add("d-none"));
    planetsSection.classList.remove("d-none");
    document.querySelectorAll(".nav-link[data-section]").forEach(l => l.classList.remove("active"));
    document.querySelector('.nav-link[data-section="planets"]')?.classList.add("active");
  }
  showPlanetDetail(planetId);
}
document.querySelectorAll(".planet-card").forEach(card => {
  card.addEventListener("click", () => showPlanetDetail(card.dataset.planetId));
});

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
async function init() {
  loadAPOD(todays());
  loadLaunches();
  showPlanetDetail("earth");
  buildComparisonTable();
}

init();