/* =========================================================================
   WISY SAFETY — Lecture en ligne des fiches d'information (sans dépendance)
   -------------------------------------------------------------------------
     <button data-fiche-open="vca-base">   ouvre la fiche dans une fenêtre de lecture
     <a href="…#fiche" data-fiche-open="…"> même chose (catalogue) ; sans JavaScript, le lien mène à la page de la formation

   • Le contenu (js/fiches/<fiche>.js, généré par scripts/build-fiches.js) n'est chargé qu'à la première ouverture.
   • Langue : celle du site si la fiche existe dans cette langue, sinon le français, avec une phrase qui le dit.
   • Adresse : #lire-<fiche> ouvre directement la fiche ; le bouton « précédent » la ferme.
   • Consultation seulement (demande de Wisy Safety du 25/12/2026) : aucun fichier à télécharger, clic droit, copie, glisser,
     Ctrl/Cmd + S, P, C, A neutralisés tant que la fiche est ouverte, impression remplacée par une phrase (css/fiches.css).
     Cela décourage la copie ; aucun site ne peut empêcher une capture d'écran.
   Événement d'audience : `fiche_open` (rien n'est relayé sans consentement, voir js/cookie-consent.js).
   ========================================================================= */
(() => {
  "use strict";

  const script = document.currentScript;
  const triggers = document.querySelectorAll("[data-fiche-open]");
  if (!triggers.length || typeof HTMLDialogElement !== "function") return;

  const BASE = new URL("fiches/", script.src).href;
  const PREFIX = "#lire-";
  const root = document.documentElement;
  const known = new Set(Array.from(triggers, (el) => el.dataset.ficheOpen));
  const lang = () => (window.WisyI18N && window.WisyI18N.current()) || "fr";
  const t = (key) => (window.WisyI18N && window.WisyI18N.get(lang(), "fiche." + key)) || "";

  let dialog, bar, zone, closeLabel, current = null, opener = null, pushed = false, alertTimer = 0;

  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "fi-dialog";
    dialog.innerHTML = '<div class="fi-barre"><p class="fi-barre__t" role="status"></p><button class="fi-fermer" type="button"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="fi-zone" tabindex="0"></div>';
    bar = dialog.querySelector(".fi-barre__t");
    zone = dialog.querySelector(".fi-zone");
    closeLabel = dialog.querySelector(".fi-fermer span");
    document.body.appendChild(dialog);

    dialog.querySelector(".fi-fermer").addEventListener("click", () => close());
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
    dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    ["contextmenu", "copy", "cut", "dragstart"].forEach((type) => dialog.addEventListener(type, (e) => { e.preventDefault(); if (type !== "dragstart") warn(); }));
    window.addEventListener("keydown", (e) => {
      if (!dialog.open || !(e.ctrlKey || e.metaKey) || !/^[spca]$/i.test(e.key)) return;
      e.preventDefault();
      warn();
    }, true);
  }

  const barText = (fiche) => (fiche && !fiche.textes[lang()] ? t("only_fr") : t("note"));

  /* Geste bloqué : on dit pourquoi, au lieu de ne rien faire. */
  function warn() {
    clearTimeout(alertTimer);
    bar.textContent = t("blocked");
    bar.classList.add("is-alerte");
    alertTimer = setTimeout(() => { bar.classList.remove("is-alerte"); bar.textContent = barText(data(current)); }, 4000);
  }

  const data = (id) => (window.WISY_FICHES || {})[id];

  function load(id) {
    if (data(id)) return Promise.resolve(data(id));
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = BASE + id + ".js";
      s.onload = () => (data(id) ? resolve(data(id)) : reject(new Error(id)));
      s.onerror = () => { s.remove(); reject(new Error(id)); };
      document.head.appendChild(s);
    });
  }

  function message(key) {
    const p = document.createElement("p");
    p.className = "fi-etat";
    p.textContent = t(key);
    zone.replaceChildren(p);
  }

  function render(id, focus) {
    closeLabel.textContent = t("close");
    dialog.setAttribute("aria-label", t("label"));
    document.body.dataset.ficheNote = t("blocked");
    load(id).then((fiche) => {
      if (current !== id) return;
      const shown = fiche.textes[lang()] ? lang() : "fr";
      const doc = document.createElement("article");
      doc.className = "fi-doc";
      doc.lang = shown;
      doc.dir = "ltr";
      doc.innerHTML = fiche.textes[shown].replace("@@DESSIN@@", () => fiche.dessin);
      zone.replaceChildren(doc);
      zone.scrollTop = 0;
      bar.classList.remove("is-alerte");
      bar.textContent = barText(fiche);
      if (focus) doc.querySelector(".fi-titre").focus({ preventScroll: true });
    }).catch(() => { if (current === id) { message("error"); bar.textContent = ""; } });
    if (!data(id)) { message("loading"); bar.textContent = ""; }
  }

  function open(id, from, fromHistory) {
    if (!known.has(id)) return;
    if (!dialog) build();
    current = id;
    render(id, true);
    if (!dialog.open) {
      opener = from || null;
      root.style.setProperty("--fi-gap", window.innerWidth - root.clientWidth + "px");
      root.classList.add("fi-ouverte");
      dialog.showModal();
    }
    if (!fromHistory && location.hash !== PREFIX + id) { history.pushState(null, "", PREFIX + id); pushed = true; }
    document.dispatchEvent(new CustomEvent("wisy:analytics", { detail: { event: "fiche_open", lang: lang(), fiche: id } }));
  }

  function close(fromHistory) {
    if (!dialog || !dialog.open) return;
    dialog.close();
    current = null;
    clearTimeout(alertTimer);
    root.classList.remove("fi-ouverte");
    root.style.removeProperty("--fi-gap");
    if (!fromHistory) {
      if (pushed) history.back();
      else history.replaceState(null, "", location.pathname + location.search);
    }
    pushed = false;
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  }

  const fromHash = () => (location.hash.startsWith(PREFIX) ? location.hash.slice(PREFIX.length) : "");

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-fiche-open]");
    if (!el || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(el.dataset.ficheOpen, el);
  });
  document.querySelectorAll(".fi-card, .fi-liste").forEach((el) => el.addEventListener("contextmenu", (e) => { if (e.target.closest(".fi-vue, .fi-card")) e.preventDefault(); }));
  window.addEventListener("popstate", () => { const id = fromHash(); if (id) open(id, null, true); else close(true); });
  document.addEventListener("i18n:changed", () => { if (dialog && dialog.open) render(current, false); });

  const first = fromHash();
  if (known.has(first)) {
    const go = () => open(first, document.querySelector('[data-fiche-open="' + first + '"]'), true);
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
  }
})();
