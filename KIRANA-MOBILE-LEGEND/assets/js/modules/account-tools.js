import {
  STORES,
  addActivityHistory,
  getActivityHistory,
  getAllRecords,
  getFavorites,
  getSetting,
  setSetting,
  upsertRecord
} from "./database.js";
import { getSupabaseClient, isSupabaseConfigured, signInWithEmail, signOutUser, signUpWithEmail } from "./supabase-client.js";
import { renderEmptyState, showToast } from "./ui.js";
import { nowIso } from "./utilities.js";

const PREF_KEYS = { theme: "pref_theme", fontScale: "pref_font_scale" };

export async function applySavedPreferences() {
  const theme = (await getSetting(PREF_KEYS.theme)) || "dark";
  const fontScale = (await getSetting(PREF_KEYS.fontScale)) || "normal";
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-font-scale", fontScale);
}

export async function fetchVerifiedUserProfile(sessionUser) {
  if (!sessionUser) return { authenticated: false, userId: null, email: null, role: "guest", isAdmin: false };
  let dbRole = "user";
  let dbIsAdmin = false;
  if (isSupabaseConfigured()) {
    const client = await getSupabaseClient();
    if (client) {
      const { data } = await client.from("profiles").select("role, is_admin").eq("id", sessionUser.id).maybeSingle();
      if (data) {
        dbRole = String(data.role || "user").toLowerCase();
        dbIsAdmin = Boolean(data.is_admin === true || dbRole === "admin");
      }
    }
  }
  return { authenticated: true, userId: sessionUser.id, email: sessionUser.email || "", role: dbIsAdmin ? "admin" : dbRole, isAdmin: dbIsAdmin };
}

export async function renderAccountPage(container, { sessionUser, onAuthChange, onNavigate } = {}) {
  const verified = await fetchVerifiedUserProfile(sessionUser);
  const currentTheme = (await getSetting(PREF_KEYS.theme)) || "dark";
  const currentFont = (await getSetting(PREF_KEYS.fontScale)) || "normal";
  const [heroes, items, builds, favs, history] = await Promise.all([
    getAllRecords(STORES.heroes), getAllRecords(STORES.items), getAllRecords(STORES.builds), getFavorites(), getActivityHistory(20)
  ]);

  container.innerHTML = `
    <div class="page-header">
      <div><h1 class="page-title">👤 Akun, Preferensi & Data</h1><p class="page-subtitle">Kelola sesi akun, peran akses, tema/font, pencadangan data, dan statistik</p></div>
      <span class="badge badge-gold">${verified.isAdmin ? "ADMIN TERVERIFIKASI" : verified.authenticated ? "USER LOGIN" : "MODE TAMU"}</span>
    </div>
    <div class="grid-2 section-block">
      <div class="card">
        <h2 class="section-title" style="margin-bottom:8px;">🔐 Autentikasi & Profil Akun</h2>
        ${!isSupabaseConfigured() ? `<p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 10px;">Supabase belum dikonfigurasi pada <code>supabase-client.js</code>. Mode lokal/offline aktif.</p>` : ""}
        ${verified.authenticated ? `
          <div style="padding:10px;border-radius:10px;background:var(--bg-input);margin-bottom:10px;font-size:0.82rem;">
            <div><strong>Email:</strong> ${verified.email}</div>
            <div><strong>Peran:</strong> ${verified.role.toUpperCase()}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="auth-signout-btn" class="btn btn-ghost btn-sm">Keluar</button>
            ${verified.isAdmin && typeof onNavigate === "function" ? `<button type="button" id="open-admin-btn" class="btn btn-gold btn-sm">Buka Admin Panel</button>` : ""}
          </div>
        ` : `
          <form id="auth-form" style="display:flex;flex-direction:column;gap:8px;">
            <input type="email" id="auth-email" required placeholder="Alamat Email" style="padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" />
            <input type="password" id="auth-password" placeholder="Kata Sandi (min. 6 karakter)" style="padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" />
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="submit" class="btn btn-primary btn-sm">Masuk</button>
              <button type="button" id="auth-signup-btn" class="btn btn-gold btn-sm">Daftar Akun</button>
              <button type="button" id="auth-reset-btn" class="btn btn-ghost btn-sm">Lupa Kata Sandi</button>
            </div>
          </form>
        `}
      </div>

      <div class="card">
        <h2 class="section-title" style="margin-bottom:8px;">🎨 Preferensi Tampilan & Font</h2>
        <div style="margin-bottom:10px;">
          <label style="display:block;font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Tema</label>
          <select id="pref-theme-select" style="width:100%;padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">
            <option value="dark" ${currentTheme === "dark" ? "selected" : ""}>Mode Gelap</option>
            <option value="light" ${currentTheme === "light" ? "selected" : ""}>Mode Terang</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Ukuran Font</label>
          <select id="pref-font-select" style="width:100%;padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">
            <option value="small" ${currentFont === "small" ? "selected" : ""}>Kecil</option>
            <option value="normal" ${currentFont === "normal" ? "selected" : ""}>Normal</option>
            <option value="large" ${currentFont === "large" ? "selected" : ""}>Besar</option>
          </select>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h2 class="section-title" style="margin-bottom:8px;">💾 Backup & Restore JSON</h2>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" id="backup-export-btn" class="btn btn-gold btn-sm">Ekspor Backup JSON</button>
          <label class="btn btn-ghost btn-sm" style="cursor:pointer;">Impor JSON<input type="file" id="backup-import-input" accept="application/json" style="display:none;" /></label>
        </div>
      </div>
      <div class="card">
        <h2 class="section-title" style="margin-bottom:8px;">📊 Statistik Aplikasi</h2>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;font-size:0.83rem;">
          <div>Hero: <strong>${heroes.length}</strong></div>
          <div>Item: <strong>${items.length}</strong></div>
          <div>Build: <strong>${builds.length}</strong></div>
          <div>Favorit / Log: <strong>${favs.length} / ${history.length}</strong></div>
        </div>
      </div>
    </div>
  `;

  const rerender = () => renderAccountPage(container, { sessionUser, onAuthChange, onNavigate });
  container.querySelector("#pref-theme-select")?.addEventListener("change", async (e) => { await setSetting(PREF_KEYS.theme, e.target.value); await applySavedPreferences(); showToast("Tema diperbarui", "gold"); });
  container.querySelector("#pref-font-select")?.addEventListener("change", async (e) => { await setSetting(PREF_KEYS.fontScale, e.target.value); await applySavedPreferences(); showToast("Ukuran font diperbarui", "gold"); });
  container.querySelector("#open-admin-btn")?.addEventListener("click", () => { if (verified.isAdmin && typeof onNavigate === "function") onNavigate("admin"); });
  container.querySelector("#auth-signout-btn")?.addEventListener("click", async () => { await signOutUser(); if (typeof onAuthChange === "function") await onAuthChange(null); rerender(); });
  container.querySelector("#auth-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) return showToast("Konfigurasi Supabase belum diisi");
    const email = container.querySelector("#auth-email")?.value?.trim();
    const password = container.querySelector("#auth-password")?.value || "";
    const { data, error } = await signInWithEmail(email, password);
    if (error) return showToast(`Gagal masuk: ${error.message}`);
    await addActivityHistory("auth_signin", { email });
    if (typeof onAuthChange === "function") await onAuthChange(data?.user || null);
    rerender();
  });
  container.querySelector("#auth-signup-btn")?.addEventListener("click", async () => {
    if (!isSupabaseConfigured()) return showToast("Konfigurasi Supabase belum diisi");
    const email = container.querySelector("#auth-email")?.value?.trim();
    const password = container.querySelector("#auth-password")?.value || "";
    const { error } = await signUpWithEmail(email, password);
    if (error) return showToast(`Gagal daftar: ${error.message}`);
    showToast("Pendaftaran berhasil", "gold");
  });
  container.querySelector("#auth-reset-btn")?.addEventListener("click", async () => {
    if (!isSupabaseConfigured()) return showToast("Konfigurasi Supabase belum diisi");
    const email = container.querySelector("#auth-email")?.value?.trim();
    if (!email) return showToast("Masukkan email terlebih dahulu");
    const client = await getSupabaseClient();
    const { error } = await client.auth.resetPasswordForEmail(email);
    if (error) return showToast(`Gagal reset: ${error.message}`);
    showToast("Tautan reset dikirim", "gold");
  });
  container.querySelector("#backup-export-btn")?.addEventListener("click", async () => {
    const blob = new Blob([JSON.stringify({ appName: "KIRANA MOBILE LEGEND", exportedAt: nowIso(), heroes, items, builds, favorites: favs }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kirana-mlbb-backup-${nowIso().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup JSON diekspor", "gold");
  });
  container.querySelector("#backup-import-input")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      for (const h of parsed.heroes || []) await upsertRecord(STORES.heroes, h, { enqueueSync: false });
      for (const it of parsed.items || []) await upsertRecord(STORES.items, it, { enqueueSync: false });
      for (const b of parsed.builds || []) await upsertRecord(STORES.builds, b, { enqueueSync: false });
      showToast("Data backup dipulihkan", "gold");
      rerender();
    } catch { showToast("Berkas JSON tidak valid"); }
  });
}

export async function renderGlobalSearchPage(container, initialQuery = "", gameInfoDictionary = []) {
  let query = initialQuery || "";
  const runSearch = async (qStr) => {
    const q = qStr.trim().toLowerCase();
    const [heroes, items, builds] = await Promise.all([getAllRecords(STORES.heroes), getAllRecords(STORES.items), getAllRecords(STORES.builds)]);
    const mh = q ? heroes.filter((h) => `${h.name} ${h.role} ${h.lane}`.toLowerCase().includes(q)) : [];
    const mi = q ? items.filter((i) => `${i.name} ${i.category}`.toLowerCase().includes(q)) : [];
    const mb = q ? builds.filter((b) => `${b.title} ${b.heroName || ""}`.toLowerCase().includes(q)) : [];
    const md = q ? gameInfoDictionary.filter((d) => `${d.term} ${d.meaning}`.toLowerCase().includes(q)) : [];

    container.innerHTML = `
      <div class="page-header"><div><h1 class="page-title">🔎 Pencarian Global Lintas Modul</h1></div></div>
      <div class="card section-block"><input type="search" id="global-search-box" value="${qStr}" placeholder="Ketik kata kunci global..." style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" /></div>
      ${!q ? renderEmptyState({ icon: "🔎", title: "Masukkan kata kunci pencarian" }).outerHTML : `
        <div class="grid-2">
          <div class="card"><h3 style="margin:0 0 8px;">🛡️ Hero (${mh.length})</h3>${mh.map((h) => `<div style="font-size:0.84rem;margin-bottom:4px;"><strong>${h.name}</strong> — ${h.role}</div>`).join("") || "-"}</div>
          <div class="card"><h3 style="margin:0 0 8px;">🎒 Item (${mi.length})</h3>${mi.map((i) => `<div style="font-size:0.84rem;margin-bottom:4px;"><strong>${i.name}</strong> (${i.category})</div>`).join("") || "-"}</div>
          <div class="card"><h3 style="margin:0 0 8px;">⚔️ Build (${mb.length})</h3>${mb.map((b) => `<div style="font-size:0.84rem;margin-bottom:4px;"><strong>${b.title}</strong> — ${b.heroName || "-"}</div>`).join("") || "-"}</div>
          <div class="card"><h3 style="margin:0 0 8px;">📖 Kamus (${md.length})</h3>${md.map((d) => `<div style="font-size:0.84rem;margin-bottom:4px;"><strong>${d.term}</strong>: ${d.meaning}</div>`).join("") || "-"}</div>
        </div>
      `}
    `;
    const box = container.querySelector("#global-search-box");
    box?.focus();
    box?.addEventListener("input", (e) => { query = e.target.value || ""; runSearch(query); });
  };
  await runSearch(query);
}