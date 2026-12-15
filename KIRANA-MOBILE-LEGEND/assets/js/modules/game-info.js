import { renderEmptyState, showToast } from "./ui.js";

const gameInfoState = {
  activeTab: "dictionary",
  dictSearch: "",
  dictLetter: "Semua",
  esportsSection: "circuits"
};

function renderDictionaryTab(dictionary) {
  const letters = ["Semua", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];
  const q = gameInfoState.dictSearch.trim().toLowerCase();
  const filtered = dictionary.filter((entry) => {
    const firstChar = (entry.term || "").trim().charAt(0).toUpperCase();
    if (gameInfoState.dictLetter !== "Semua" && firstChar !== gameInfoState.dictLetter) return false;
    if (!q) return true;
    return (entry.term || "").toLowerCase().includes(q) || (entry.meaning || "").toLowerCase().includes(q) || (entry.example || "").toLowerCase().includes(q);
  });

  const controlsHtml = `
    <div class="card section-block">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <span style="font-size:0.84rem;font-weight:800;color:var(--gold-bright);">📖 Kamus Istilah MLBB (${filtered.length} dari ${dictionary.length} istilah)</span>
        <button type="button" id="dict-reset-btn" class="section-link">Reset Filter</button>
      </div>
      <input type="search" id="dict-search-input" value="${gameInfoState.dictSearch}" placeholder="Cari istilah (mis. META, CC, Zoning, Snowball, Macro)..." style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);margin-bottom:10px;" />
      <div style="display:flex;flex-wrap:wrap;gap:4px;">${letters.map((ltr) => `<button type="button" class="btn btn-sm ${gameInfoState.dictLetter === ltr ? "btn-gold" : "btn-ghost"} dict-letter-btn" data-letter="${ltr}" style="padding:4px 8px;font-size:0.72rem;">${ltr}</button>`).join("")}</div>
    </div>
  `;

  if (filtered.length === 0) return controlsHtml + renderEmptyState({ icon: "📖", title: "Istilah tidak ditemukan" }).outerHTML;

  return controlsHtml + `<div class="grid-2">${filtered.map((item) => `
    <article class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
        <h3 style="margin:0;font-size:1rem;font-weight:800;color:var(--gold-bright);">${item.term}</h3>
        <span class="badge badge-purple">Istilah MLBB</span>
      </div>
      <p style="margin:0 0 8px;font-size:0.84rem;color:var(--text-secondary);">${item.meaning}</p>
      <div style="padding:8px 10px;border-radius:8px;background:var(--bg-input);border:1px solid var(--border-subtle);font-size:0.79rem;color:var(--text-muted);"><strong style="color:var(--text-primary);">Contoh penggunaan:</strong> ${item.example}</div>
    </article>
  `).join("")}</div>`;
}

function renderRanksTab(ranks) {
  return `<div class="grid-2">${ranks.map((r) => `
    <article class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span class="badge badge-gold">Level #${r.tierOrder}</span>
        <span class="badge badge-purple">Ranked</span>
      </div>
      <h3 style="margin:0 0 6px;font-size:1.04rem;font-weight:800;">${r.name}</h3>
      <p style="margin:0 0 8px;font-size:0.83rem;color:var(--text-secondary);">${r.summary}</p>
      <p style="margin:0;font-size:0.78rem;color:var(--text-muted);">${r.progressionNote || ""}</p>
    </article>
  `).join("")}</div>`;
}

function renderPatchesTab(patches) {
  return `<div class="grid-2">${patches.map((p) => `
    <article class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
        <span class="badge badge-gold">${p.version}</span>
        <span style="font-size:0.76rem;color:var(--text-muted);">Rilis: ${p.releaseDate || "-"}</span>
      </div>
      <h3 style="margin:0 0 6px;font-size:1.04rem;font-weight:800;">${p.title}</h3>
      <p style="margin:0 0 10px;font-size:0.83rem;color:var(--text-secondary);">${p.summary}</p>
      <p style="margin:0;font-size:0.75rem;color:var(--text-muted);">Sumber: <strong>${p.officialSource || "-"}</strong></p>
    </article>
  `).join("")}</div>`;
}

function renderEsportsTab(esports) {
  const circuits = esports?.circuits || [];
  return `<div class="grid-2">${circuits.map((c) => `
    <article class="card">
      <span class="badge badge-purple" style="margin-bottom:6px;">Esports MLBB</span>
      <h3 style="margin:0 0 6px;font-size:1rem;font-weight:800;">${c.name}</h3>
      <p style="margin:0 0 8px;font-size:0.83rem;color:var(--text-secondary);">${c.scope}</p>
      <p style="margin:0;font-size:0.78rem;color:var(--gold-bright);">${c.statusNote}</p>
    </article>
  `).join("")}</div>`;
}

export async function renderGameInfoPage(container, initialPayload = {}) {
  const ranks = initialPayload.ranks || [];
  const patches = initialPayload.patches || [];
  const esports = initialPayload.esports || {};
  const dictionary = initialPayload.dictionary || [];

  let bodyHtml = "";
  if (gameInfoState.activeTab === "dictionary") bodyHtml = renderDictionaryTab(dictionary);
  else if (gameInfoState.activeTab === "ranks") bodyHtml = renderRanksTab(ranks);
  else if (gameInfoState.activeTab === "patches") bodyHtml = renderPatchesTab(patches);
  else if (gameInfoState.activeTab === "esports") bodyHtml = renderEsportsTab(esports);

  const tabs = [
    { id: "dictionary", label: `📖 Kamus (${dictionary.length})` },
    { id: "ranks", label: `🏅 Rank (${ranks.length})` },
    { id: "patches", label: `📜 Patch Notes (${patches.length})` },
    { id: "esports", label: "🏆 Esports" }
  ];

  container.innerHTML = `
    <div class="page-header">
      <div><h1 class="page-title">📜 Informasi Game, Rank, Patch, Esports & Kamus</h1><p class="page-subtitle">Sistem rank, catatan patch, informasi esports, serta kamus istilah MLBB</p></div>
      <span class="badge badge-gold">Tahap 6 Aktif</span>
    </div>
    <div class="card section-block" style="padding:10px;"><div style="display:flex;flex-wrap:wrap;gap:6px;">${tabs.map((t) => `<button type="button" class="btn btn-sm ${gameInfoState.activeTab === t.id ? "btn-primary" : "btn-ghost"} ginfo-tab-btn" data-tab="${t.id}">${t.label}</button>`).join("")}</div></div>
    <div>${bodyHtml}</div>
  `;

  const rerender = () => renderGameInfoPage(container, initialPayload);
  container.querySelectorAll(".ginfo-tab-btn").forEach((btn) => btn.addEventListener("click", () => { gameInfoState.activeTab = btn.getAttribute("data-tab") || "dictionary"; rerender(); }));
  container.querySelector("#dict-search-input")?.addEventListener("input", (e) => { gameInfoState.dictSearch = e.target.value || ""; rerender(); });
  container.querySelectorAll(".dict-letter-btn").forEach((btn) => btn.addEventListener("click", () => { gameInfoState.dictLetter = btn.getAttribute("data-letter") || "Semua"; rerender(); }));
  container.querySelector("#dict-reset-btn")?.addEventListener("click", () => { gameInfoState.dictSearch = ""; gameInfoState.dictLetter = "Semua"; showToast("Filter kamus direset"); rerender(); });
}