import {
  STORES,
  addActivityHistory,
  getAllRecords,
  getFavorites,
  toggleFavorite,
  upsertRecord
} from "./database.js";
import { openModal, renderEmptyState, showToast } from "./ui.js";
import { generateId, nowIso, sanitizeText } from "./utilities.js";

const gearState = {
  activeTab: "builds",
  buildTypeFilter: "Semua",
  itemCategoryFilter: "Semua",
  search: "",
  calcHeroId: "",
  calcSelectedItems: [],
  calcBuildName: "Build Kustom Saya",
  calcBuildType: "Situasional",
  calcSpell: "Flicker",
  calcEmblem: "Fighter Emblem"
};

function getItemPriceMap(items) {
  const map = new Map();
  items.forEach((it) => {
    if (it?.name) map.set(it.name.toLowerCase(), Number(it.price || 0));
  });
  return map;
}

function renderBuildsTab(builds, favBuildIds) {
  const types = ["Semua", "Damage", "Defense", "Sustain", "Critical", "Attack Speed", "Burst", "Anti-Heal", "Situasional"];
  const q = gearState.search.trim().toLowerCase();

  const filtered = builds.filter((b) => {
    const bType = b.buildType || b.build_type || "Situasional";
    const heroName = b.heroName || b.hero_name || b.hero || "";
    const title = b.title || "";
    if (gearState.buildTypeFilter !== "Semua" && bType.toLowerCase() !== gearState.buildTypeFilter.toLowerCase()) {
      return false;
    }
    if (!q) return true;
    return (
      title.toLowerCase().includes(q) ||
      heroName.toLowerCase().includes(q) ||
      bType.toLowerCase().includes(q) ||
      (b.items || []).some((i) => String(i).toLowerCase().includes(q))
    );
  });

  const filterBar = `
    <div class="card section-block">
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <input type="search" id="gear-search-input" value="${gearState.search}" placeholder="Cari nama build, hero, atau item..." style="flex:1;min-width:180px;padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" />
        <select id="build-type-select" style="padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">
          ${types.map((t) => `<option value="${t}" ${gearState.buildTypeFilter === t ? "selected" : ""}>Tipe: ${t}</option>`).join("")}
        </select>
      </div>
    </div>
  `;

  if (filtered.length === 0) {
    return filterBar + renderEmptyState({ icon: "⚔️", title: "Build tidak ditemukan", description: "Coba ubah filter tipe build atau kata kunci pencarian." }).outerHTML;
  }

  const cardsHtml = filtered.map((b) => {
    const id = b.id;
    const isFav = favBuildIds.has(id);
    const bType = b.buildType || b.build_type || "Situasional";
    const heroName = b.heroName || b.hero_name || b.hero || "-";
    const items = Array.isArray(b.items) ? b.items : [];
    return `
      <article class="card card-interactive">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
          <div>
            <span class="badge badge-gold">${bType}</span>
            <span class="badge badge-purple" style="margin-left:4px;">${heroName}</span>
          </div>
          <button type="button" class="icon-btn build-fav-btn" data-fav-id="${id}" data-fav-title="${b.title}" style="width:32px;height:32px;font-size:0.9rem;">${isFav ? "★" : "☆"}</button>
        </div>
        <h3 style="margin:0 0 4px;font-size:1.02rem;font-weight:800;">${b.title}</h3>
        <p style="margin:0 0 8px;font-size:0.78rem;color:var(--text-muted);">Emblem: <strong>${b.emblem || "-"}</strong> • Spell: <strong>${b.spell || "-"}</strong> • Update: <strong>${b.updatedAt || "-"}</strong></p>
        <div class="item-chip-list">${items.map((it, idx) => `<span class="item-chip">${idx + 1}. ${it}</span>`).join("")}</div>
        <p style="margin:8px 0 6px;font-size:0.83rem;color:var(--text-secondary);">${b.explanation || ""}</p>
        <p style="margin:0;font-size:0.78rem;color:var(--gold-bright);">Situasi: ${b.situation || "-"}</p>
      </article>
    `;
  }).join("");

  return `${filterBar}<div class="grid-2">${cardsHtml}</div>`;
}

function renderItemsTab(items, favItemIds) {
  const categories = ["Semua", "Attack", "Magic", "Defense", "Movement", "Jungle", "Roaming"];
  const q = gearState.search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (gearState.itemCategoryFilter !== "Semua" && item.category !== gearState.itemCategoryFilter) return false;
    if (!q) return true;
    return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q) || (item.passiveEffect || "").toLowerCase().includes(q);
  });

  const filterBar = `
    <div class="card section-block">
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <input type="search" id="gear-search-input" value="${gearState.search}" placeholder="Cari nama item atau pasif..." style="flex:1;min-width:180px;padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" />
        <select id="item-category-select" style="padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">
          ${categories.map((c) => `<option value="${c}" ${gearState.itemCategoryFilter === c ? "selected" : ""}>Kategori: ${c}</option>`).join("")}
        </select>
      </div>
    </div>
  `;

  if (filtered.length === 0) return filterBar + `<div class="card"><p style="margin:0;color:var(--text-muted);">Tidak ada item yang cocok.</p></div>`;

  const cardsHtml = filtered.map((item) => {
    const isFav = favItemIds.has(item.id);
    const priceText = Number(item.price) > 0 ? `${Number(item.price).toLocaleString("id-ID")} Gold` : "Blessing / Khusus";
    return `
      <article class="card card-interactive">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="badge badge-purple">${item.category}</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="badge badge-gold">${priceText}</span>
            <button type="button" class="icon-btn item-fav-btn" data-fav-id="${item.id}" data-fav-title="${item.name}" style="width:30px;height:30px;font-size:0.86rem;">${isFav ? "★" : "☆"}</button>
          </div>
        </div>
        <h3 style="margin:0 0 6px;font-size:1.02rem;font-weight:800;">${item.name}</h3>
        <div class="item-chip-list">${(item.attributes || []).map((attr) => `<span class="item-chip">${attr}</span>`).join("")}</div>
        <p style="margin:6px 0;font-size:0.82rem;color:var(--text-secondary);"><strong>Efek Pasif:</strong> ${item.passiveEffect || "-"}</p>
        <p style="margin:6px 0;font-size:0.82rem;color:var(--text-secondary);"><strong>Kegunaan:</strong> ${item.usageNote || "-"}</p>
        <p style="margin:6px 0 0;font-size:0.78rem;color:var(--gold-bright);">Item Counter: ${(item.counterItems || []).join(", ") || "-"}</p>
      </article>
    `;
  }).join("");

  return `${filterBar}<div class="grid-2">${cardsHtml}</div>`;
}

function renderEmblemsTab(emblems) {
  return `<div class="grid-2">${emblems.map((emb) => `
    <article class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span class="badge badge-gold">Emblem</span>
        <span style="font-size:0.76rem;color:var(--text-muted);">Rekomendasi: ${(emb.recommendedHeroes || []).join(", ") || "-"}</span>
      </div>
      <h3 style="margin:0 0 6px;font-size:1.02rem;font-weight:800;">${emb.name}</h3>
      <div class="item-chip-list">${(emb.attributes || []).map((a) => `<span class="item-chip">${a}</span>`).join("")}</div>
      <p style="margin:6px 0;font-size:0.82rem;"><strong>Talent:</strong> ${(emb.talents || []).join(" • ") || "-"}</p>
      <p style="margin:6px 0 0;font-size:0.82rem;color:var(--gold-bright);"><strong>Kombinasi Terbaik:</strong> ${emb.bestCombo || "-"}</p>
    </article>
  `).join("")}</div>`;
}

function renderSpellsTab(spells) {
  return `<div class="grid-2">${spells.map((sp) => `
    <article class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span class="badge badge-purple">${sp.icon || "✨"} Battle Spell</span>
        <span class="badge badge-gold">${sp.cooldownSeconds ? `${sp.cooldownSeconds}s` : "Sesuai Patch"}</span>
      </div>
      <h3 style="margin:0 0 6px;font-size:1.02rem;font-weight:800;">${sp.name}</h3>
      <p style="margin:6px 0;font-size:0.83rem;color:var(--text-secondary);"><strong>Efek:</strong> ${sp.effect || "-"}</p>
      <p style="margin:6px 0;font-size:0.82rem;"><strong>Hero Cocok:</strong> ${(sp.suitableHeroes || []).join(", ") || "-"}</p>
      <p style="margin:6px 0 0;font-size:0.8rem;color:var(--gold-bright);"><strong>Situasi:</strong> ${sp.situationGuide || "-"}</p>
    </article>
  `).join("")}</div>`;
}

function renderMapTab(mapGuide) {
  const lanes = mapGuide?.lanes || [];
  const objectives = mapGuide?.objectives || [];
  return `
    <div class="section-block">
      <h2 class="section-title" style="margin-bottom:10px;">🗺️ Jalur / Lane & Peran</h2>
      <div class="grid-2">${lanes.map((l) => `
        <article class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <h3 style="margin:0;font-size:1rem;font-weight:800;">${l.zone}</h3>
            <span class="badge badge-gold">${l.primaryRole}</span>
          </div>
          <p style="margin:0;font-size:0.83rem;color:var(--text-secondary);">${l.focus}</p>
        </article>
      `).join("")}</div>
    </div>
    <div class="section-block">
      <h2 class="section-title" style="margin-bottom:10px;">🐉 Objektif Permainan</h2>
      <div class="grid-2">${objectives.map((o) => `
        <article class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <h3 style="margin:0;font-size:1rem;font-weight:800;">${o.name}</h3>
            <span class="badge badge-purple">${o.type}</span>
          </div>
          <p style="margin:0;font-size:0.83rem;color:var(--text-secondary);">${o.summary}</p>
        </article>
      `).join("")}</div>
    </div>
  `;
}

function renderCalculatorTab(heroes, items, emblems, spells) {
  const priceMap = getItemPriceMap(items);
  const selectedHero = heroes.find((h) => h.id === gearState.calcHeroId) || heroes[0] || null;
  if (selectedHero && !gearState.calcHeroId) gearState.calcHeroId = selectedHero.id;
  const totalCost = gearState.calcSelectedItems.reduce((sum, itemName) => sum + (priceMap.get(String(itemName).toLowerCase()) || 0), 0);

  return `
    <div class="card section-block">
      <h2 class="section-title" style="margin-bottom:12px;">🧮 Kalkulator Build Interaktif</h2>
      <div class="grid-2" style="margin-bottom:12px;">
        <div>
          <label style="display:block;font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Pilih Hero</label>
          <select id="calc-hero-select" style="width:100%;padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">
            ${heroes.map((h) => `<option value="${h.id}" ${selectedHero && h.id === selectedHero.id ? "selected" : ""}>${h.name} (${h.role})</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Nama Build</label>
          <input type="text" id="calc-build-name" value="${gearState.calcBuildName}" style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" />
        </div>
      </div>
      <div class="grid-2" style="margin-bottom:14px;">
        <div>
          <label style="display:block;font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Emblem</label>
          <select id="calc-emblem-select" style="width:100%;padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">
            ${emblems.map((e) => `<option value="${e.name}" ${gearState.calcEmblem === e.name ? "selected" : ""}>${e.name}</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Battle Spell</label>
          <select id="calc-spell-select" style="width:100%;padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">
            ${spells.map((s) => `<option value="${s.name}" ${gearState.calcSpell === s.name ? "selected" : ""}>${s.name}</option>`).join("")}
          </select>
        </div>
      </div>
      <div style="margin-bottom:14px;">
        <div style="font-size:0.82rem;font-weight:700;margin-bottom:6px;">Klik Item (Maks. 6 Item):</div>
        <div class="item-chip-list">
          ${items.map((it) => `<button type="button" class="item-chip calc-add-item-btn" data-item-name="${it.name}">+ ${it.name}${Number(it.price) > 0 ? ` (${it.price}g)` : ""}</button>`).join("")}
        </div>
      </div>
      <div style="padding:12px;border-radius:12px;background:rgba(147,51,234,0.1);border:1px solid var(--border-purple);margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <strong>Susunan Build Aktif (${gearState.calcSelectedItems.length}/6 Item)</strong>
          <span class="badge badge-gold">Estimasi Gold: ${totalCost.toLocaleString("id-ID")}</span>
        </div>
        ${gearState.calcSelectedItems.length === 0
          ? '<p style="margin:0;font-size:0.82rem;color:var(--text-muted);">Belum ada item dipilih.</p>'
          : `<div style="display:flex;flex-direction:column;gap:6px;">${gearState.calcSelectedItems.map((itemName, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                <span style="font-size:0.84rem;"><strong>#${idx + 1}</strong> ${itemName}</span>
                <div style="display:flex;gap:4px;">
                  <button type="button" class="btn btn-ghost btn-sm calc-move-up" data-idx="${idx}">↑</button>
                  <button type="button" class="btn btn-ghost btn-sm calc-move-down" data-idx="${idx}">↓</button>
                  <button type="button" class="btn btn-ghost btn-sm calc-remove-item" data-idx="${idx}">✕</button>
                </div>
              </div>`).join("")}</div>`}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button type="button" id="calc-save-build-btn" class="btn btn-gold btn-sm">Simpan Build ke Database</button>
        <button type="button" id="calc-share-build-btn" class="btn btn-primary btn-sm">Salin Ringkasan Build</button>
        <button type="button" id="calc-clear-build-btn" class="btn btn-ghost btn-sm">Kosongkan Item</button>
      </div>
    </div>
  `;
}

export async function renderGearMapPage(container, initialPayload = {}) {
  const [heroes, items, builds, favs] = await Promise.all([
    getAllRecords(STORES.heroes),
    getAllRecords(STORES.items),
    getAllRecords(STORES.builds),
    getFavorites()
  ]);
  const emblems = initialPayload.emblems || [];
  const spells = initialPayload.spells || [];
  const mapGuide = initialPayload.mapGuide || {};
  const favBuildIds = new Set(favs.filter((f) => f.target_type === "build").map((f) => f.target_id));
  const favItemIds = new Set(favs.filter((f) => f.target_type === "item").map((f) => f.target_id));

  let tabContentHtml = "";
  if (gearState.activeTab === "builds") tabContentHtml = renderBuildsTab(builds, favBuildIds);
  else if (gearState.activeTab === "items") tabContentHtml = renderItemsTab(items, favItemIds);
  else if (gearState.activeTab === "emblems") tabContentHtml = renderEmblemsTab(emblems);
  else if (gearState.activeTab === "spells") tabContentHtml = renderSpellsTab(spells);
  else if (gearState.activeTab === "map") tabContentHtml = renderMapTab(mapGuide);
  else if (gearState.activeTab === "calculator") tabContentHtml = renderCalculatorTab(heroes, items, emblems, spells);

  const tabs = [
    { id: "builds", label: `⚔️ Build (${builds.length})` },
    { id: "items", label: `🎒 Item (${items.length})` },
    { id: "emblems", label: `💠 Emblem (${emblems.length})` },
    { id: "spells", label: `✨ Spell (${spells.length})` },
    { id: "map", label: "🗺️ Map" },
    { id: "calculator", label: "🧮 Kalkulator" }
  ];

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">⚔️ Build, Item, Emblem, Spell & Map</h1>
        <p class="page-subtitle">Perlengkapan strategi & kalkulator build terhubung dengan database hero</p>
      </div>
      <span class="badge badge-gold">Tahap 4 Aktif</span>
    </div>
    <div class="card section-block" style="padding:10px;">
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${tabs.map((t) => `<button type="button" class="btn btn-sm ${gearState.activeTab === t.id ? "btn-primary" : "btn-ghost"} gear-tab-btn" data-tab="${t.id}">${t.label}</button>`).join("")}
      </div>
    </div>
    <div id="gear-tab-content">${tabContentHtml}</div>
  `;

  const rerender = () => renderGearMapPage(container, initialPayload);
  container.querySelectorAll(".gear-tab-btn").forEach((btn) => btn.addEventListener("click", () => {
    gearState.activeTab = btn.getAttribute("data-tab") || "builds";
    gearState.search = "";
    rerender();
  }));
  container.querySelector("#gear-search-input")?.addEventListener("input", (e) => { gearState.search = e.target.value || ""; rerender(); });
  container.querySelector("#build-type-select")?.addEventListener("change", (e) => { gearState.buildTypeFilter = e.target.value; rerender(); });
  container.querySelector("#item-category-select")?.addEventListener("change", (e) => { gearState.itemCategoryFilter = e.target.value; rerender(); });
  container.querySelectorAll(".build-fav-btn").forEach((btn) => btn.addEventListener("click", async () => {
    const res = await toggleFavorite({ targetType: "build", targetId: btn.getAttribute("data-fav-id"), targetTitle: btn.getAttribute("data-fav-title") || "Build" });
    showToast(res.favorited ? "Masuk Favorit Build" : "Dihapus dari Favorit", "gold");
    rerender();
  }));
  container.querySelectorAll(".item-fav-btn").forEach((btn) => btn.addEventListener("click", async () => {
    const res = await toggleFavorite({ targetType: "item", targetId: btn.getAttribute("data-fav-id"), targetTitle: btn.getAttribute("data-fav-title") || "Item" });
    showToast(res.favorited ? "Masuk Favorit Item" : "Dihapus dari Favorit", "gold");
    rerender();
  }));
  container.querySelector("#calc-hero-select")?.addEventListener("change", (e) => { gearState.calcHeroId = e.target.value; rerender(); });
  container.querySelector("#calc-build-name")?.addEventListener("input", (e) => { gearState.calcBuildName = e.target.value; });
  container.querySelector("#calc-emblem-select")?.addEventListener("change", (e) => { gearState.calcEmblem = e.target.value; });
  container.querySelector("#calc-spell-select")?.addEventListener("change", (e) => { gearState.calcSpell = e.target.value; });
  container.querySelectorAll(".calc-add-item-btn").forEach((btn) => btn.addEventListener("click", () => {
    if (gearState.calcSelectedItems.length >= 6) return showToast("Maksimal 6 item");
    gearState.calcSelectedItems.push(btn.getAttribute("data-item-name"));
    rerender();
  }));
  container.querySelectorAll(".calc-move-up").forEach((btn) => btn.addEventListener("click", () => {
    const idx = Number(btn.getAttribute("data-idx"));
    if (idx > 0) { const a = gearState.calcSelectedItems; [a[idx - 1], a[idx]] = [a[idx], a[idx - 1]]; rerender(); }
  }));
  container.querySelectorAll(".calc-move-down").forEach((btn) => btn.addEventListener("click", () => {
    const idx = Number(btn.getAttribute("data-idx"));
    const a = gearState.calcSelectedItems;
    if (idx < a.length - 1) { [a[idx], a[idx + 1]] = [a[idx + 1], a[idx]]; rerender(); }
  }));
  container.querySelectorAll(".calc-remove-item").forEach((btn) => btn.addEventListener("click", () => {
    gearState.calcSelectedItems.splice(Number(btn.getAttribute("data-idx")), 1);
    rerender();
  }));
  container.querySelector("#calc-clear-build-btn")?.addEventListener("click", () => { gearState.calcSelectedItems = []; rerender(); });
  container.querySelector("#calc-save-build-btn")?.addEventListener("click", async () => {
    if (gearState.calcSelectedItems.length === 0) return showToast("Pilih minimal 1 item");
    const heroObj = heroes.find((h) => h.id === gearState.calcHeroId);
    const saved = await upsertRecord(STORES.builds, {
      id: generateId("build-custom"),
      title: sanitizeText(gearState.calcBuildName || "Build Kustom", 100),
      heroId: heroObj?.id || null,
      heroName: heroObj?.name || "Umum",
      buildType: gearState.calcBuildType,
      items: [...gearState.calcSelectedItems],
      emblem: gearState.calcEmblem,
      spell: gearState.calcSpell,
      explanation: "Build tersimpan dari Kalkulator Build KIRANA MOBILE LEGEND.",
      situation: "Disusun manual oleh pengguna.",
      updatedAt: nowIso().slice(0, 10)
    }, { enqueueSync: true });
    await addActivityHistory("save_custom_build", { buildId: saved.id, title: saved.title });
    showToast(`Build "${saved.title}" tersimpan`, "gold");
  });
  container.querySelector("#calc-share-build-btn")?.addEventListener("click", async () => {
    const heroObj = heroes.find((h) => h.id === gearState.calcHeroId);
    const summary = `KIRANA MOBILE LEGEND — ${sanitizeText(gearState.calcBuildName, 100)}\nHero: ${heroObj?.name || "Umum"} | Spell: ${gearState.calcSpell} | Emblem: ${gearState.calcEmblem}\nItem: ${gearState.calcSelectedItems.join(" -> ") || "Belum dipilih"}`;
    try {
      await navigator.clipboard?.writeText(summary);
      showToast("Ringkasan build disalin", "gold");
    } catch {
      openModal({ title: "Ringkasan Build", bodyHtml: `<pre style="white-space:pre-wrap;font-size:0.8rem;">${summary}</pre>` });
    }
  });
}