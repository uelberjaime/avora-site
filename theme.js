"use strict";

(() => {
  const STORAGE_KEY = "avora.theme";
  const CONTROL_KEY = "avora.control.theme";
  const root = document.documentElement;

  const SUN_SVG =
    '<svg class="av-theme-ico av-theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"/>' +
    '<path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>' +
    "</svg>";

  const MOON_SVG =
    '<svg class="av-theme-ico av-theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>' +
    "</svg>";

  function readSavedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  }

  function updateMetaColor(theme) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    if (!meta.dataset.lightColor) {
      meta.dataset.lightColor = meta.getAttribute("content") || "#ffffff";
    }
    meta.setAttribute("content", theme === "dark" ? "#181c18" : meta.dataset.lightColor);
  }

  function syncLogos(theme) {
    const imgs = document.querySelectorAll('img[src*="logo.png"], img[src*="logo-dark.png"]');
    for (const img of imgs) {
      // A marca dentro do diagrama da capa de login repousa sobre pílula clara (#f9f9f3)
      if (img.closest(".network-hub")) continue;
      const src = img.getAttribute("src") || "";
      if (theme === "dark" && src.endsWith("logo.png")) {
        img.setAttribute("src", src.slice(0, -8) + "logo-dark.png");
      } else if (theme !== "dark" && src.endsWith("logo-dark.png")) {
        img.setAttribute("src", src.slice(0, -13) + "logo.png");
      }
    }
  }

  function syncButtons(theme) {
    const dark = theme === "dark";
    const buttons = document.querySelectorAll(".av-theme-switch");
    for (const btn of buttons) {
      btn.setAttribute("aria-checked", String(dark));
      btn.title = dark ? "Alternar para modo claro" : "Alternar para modo escuro";
    }
  }

  function syncControlPillar(theme) {
    const dark = theme === "dark";
    document.querySelectorAll(".ctrl-shell, .ctrl-toast-stack").forEach(node => {
      node.classList.toggle("ctrl-light", !dark);
    });
  }

  function applyTheme(theme, options = {}) {
    const normalized = theme === "dark" ? "dark" : "light";
    if (normalized === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    updateMetaColor(normalized);
    if (options.persist) {
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
        localStorage.setItem(CONTROL_KEY, normalized);
      } catch {
        /* ignore storage restrictions */
      }
    }
    if (document.readyState !== "loading") {
      syncButtons(normalized);
      syncLogos(normalized);
      syncControlPillar(normalized);
    }
    if (options.dispatch) {
      window.dispatchEvent(new CustomEvent("avora-theme-change", { detail: { theme: normalized } }));
    }
    return normalized;
  }

  function createSwitch() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "av-theme-switch";
    btn.setAttribute("role", "switch");
    btn.setAttribute("aria-label", "Modo escuro");
    const dark = root.getAttribute("data-theme") === "dark";
    btn.setAttribute("aria-checked", String(dark));
    btn.title = dark ? "Alternar para modo claro" : "Alternar para modo escuro";
    btn.innerHTML = `<span class="av-theme-thumb" aria-hidden="true"></span>${SUN_SVG}${MOON_SVG}`;
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next, { persist: true, dispatch: true });
    });
    return btn;
  }

  function mountSwitch() {
    if (document.querySelector(".av-theme-switch")) return;
    // 1. AVORA Cloud, Cadastro e CEO (<header class="app-header"><div class="wrap topbar">)
    const topbar = document.querySelector("header.app-header .topbar");
    if (topbar) {
      const slot = document.createElement("div");
      slot.className = "av-theme-slot";
      slot.append(createSwitch());
      topbar.append(slot);
      return;
    }
    // 2. Site institucional (prototipo/index.html)
    const landingNav = document.querySelector("header .header-inner nav");
    if (landingNav) {
      landingNav.append(createSwitch());
    }
  }

  // Bootstrap síncrono antes da pintura para eliminar FOUC (flash branco)
  const initialTheme = readSavedTheme();
  applyTheme(initialTheme);

  // Sincronização em tempo real entre todas as abas/janelas abertas
  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY) {
      const next = event.newValue === "dark" ? "dark" : "light";
      applyTheme(next, { dispatch: true });
    }
  });

  function onReady() {
    mountSwitch();
    const currentTheme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    syncButtons(currentTheme);
    syncLogos(currentTheme);
    syncControlPillar(currentTheme);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }

  // Garante sincronia ao trocar de rota hash (#modulos, #chamados, #web, etc.)
  window.addEventListener("hashchange", () => {
    const currentTheme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    syncLogos(currentTheme);
    syncButtons(currentTheme);
  });

  window.AVTheme = {
    get: () => (root.getAttribute("data-theme") === "dark" ? "dark" : "light"),
    set: theme => applyTheme(theme, { persist: true, dispatch: true }),
    toggle: () => applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", { persist: true, dispatch: true }),
  };
})();
