import {
  STORES,
  getAllRecords,
  seedGameInfoIfEmpty,
  seedGearMapIfEmpty,
  seedHeroesIfEmpty,
  seedQuizIfEmpty,
  seedStrategyIfEmpty
} from "./modules/database.js";
import { applySavedPreferences, renderAccountPage, renderGlobalSearchPage } from "./modules/account-tools.js";
import { renderAdminPanelPage } from "./modules/admin-panel.js";
import { renderGearMapPage } from "./modules/gear-map.js";
import { renderStrategyPage } from "./modules/strategy.js";
import { renderGameInfoPage } from "./modules/game-info.js";
import { renderPersonalQuizPage } from "./modules/personal-quiz.js";

const state = {
  route: "dashboard",
  sessionUser: null,
  foundation: null,
  gearMap: null,
  strategy: null,
  gameInfo: null,
  quizQuestions: []
};

async function loadInitialData() {
  const [fRes, hRes, gRes, sRes, giRes, qRes] = await Promise.all([
    fetch("./assets/data/initial-foundation.json"),
    fetch("./assets/data/heroes-initial.json"),
    fetch("./assets/data/gear-map-initial.json"),
    fetch("./assets/data/strategy-initial.json"),
    fetch("./assets/data/game-info-initial.json"),
    fetch("./assets/data/quiz-initial.json")
  ]);

  if (fRes.ok) state.foundation = await fRes.json();
  if (hRes.ok) await seedHeroesIfEmpty(await hRes.json());
  if (gRes.ok) {
    state.gearMap = await gRes.json();
    await seedGearMapIfEmpty(state.gearMap);
  }
  if (sRes.ok) {
    state.strategy = await sRes.json();
    await seedStrategyIfEmpty(state.strategy);
  }
  if (giRes.ok) {
    state.gameInfo = await giRes.json();
    await seedGameInfoIfEmpty(state.gameInfo);
  }
  if (qRes.ok) {
    const qJson = await qRes.json();
    state.quizQuestions = qJson.questions || [];
    await seedQuizIfEmpty(qJson);
  }
}

async function renderDashboard(container) {
  const [heroes, items, builds] = await Promise.all([
    getAllRecords(STORES.heroes),
    getAllRecords(STORES.items),
    getAllRecords(STORES.builds)
  ]);
  const appName = state.foundation?.appName || "KIRANA MOBILE LEGEND";
  const version = state.foundation?.version || "1.0.0";
  const creator = state.foundation?.creator || "KIRANA CANTIK";

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${appName} (v${version})</h1>
        <p class="page-subtitle">Dibuat oleh <strong>${creator}</strong> • Offline-First PWA + IndexedDB</p>
      </div>
      <span class="badge badge-gold">Tahap 1–8 Lengkap</span>
    </div>

    <div class="grid-2 section-block">
      <div class="card">
        <h2 class="section-title" style="margin-bottom:6px;">📌 Ringkasan Katalog</h2>
        <p style="margin:0;font-size:0.84rem;color:var(--text-secondary);">
          Hero: <strong>${heroes.length}</strong> • Item: <strong>${items.length}</strong> • Build: <strong>${builds.length}</strong> • Kamus: <strong>${(state.gameInfo?.dictionary || []).length}</strong> istilah • Kuis: <strong>${state.quizQuestions.length}</strong> soal.
        </p>
      </div>
      <div class="card">
        <h2 class="section-title" style="margin-bottom:6px;">🚀 Akses Cepat</h2>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
          <button type="button" class="btn btn-gold btn-sm quick-nav" data-to="builds">Kalkulator Build</button>
          <button type="button" class="btn btn-primary btn-sm quick-nav" data-to="tier-list">Tier List & Strategi</button>
          <button type="button" class="btn btn-ghost btn-sm quick-nav" data-to="personal">Main Kuis</button>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll(".quick-nav").forEach((b) => b.addEventListener("click", () => navigateTo(b.getAttribute("data-to"))));
}

const routes = {
  dashboard: (c) => renderDashboard(c),
  builds: (c) => renderGearMapPage(c, state.gearMap || {}),
  "tier-list": (c) => renderStrategyPage(c, state.strategy || {}),
  "game-info": (c) => renderGameInfoPage(c, state.gameInfo || {}),
  personal: (c) => renderPersonalQuizPage(c, { questions: state.quizQuestions, onNavigate: navigateTo }),
  search: (c) => renderGlobalSearchPage(c, "", state.gameInfo?.dictionary || []),
  account: (c) => renderAccountPage(c, { sessionUser: state.sessionUser, onAuthChange: (u) => { state.sessionUser = u; }, onNavigate: navigateTo }),
  admin: (c) => renderAdminPanelPage(c, { sessionUser: state.sessionUser, onNavigate: navigateTo })
};

async function navigateTo(routeName) {
  state.route = routes[routeName] ? routeName : "dashboard";
  document.querySelectorAll(".nav-item").forEach((el) => {
    el.classList.toggle("active", el.getAttribute("data-route") === state.route);
  });
  document.getElementById("sidebar")?.classList.remove("open");
  const mainEl = document.getElementById("app-content");
  if (mainEl) await routes[state.route](mainEl);
}

window.addEventListener("DOMContentLoaded", async () => {
  await applySavedPreferences();
  await loadInitialData();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.getAttribute("data-route")));
  });

  document.getElementById("mobile-menu-btn")?.addEventListener("click", () => {
    document.getElementById("sidebar")?.classList.toggle("open");
  });

  await navigateTo("dashboard");
});