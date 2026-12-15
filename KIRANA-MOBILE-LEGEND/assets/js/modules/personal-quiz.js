import {
  STORES,
  addActivityHistory,
  getActivityHistory,
  getAllRecords,
  getFavorites,
  toggleFavorite
} from "./database.js";
import { renderEmptyState, showToast } from "./ui.js";
import { formatDisplayDate } from "./utilities.js";

const personalState = {
  activeTab: "favorites",
  favFilter: "all",
  quizCategory: "Semua",
  quizDifficulty: "Semua",
  quizActive: false,
  quizQuestions: [],
  quizIndex: 0,
  quizScore: 0,
  quizAnswers: [],
  quizTimeLeft: 20,
  quizFinished: false
};

let quizTimerId = null;
function clearQuizTimer() {
  if (quizTimerId) { clearInterval(quizTimerId); quizTimerId = null; }
}

function getQuizBestScore(historyRows) {
  const quizLogs = historyRows.filter((h) => h.activity_type === "quiz_completed");
  if (quizLogs.length === 0) return { bestScore: 0, totalRuns: 0 };
  return { bestScore: Math.max(...quizLogs.map((q) => Number(q.detail?.score || 0))), totalRuns: quizLogs.length };
}

function renderFavoritesTab(favorites) {
  const filterTabs = [
    { id: "all", label: `Semua (${favorites.length})` },
    { id: "hero", label: `Hero (${favorites.filter((f) => f.target_type === "hero").length})` },
    { id: "build", label: `Build (${favorites.filter((f) => f.target_type === "build").length})` },
    { id: "item", label: `Item (${favorites.filter((f) => f.target_type === "item").length})` }
  ];
  const list = personalState.favFilter === "all" ? favorites : favorites.filter((f) => f.target_type === personalState.favFilter);
  const filterBar = `<div class="card section-block" style="padding:10px;"><div style="display:flex;flex-wrap:wrap;gap:6px;">${filterTabs.map((ft) => `<button type="button" class="btn btn-sm ${personalState.favFilter === ft.id ? "btn-gold" : "btn-ghost"} fav-filter-btn" data-fav-filter="${ft.id}">${ft.label}</button>`).join("")}</div></div>`;
  if (list.length === 0) return filterBar + renderEmptyState({ icon: "★", title: "Belum ada favorit", description: "Tambahkan favorit dari halaman Build atau Item." }).outerHTML;

  return filterBar + `<div class="grid-2">${list.map((fav) => `
    <article class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
      <div>
        <span class="badge badge-purple">${String(fav.target_type || "item").toUpperCase()}</span>
        <h3 style="margin:6px 0 2px;font-size:1rem;font-weight:800;">${fav.target_title || fav.target_id}</h3>
        <div style="font-size:0.75rem;color:var(--text-muted);">Diperbarui: ${formatDisplayDate(fav.updated_at)}</div>
      </div>
      <button type="button" class="btn btn-ghost btn-sm fav-delete-btn" data-type="${fav.target_type}" data-target-id="${fav.target_id}" data-title="${fav.target_title || fav.target_id}">Hapus</button>
    </article>
  `).join("")}</div>`;
}

function renderQuizTab(allQuestions, historyRows) {
  const categories = ["Semua", "Tebak Hero", "Tebak Skill", "Tebak Item", "Tebak Role", "Pengetahuan Umum MLBB"];
  const difficulties = ["Semua", "Mudah", "Sedang", "Sulit"];
  const { bestScore, totalRuns } = getQuizBestScore(historyRows);

  if (personalState.quizActive && !personalState.quizFinished) {
    const qObj = personalState.quizQuestions[personalState.quizIndex];
    if (qObj) {
      return `
        <div class="card section-block" style="border-color:var(--border-purple);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <span class="badge badge-gold">Soal ${personalState.quizIndex + 1} / ${personalState.quizQuestions.length}</span>
            <span class="badge badge-purple">${qObj.category} • ${qObj.difficulty}</span>
            <span id="quiz-live-badge" class="badge badge-gold">⏱️ ${personalState.quizTimeLeft}s • Skor: ${personalState.quizScore}</span>
          </div>
          <h3 style="margin:0 0 14px;font-size:1.05rem;font-weight:800;">${qObj.question}</h3>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            ${(qObj.options || []).map((opt, idx) => `<button type="button" class="btn btn-ghost quiz-answer-btn" data-opt-idx="${idx}" style="justify-content:flex-start;text-align:left;padding:11px 14px;"><strong>${String.fromCharCode(65 + idx)}.</strong> ${opt}</button>`).join("")}
          </div>
          <button type="button" id="quiz-abort-btn" class="btn btn-ghost btn-sm">Batalkan Kuis</button>
        </div>
      `;
    }
  }

  if (personalState.quizFinished) {
    return `
      <div class="card section-block" style="border-color:var(--border-gold);">
        <span class="badge badge-gold" style="margin-bottom:6px;">HASIL KUIS SELESAI</span>
        <h3 style="margin:0 0 6px;font-size:1.25rem;font-weight:900;">Skor Kamu: ${personalState.quizScore} / ${personalState.quizQuestions.length * 10}</h3>
        <p style="margin:0 0 14px;font-size:0.84rem;color:var(--text-muted);">Rekor Tertinggi: <strong>${Math.max(bestScore, personalState.quizScore)}</strong> poin</p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
          ${personalState.quizAnswers.map((ans, i) => `
            <div style="padding:10px 12px;border-radius:10px;background:var(--bg-input);border:1px solid ${ans.isCorrect ? "rgba(16,185,129,0.45)" : "rgba(239,68,68,0.45)"};">
              <div style="font-size:0.82rem;font-weight:700;">#${i + 1} ${ans.isCorrect ? "✓ Benar" : "✕ Kurang Tepat"} — ${ans.question}</div>
              <div style="font-size:0.78rem;color:var(--gold-bright);margin-top:4px;">Jawaban benar: ${ans.correctOption}</div>
              <div style="font-size:0.77rem;color:var(--text-secondary);margin-top:2px;">${ans.explanation}</div>
            </div>
          `).join("")}
        </div>
        <button type="button" id="quiz-restart-btn" class="btn btn-gold btn-sm">Main Kuis Lagi</button>
      </div>
    `;
  }

  return `
    <div class="card section-block">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <h3 style="margin:0;font-size:1.05rem;font-weight:800;">🎮 Kuis Edukasi Mobile Legends</h3>
        <span class="badge badge-gold">Bank Soal: ${allQuestions.length} Soal</span>
      </div>
      <p style="margin:0 0 12px;font-size:0.83rem;color:var(--text-muted);">Rekor Tertinggi: <strong>${bestScore}</strong> poin • Total Main: <strong>${totalRuns}</strong> kali</p>
      <div class="grid-2" style="margin-bottom:12px;">
        <select id="quiz-cat-select" style="padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${categories.map((c) => `<option value="${c}" ${personalState.quizCategory === c ? "selected" : ""}>${c}</option>`).join("")}</select>
        <select id="quiz-diff-select" style="padding:9px 10px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);color:var(--text-primary);">${difficulties.map((d) => `<option value="${d}" ${personalState.quizDifficulty === d ? "selected" : ""}>${d}</option>`).join("")}</select>
      </div>
      <button type="button" id="quiz-start-btn" class="btn btn-primary btn-sm">Mulai Kuis (10 Soal)</button>
    </div>
  `;
}

function renderHistoryTab(historyRows, builds) {
  return `
    <div class="card">
      <h3 style="margin:0 0 8px;font-size:0.98rem;font-weight:800;">📌 Log Aktivitas & Build (${builds.length} Build)</h3>
      ${historyRows.length === 0
        ? '<p style="margin:0;font-size:0.82rem;color:var(--text-muted);">Belum ada aktivitas tercatat.</p>'
        : `<div style="display:flex;flex-direction:column;gap:6px;">${historyRows.slice(0, 15).map((act) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:var(--bg-input);font-size:0.8rem;">
              <span><strong>${act.activity_type}</strong> — ${JSON.stringify(act.detail || {})}</span>
              <span style="color:var(--text-muted);">${formatDisplayDate(act.created_at)}</span>
            </div>`).join("")}</div>`}
    </div>
  `;
}

export async function renderPersonalQuizPage(container, { questions = [], onNavigate } = {}) {
  const [favorites, historyRows, builds] = await Promise.all([getFavorites(), getActivityHistory(50), getAllRecords(STORES.builds)]);
  let contentHtml = "";
  if (personalState.activeTab === "favorites") contentHtml = renderFavoritesTab(favorites);
  else if (personalState.activeTab === "quiz") contentHtml = renderQuizTab(questions, historyRows);
  else if (personalState.activeTab === "history") contentHtml = renderHistoryTab(historyRows, builds);

  const tabs = [
    { id: "favorites", label: `★ Favorit (${favorites.length})` },
    { id: "quiz", label: `🎮 Kuis (${questions.length} Soal)` },
    { id: "history", label: `🕒 Riwayat (${historyRows.length})` }
  ];

  container.innerHTML = `
    <div class="page-header">
      <div><h1 class="page-title">✨ Fitur Personal & Game Edukasi</h1><p class="page-subtitle">Kelola favorit, mainkan kuis MLBB, dan pantau riwayat aktivitas</p></div>
      <span class="badge badge-gold">Tahap 7 Aktif</span>
    </div>
    <div class="card section-block" style="padding:10px;">
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
        ${tabs.map((t) => `<button type="button" class="btn btn-sm ${personalState.activeTab === t.id ? "btn-primary" : "btn-ghost"} ptab-btn" data-ptab="${t.id}">${t.label}</button>`).join("")}
        ${typeof onNavigate === "function" ? `<button type="button" class="btn btn-gold btn-sm" id="p-go-calc" style="margin-left:auto;">🧮 Kalkulator Build</button>` : ""}
      </div>
    </div>
    <div>${contentHtml}</div>
  `;

  const rerender = () => renderPersonalQuizPage(container, { questions, onNavigate });
  container.querySelectorAll(".ptab-btn").forEach((btn) => btn.addEventListener("click", () => { clearQuizTimer(); personalState.activeTab = btn.getAttribute("data-ptab") || "favorites"; rerender(); }));
  container.querySelector("#p-go-calc")?.addEventListener("click", () => onNavigate("builds"));
  container.querySelectorAll(".fav-filter-btn").forEach((btn) => btn.addEventListener("click", () => { personalState.favFilter = btn.getAttribute("data-fav-filter") || "all"; rerender(); }));
  container.querySelectorAll(".fav-delete-btn").forEach((btn) => btn.addEventListener("click", async () => {
    await toggleFavorite({ targetType: btn.getAttribute("data-type"), targetId: btn.getAttribute("data-target-id"), targetTitle: btn.getAttribute("data-title") || "Item" });
    showToast("Dihapus dari Favorit");
    rerender();
  }));
  container.querySelector("#quiz-cat-select")?.addEventListener("change", (e) => { personalState.quizCategory = e.target.value; });
  container.querySelector("#quiz-diff-select")?.addEventListener("change", (e) => { personalState.quizDifficulty = e.target.value; });

  const finishQuizSession = async () => {
    clearQuizTimer();
    personalState.quizFinished = true;
    personalState.quizActive = false;
    await addActivityHistory("quiz_completed", { category: personalState.quizCategory, difficulty: personalState.quizDifficulty, score: personalState.quizScore });
    rerender();
  };

  const startTimerForQuestion = () => {
    clearQuizTimer();
    personalState.quizTimeLeft = 20;
    quizTimerId = setInterval(async () => {
      personalState.quizTimeLeft -= 1;
      if (personalState.quizTimeLeft <= 0) {
        const currentQ = personalState.quizQuestions[personalState.quizIndex];
        if (currentQ) personalState.quizAnswers.push({ question: currentQ.question, isCorrect: false, correctOption: currentQ.options?.[currentQ.correctIndex] || "-", explanation: currentQ.explanation || "" });
        if (personalState.quizIndex + 1 < personalState.quizQuestions.length) { personalState.quizIndex += 1; rerender(); startTimerForQuestion(); }
        else await finishQuizSession();
      } else {
        const b = container.querySelector("#quiz-live-badge");
        if (b) b.textContent = `⏱️ ${personalState.quizTimeLeft}s • Skor: ${personalState.quizScore}`;
      }
    }, 1000);
  };

  container.querySelector("#quiz-start-btn")?.addEventListener("click", () => {
    const pool = questions.filter((q) => (personalState.quizCategory === "Semua" || q.category === personalState.quizCategory) && (personalState.quizDifficulty === "Semua" || q.difficulty === personalState.quizDifficulty));
    const src = pool.length > 0 ? pool : questions;
    if (src.length === 0) return showToast("Bank soal kosong");
    personalState.quizQuestions = [...src].sort(() => Math.random() - 0.5).slice(0, 10);
    personalState.quizIndex = 0;
    personalState.quizScore = 0;
    personalState.quizAnswers = [];
    personalState.quizActive = true;
    personalState.quizFinished = false;
    rerender();
    startTimerForQuestion();
  });

  container.querySelectorAll(".quiz-answer-btn").forEach((btn) => btn.addEventListener("click", async () => {
    clearQuizTimer();
    const chosenIdx = Number(btn.getAttribute("data-opt-idx"));
    const qObj = personalState.quizQuestions[personalState.quizIndex];
    if (!qObj) return;
    const isCorrect = chosenIdx === Number(qObj.correctIndex);
    if (isCorrect) personalState.quizScore += 10;
    personalState.quizAnswers.push({ question: qObj.question, isCorrect, correctOption: qObj.options?.[qObj.correctIndex] || "-", explanation: qObj.explanation || "" });
    if (personalState.quizIndex + 1 < personalState.quizQuestions.length) { personalState.quizIndex += 1; rerender(); startTimerForQuestion(); }
    else await finishQuizSession();
  }));

  container.querySelector("#quiz-abort-btn")?.addEventListener("click", () => { clearQuizTimer(); personalState.quizActive = false; rerender(); });
  container.querySelector("#quiz-restart-btn")?.addEventListener("click", () => { clearQuizTimer(); personalState.quizFinished = false; rerender(); });
}