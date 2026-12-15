import { STORES, addActivityHistory, upsertRecord } from "./database.js";
import { fetchVerifiedUserProfile } from "./account-tools.js";
import { renderEmptyState, showToast } from "./ui.js";
import { nowIso, sanitizeText } from "./utilities.js";

export async function renderAdminPanelPage(container, { sessionUser, onNavigate } = {}) {
  const verified = await fetchVerifiedUserProfile(sessionUser);
  if (!verified.authenticated || !verified.isAdmin) {
    container.innerHTML = "";
    container.appendChild(renderEmptyState({
      icon: "🔒",
      title: "Akses Admin Ditolak",
      description: "Halaman Admin Panel hanya dapat diakses oleh akun terverifikasi sebagai Admin pada basis data/server.",
      actionLabel: "Ke Halaman Akun",
      onAction: () => { if (typeof onNavigate === "function") onNavigate("account"); }
    }));
    return;
  }

  container.innerHTML = `
    <div class="page-header">
      <div><h1 class="page-title">🛠️ Admin Panel</h1><p class="page-subtitle">Tambah atau perbarui data Hero & Item</p></div>
      <span class="badge badge-gold">ADMIN: ${verified.email}</span>
    </div>
    <form id="admin-hero-form" class="card section-block">
      <h2 class="section-title" style="margin-bottom:8px;">➕ Tambah Hero</h2>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <input type="text" id="adm-hero-name" required placeholder="Nama Hero" style="padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" />
        <input type="text" id="adm-hero-role" required placeholder="Role" style="padding:9px 12px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);" />
        <button type="submit" class="btn btn-gold btn-sm">Simpan Hero</button>
      </div>
    </form>
  `;

  container.querySelector("#admin-hero-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = sanitizeText(container.querySelector("#adm-hero-name")?.value, 80);
    const role = sanitizeText(container.querySelector("#adm-hero-role")?.value, 50);
    if (!name || !role) return;
    const rec = { id: `hero-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, role, lane: "Fleksibel", specialty: "Umum", patchUpdated: nowIso().slice(0, 10) };
    await upsertRecord(STORES.heroes, rec, { enqueueSync: true });
    await addActivityHistory("admin_upsert_hero", { heroId: rec.id, name: rec.name });
    showToast(`Hero "${rec.name}" disimpan`, "gold");
    e.target.reset();
  });
}