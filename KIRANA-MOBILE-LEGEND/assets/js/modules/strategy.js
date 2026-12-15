import { STORES, getAllRecords } from "./database.js";
import { renderEmptyState, showToast } from "./ui.js";

const strategyState = {
  activeTab: "tier",
  roleFilter: "Semua",
  laneFilter: "Semua",
  patchFilter: "Semua",
  difficultyFilter: "Semua",
  tierFilter: "Semua",
  counterSearch: "",
  guideCategoryFilter: "Semua",
  compareHeroA: "",
  compareHeroB: ""
};

function getTierBadgeStyle(tier) {
  switch (tier) {
    case "S": return "background:linear-gradient(135deg,#d97706,#fbbf24);color:#090b14;font-weight:900;";
    case "A": return "background:rgba(147,51,234,0.28);color:#e9d5ff;border:1px solid var(--border-purple);";
    case "B": return "background:rgba(59,130,246,0.2);color:#93c5fd;border:1px solid rgba(59,130,246,0.35);";
    default: return "background:rgba(148,163,184,0.16);color:#cbd5e1;border:1px solid var(--border-subtle);";
  }
}

function renderTierTab(tierList) {
  const roles = ["Semua", ...new Set(tierList.map((t) => t.role).filter(Boolean))];
  const lanes = ["Semua", ...new Set(tierList.map((t) => t.lane).filter(Boolean))];
  const patches = ["Semua", ...new Set(tierList.map((t) => t.patchVersion).filter(Boolean))];
  const difficulties = ["Semua", "Mudah", "Sedang", "Sulit"];
  const tiers = ["Semua", "S", "A", "B", "C"];

  const filtered = tierList.filter((item) => {
    if (strategyState.tierFilter !== "Semua" && item.tier !== strategyState.tierFilter) return false;
    if (strategyState.roleFilter !== "Semua" && item.role !== strategyState.roleFilter) return false;
    if (strategyState.laneFilter !== "Semua" && item.lane !== strategyState.laneFilter) return false;
    if (strategyState.patchFilter !== "Semua" && item.patchVersion !== strategyState.patchFilter) return false;
    if (strategyState.difficultyFilter !== "Semua" && (item.difficulty || "").toLowerCase() !== strategyState.difficultyFilter.toLowerCase()) return false;
    return true;
  });

  const filterHtml = `
    <div class="card section-block">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">
        <select id="tier-grade-select" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${tiers.map((t) => `<option value="${t}" ${strategyState.tierFilter === t ? "selected" : ""}>Tier: ${t}</option>`).join("")}</select>
        <select id="tier-role-select" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${roles.map((r) => `<option value="${r}" ${strategyState.roleFilter === r ? "selected" : ""}>Role: ${r}</option>`).join("")}</select>
        <select id="tier-lane-select" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${lanes.map((l) => `<option value="${l}" ${strategyState.laneFilter === l ? "selected" : ""}>Lane: ${l}</option>`).join("")}</select>
        <select id="tier-patch-select" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${patches.map((p) => `<option value="${p}" ${strategyState.patchFilter === p ? "selected" : ""}>Patch: ${p}</option>`).join("")}</select>
        <select id="tier-diff-select" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${difficulties.map((d) => `<option value="${d}" ${strategyState.difficultyFilter === d ? "selected" : ""}>Kesulitan: ${d}</option>`).join("")}</select>
      </div>
    </div>
  `;

  if (filtered.length === 0) return filterHtml + renderEmptyState({ icon: "👑", title: "Tidak ada data Tier List sesuai filter", description: "Coba ubah filter." }).outerHTML;

  return filterHtml + `<div class="grid-2">${filtered.map((entry) => `
    <article class="card card-interactive">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <span class="badge badge-gold">${entry.metaLabel || "META"}</span>
        <span class="badge" style="${getTierBadgeStyle(entry.tier)}">Tier ${entry.tier}</span>
      </div>
      <h3 style="margin:0 0 4px;font-size:1.06rem;font-weight:800;">${entry.heroName}</h3>
      <p style="margin:0 0 8px;font-size:0.78rem;color:var(--text-muted);">${entry.role} • ${entry.lane} • Kesulitan: ${entry.difficulty || "-"}</p>
      <p style="margin:0 0 10px;font-size:0.83rem;color:var(--text-secondary);">${entry.basis || ""}</p>
      <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:var(--text-muted);border-top:1px solid var(--border-subtle);padding-top:8px;">
        <span>Patch: <strong>${entry.patchVersion || "-"}</strong></span>
        <span>Update: <strong>${entry.updatedAt || "-"}</strong></span>
      </div>
    </article>
  `).join("")}</div>`;
}

function renderCounterTab(counters) {
  const q = strategyState.counterSearch.trim().toLowerCase();
  const filtered = counters.filter((c) => !q || (c.enemyHero || "").toLowerCase().includes(q) || (c.recommendedHeroes || []).some((h) => h.toLowerCase().includes(q)));
  const searchHtml = `<div class="card section-block"><input type="search" id="counter-search-input" value="${strategyState.counterSearch}" placeholder="Cari hero lawan atau hero counter..." style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" /></div>`;
  if (filtered.length === 0) return searchHtml + renderEmptyState({ icon: "🛡️", title: "Data counter tidak ditemukan" }).outerHTML;
  return searchHtml + `<div class="grid-2">${filtered.map((c) => `
    <article class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <span class="badge badge-purple">Lawan: ${c.enemyHero}</span>
        <span class="badge badge-gold">Counter</span>
      </div>
      <h3 style="margin:0 0 6px;font-size:1rem;font-weight:800;color:var(--gold-bright);">${(c.recommendedHeroes || []).join(", ") || "-"}</h3>
      <p style="margin:6px 0;font-size:0.83rem;color:var(--text-secondary);"><strong>Alasan:</strong> ${c.reason || "-"}</p>
      <p style="margin:6px 0;font-size:0.83rem;color:var(--text-secondary);"><strong>Strategi:</strong> ${c.strategy || "-"}</p>
      <div class="item-chip-list">${(c.recommendedItems || []).map((it) => `<span class="item-chip">Item: ${it}</span>`).join("")}</div>
    </article>
  `).join("")}</div>`;
}

function renderGuidesTab(strategies) {
  const categories = ["Semua", ...new Set(strategies.map((s) => s.category).filter(Boolean))];
  const filtered = strategies.filter((s) => strategyState.guideCategoryFilter === "Semua" || s.category === strategyState.guideCategoryFilter);
  const filterHtml = `<div class="card section-block" style="padding:10px;"><div style="display:flex;flex-wrap:wrap;gap:6px;">${categories.map((cat) => `<button type="button" class="btn btn-sm ${strategyState.guideCategoryFilter === cat ? "btn-gold" : "btn-ghost"} guide-cat-btn" data-cat="${cat}">${cat}</button>`).join("")}</div></div>`;
  return filterHtml + `<div class="grid-2">${filtered.map((g) => `
    <article class="card">
      <span class="badge badge-purple" style="margin-bottom:8px;">${g.category}</span>
      <h3 style="margin:0 0 6px;font-size:1.04rem;font-weight:800;">${g.title}</h3>
      <p style="margin:0 0 10px;font-size:0.84rem;color:var(--text-secondary);">${g.summary}</p>
      <ul style="margin:0;padding-left:18px;font-size:0.82rem;color:var(--text-secondary);">${(g.steps || []).map((st) => `<li style="margin-bottom:4px;">${st}</li>`).join("")}</ul>
    </article>
  `).join("")}</div>`;
}

function renderCompareTab(heroes) {
  if (!Array.isArray(heroes) || heroes.length < 2) return renderEmptyState({ icon: "⚖️", title: "Data hero kurang" }).outerHTML;
  const heroA = heroes.find((h) => h.id === strategyState.compareHeroA) || heroes[0];
  const heroB = heroes.find((h) => h.id === strategyState.compareHeroB) || heroes.find((h) => h.id !== heroA.id) || heroes[1];
  strategyState.compareHeroA = heroA.id;
  strategyState.compareHeroB = heroB.id;
  return `
    <div class="card section-block">
      <h2 class="section-title" style="margin-bottom:10px;">⚖️ Perbandingan Dua Hero</h2>
      <div class="grid-2" style="margin-bottom:14px;">
        <select id="cmp-hero-a" style="padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${heroes.map((h) => `<option value="${h.id}" ${h.id === heroA.id ? "selected" : ""}>${h.name} (${h.role})</option>`).join("")}</select>
        <select id="cmp-hero-b" style="padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${heroes.map((h) => `<option value="${h.id}" ${h.id === heroB.id ? "selected" : ""}>${h.name} (${h.role})</option>`).join("")}</select>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:0.83rem;">
        <thead><tr style="border-bottom:1px solid var(--border-purple);"><th style="text-align:left;padding:8px;">Aspek</th><th style="text-align:left;padding:8px;color:var(--gold-bright);">${heroA.name}</th><th style="text-align:left;padding:8px;color:var(--purple-bright);">${heroB.name}</th></tr></thead>
        <tbody>
          <tr style="border-bottom:1px solid var(--border-subtle);"><td style="padding:8px;font-weight:700;">Role</td><td style="padding:8px;">${heroA.role}</td><td style="padding:8px;">${heroB.role}</td></tr>
          <tr style="border-bottom:1px solid var(--border-subtle);"><td style="padding:8px;font-weight:700;">Lane</td><td style="padding:8px;">${heroA.lane || "-"}</td><td style="padding:8px;">${heroB.lane || "-"}</td></tr>
          <tr style="border-bottom:1px solid var(--border-subtle);"><td style="padding:8px;font-weight:700;">Spesialisasi</td><td style="padding:8px;">${heroA.specialty || "-"}</td><td style="padding:8px;">${heroB.specialty || "-"}</td></tr>
          <tr><td style="padding:8px;font-weight:700;">Battle Spell</td><td style="padding:8px;">${heroA.battleSpell || "-"}</td><td style="padding:8px;">${heroB.battleSpell || "-"}</td></tr>
        </tbody>
      </table>
    </div>
  `;
}

export async function renderStrategyPage(container, initialPayload = {}) {
  const [heroes, dbTiers, dbCounters] = await Promise.all([
    getAllRecords(STORES.heroes),
    getAllRecords(STORES.tier_lists),
    getAllRecords(STORES.counters)
  ]);
  const tierList = dbTiers.length > 0 ? dbTiers : initialPayload.tierList || [];
  const counters = dbCounters.length > 0 ? dbCounters : initialPayload.counters || [];
  const strategies = initialPayload.strategies || [];

  let contentHtml = "";
  if (strategyState.activeTab === "tier") contentHtml = renderTierTab(tierList);
  else if (strategyState.activeTab === "counter") contentHtml = renderCounterTab(counters);
  else if (strategyState.activeTab === "guides") contentHtml = renderGuidesTab(strategies);
  else if (strategyState.activeTab === "compare") contentHtml = renderCompareTab(heroes);

  const tabs = [
    { id: "tier", label: `👑 Tier List (${tierList.length})` },
    { id: "counter", label: `🛡️ Counter Hero (${counters.length})` },
    { id: "guides", label: `📚 Strategi (${strategies.length})` },
    { id: "compare", label: "⚖️ Perbandingan Hero" }
  ];

  container.innerHTML = `
    <div class="page-header">
      <div><h1 class="page-title">👑 Tier List, Counter & Strategi</h1><p class="page-subtitle">Analisis tier META, counter lawan, panduan lane/rotasi/draft, dan perbandingan hero</p></div>
      <span class="badge badge-gold">Tahap 5 Aktif</span>
    </div>
    <div class="card section-block" style="padding:10px;"><div style="display:flex;flex-wrap:wrap;gap:6px;">${tabs.map((t) => `<button type="button" class="btn btn-sm ${strategyState.activeTab === t.id ? "btn-primary" : "btn-ghost"} strat-tab-btn" data-tab="${t.id}">${t.label}</button>`).join("")}</div></div>
    <div>${contentHtml}</div>
  `;

  const rerender = () => renderStrategyPage(container, initialPayload);
  container.querySelectorAll(".strat-tab-btn").forEach((btn) => btn.addEventListener("click", () => { strategyState.activeTab = btn.getAttribute("data-tab") || "tier"; rerender(); }));
  container.querySelector("#tier-grade-select")?.addEventListener("change", (e) => { strategyState.tierFilter = e.target.value; rerender(); });
  container.querySelector("#tier-role-select")?.addEventListener("change", (e) => { strategyState.roleFilter = e.target.value; rerender(); });
  container.querySelector("#tier-lane-select")?.addEventListener("change", (e) => { strategyState.laneFilter = e.target.value; rerender(); });
  container.querySelector("#tier-patch-select")?.addEventListener("change", (e) => { strategyState.patchFilter = e.target.value; rerender(); });
  container.querySelector("#tier-diff-select")?.addEventListener("change", (e) => { strategyState.difficultyFilter = e.target.value; rerender(); });
  container.querySelector("#counter-search-input")?.addEventListener("input", (e) => { strategyState.counterSearch = e.target.value || ""; rerender(); });
  container.querySelectorAll(".guide-cat-btn").forEach((btn) => btn.addEventListener("click", () => { strategyState.guideCategoryFilter = btn.getAttribute("data-cat") || "Semua"; showToast(`Kategori: ${strategyState.guideCategoryFilter}`); rerender(); }));
  container.querySelector("#cmp-hero-a")?.addEventListener("change", (e) => { strategyState.compareHeroA = e.target.value; rerender(); });
  container.querySelector("#cmp-hero-b")?.addEventListener("change", (e) => { strategyState.compareHeroB = e.target.value; rerender(); });
}