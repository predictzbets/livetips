const DATA_BASE = "https://raw.githubusercontent.com/predictzbets/viscotips/main/data";
const predictionsUrl = DATA_BASE + "/predictions.json";
const teamsUrl = DATA_BASE + "/teams.json";
const $ = (selector) => document.querySelector(selector);
let allPredictions = [];
let teamData = {};
let activeSport = "All";

function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function getTeamLogo(name) {
  return teamData[name]?.logo || "";
}
function teamMarkup(name) {
  const logo = getTeamLogo(name);
  return `<span class="team">${logo ? `<img src="${escapeHTML(logo)}" alt="" loading="lazy" onerror="this.style.display='none'">` : ""}<span>${escapeHTML(name)}</span></span>`;
}
function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString(undefined, {day:"numeric",month:"short"});
}
function settledStats(items) {
  const settled = items.filter(p => ["won","lost"].includes(String(p.status).toLowerCase()));
  const won = settled.filter(p => String(p.status).toLowerCase() === "won").length;
  const lost = settled.length - won;
  const rate = settled.length ? Math.round(won / settled.length * 100) : 0;
  return {won,lost,rate,total:settled.length};
}
function renderStats() {
  const stats = settledStats(allPredictions);
  $("#stat-won").textContent = stats.won;
  $("#stat-lost").textContent = stats.lost;
  $("#stat-rate").textContent = stats.rate + "%";
  $("#settled-count").textContent = stats.total;
  $("#result-rate").textContent = stats.rate + "%";
}
function renderFilters() {
  const sports = ["All", ...new Set(allPredictions.map(p => p.sport || "Football"))];
  $("#sport-filters").innerHTML = sports.map(sport =>
    `<button class="filter ${sport === activeSport ? "active" : ""}" data-sport="${escapeHTML(sport)}">${escapeHTML(sport === "All" ? "All sports" : sport)}</button>`
  ).join("");
  $("#sport-filters").querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      activeSport = button.dataset.sport;
      renderFilters();
      renderPredictions();
    });
  });
}
function renderPredictions() {
  const today = localDateKey();
  const items = allPredictions
    .filter(p => p.date === today)
    .filter(p => activeSport === "All" || (p.sport || "Football") === activeSport)
    .sort((a,b) => String(a.time || "").localeCompare(String(b.time || "")));
  $("#prediction-list").innerHTML = items.map(p => {
    const vip = String(p.type).toLowerCase() === "vip";
    const pending = String(p.status).toLowerCase() === "pending";
    const tip = vip && pending ? "VIP PICK — OPEN TELEGRAM" : escapeHTML(p.tip || "Prediction available");
    const tipClass = vip && pending ? "vip-hidden" : "";
    return `<article class="pick-card">
      <div class="pick-time"><b>${escapeHTML(p.time || "TBC")}</b>${escapeHTML(formatDate(p.date))}</div>
      <div><div class="match-meta">${escapeHTML(p.league || p.sport || "Match")}</div><div class="teams">${teamMarkup(p.home || "Home")}<span class="versus">VS</span>${teamMarkup(p.away || "Away")}</div></div>
      <div class="pick-market"><span>${vip ? "VIP PREDICTION" : "MATCH PICK"}</span><b class="${tipClass}">${tip}</b><span class="type-pill ${vip ? "vip" : ""}">${vip ? "VIP" : "FREE"} · ${escapeHTML(p.status || "pending").toUpperCase()}</span></div>
      <div class="pick-odds"><span>ODDS</span><b>${escapeHTML(p.odds || "—")}</b>${vip ? `<br><span class="type-pill vip">VIP ACCESS</span>` : ""}</div>
    </article>`;
  }).join("");
  $("#empty-state").hidden = items.length > 0;
}
async function loadData() {
  try {
    const [predictionsResponse, teamsResponse] = await Promise.all([fetch(predictionsUrl,{cache:"no-store"}),fetch(teamsUrl,{cache:"no-store"})]);
    if (!predictionsResponse.ok) throw new Error("Could not load predictions feed");
    allPredictions = await predictionsResponse.json();
    teamData = teamsResponse.ok ? await teamsResponse.json() : {};
    if (!Array.isArray(allPredictions)) throw new Error("Predictions feed format is invalid");
    renderStats();
    renderFilters();
    renderPredictions();
  } catch (error) {
    $("#prediction-list").innerHTML = '<div class="loading-state">Predictions are temporarily unavailable. Please try again shortly.</div>';
    console.error("LIVETIPS feed error:", error);
  }
}
const menuButton = $(".menu-toggle");
menuButton?.addEventListener("click", () => {
  const nav = $(".main-nav");
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
$("#year").textContent = new Date().getFullYear();
$("#today-label").textContent = new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"}).toUpperCase();
loadData();