export function showToast(message, variant = "default") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast ${variant === "gold" ? "toast-gold" : ""}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 220);
  }, 2800);
}

export function openModal({ title = "Informasi", bodyHtml = "" }) {
  const existing = document.getElementById("kml-modal-backdrop");
  if (existing) existing.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "kml-modal-backdrop";
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1rem;font-weight:800;">${title}</h3>
        <button type="button" id="kml-modal-close" class="icon-btn" style="width:30px;height:30px;">✕</button>
      </div>
      <div>${bodyHtml}</div>
    </div>
  `;
  document.body.appendChild(backdrop);
  backdrop.querySelector("#kml-modal-close")?.addEventListener("click", () => backdrop.remove());
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
}

export function renderEmptyState({ icon = "✨", title = "Data kosong", description = "", actionLabel = "", onAction = null }) {
  const box = document.createElement("div");
  box.className = "empty-state";
  box.innerHTML = `
    <div class="empty-state-icon">${icon}</div>
    <h3 style="margin:0 0 6px;font-size:1rem;font-weight:800;">${title}</h3>
    <p style="margin:0 auto 12px;max-width:420px;font-size:0.84rem;color:var(--text-muted);">${description}</p>
  `;
  if (actionLabel && typeof onAction === "function") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-gold btn-sm";
    btn.textContent = actionLabel;
    btn.addEventListener("click", onAction);
    box.appendChild(btn);
  }
  return box;
}