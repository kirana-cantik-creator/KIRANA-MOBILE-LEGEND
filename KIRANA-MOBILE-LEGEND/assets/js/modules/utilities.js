export function nowIso() {
  return new Date().toISOString();
}

export function generateId(prefix = "kml") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function sanitizeText(value, maxLen = 200) {
  return String(value ?? "").replace(/[<>]/g, "").trim().slice(0, maxLen);
}

export function formatDisplayDate(isoStr) {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}