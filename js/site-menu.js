/* =========================================================================
   WISY SAFETY — Menu d'ordinateur : panneaux « Formations » et « Entreprises » (HTML : scripts/build-menu.js)
   -------------------------------------------------------------------------
   Souris   : le survol ouvre (léger délai : traverser la barre n'ouvre rien), un clic garde ouvert puis referme.
   Tactile  : un appui ouvre, un second referme.
   Clavier  : Entrée / Espace ouvre ou referme, flèche bas entre dans le panneau, Échap referme et rend le focus.
   Un seul panneau à la fois ; il se ferme dès que le focus ou la souris le quitte, ou si l'on ouvre la recherche,
   le choix de la langue ou le menu mobile. Le menu mobile, lui, déplie la rubrique de la page en cours.
   ========================================================================= */
(function () {
  "use strict";
  var header = document.querySelector(".site-header");
  if (!header) return;
  var bar = header.querySelector(".main-bar");
  var groups = [].slice.call(header.querySelectorAll(".has-mega"));
  var OPEN_DELAY = 110, CLOSE_DELAY = 240, current = null, timer = null, openedByHover = 0;

  var scrim = document.createElement("div");
  scrim.className = "nm-scrim";
  header.insertBefore(scrim, header.firstChild);

  function trigger(li) { return li.querySelector(".nav-link"); }
  function mark(li, on) { li.classList.toggle("is-open", on); trigger(li).setAttribute("aria-expanded", String(on)); }

  function open(li) {
    clearTimeout(timer);
    if (current === li) return;
    header.classList.toggle("is-switching", !!current);
    if (current) mark(current, false);
    current = li;
    /* hauteur disponible sous l'en-tête : le panneau ne dépasse jamais l'écran */
    header.style.setProperty("--nm-top", Math.round(bar.getBoundingClientRect().bottom) + "px");
    mark(li, true);
    header.classList.add("is-mega");
  }
  function close(refocus) {
    clearTimeout(timer);
    if (!current) return;
    var li = current;
    current = null;
    header.classList.remove("is-mega", "is-switching");
    mark(li, false);
    if (refocus) trigger(li).focus();
  }
  function later(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); }

  groups.forEach(function (li) {
    var btn = trigger(li), panel = li.querySelector(".nm");
    li.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      if (current === li) { clearTimeout(timer); return; }
      later(function () { open(li); openedByHover = Date.now(); }, OPEN_DELAY);
    });
    li.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") later(function () { close(false); }, CLOSE_DELAY);
    });
    btn.addEventListener("click", function () {
      /* le survol vient d'ouvrir : ce clic confirme l'ouverture au lieu de la défaire */
      if (current === li && Date.now() - openedByHover > 500) close(false); else open(li);
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown") return;
      e.preventDefault();
      open(li);
      var first = panel.querySelector("a[href]");
      if (first) requestAnimationFrame(function () { first.focus(); });
    });
    li.addEventListener("focusout", function (e) {
      if (current === li && e.relatedTarget && !li.contains(e.relatedTarget)) close(false);
    });
    /* lien vers une ancre de la page en cours : le panneau s'efface pour la laisser voir */
    panel.addEventListener("click", function (e) { if (e.target.closest("a[href]")) close(false); });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && current) close(current.contains(document.activeElement));
  });
  document.addEventListener("click", function (e) { if (current && !current.contains(e.target)) close(false); });
  window.addEventListener("resize", function () { if (current && !trigger(current).offsetParent) close(false); });

  /* Menu mobile : la rubrique de la page en cours est déjà dépliée */
  var here = document.querySelector(".m-acc__panel a[aria-current='page']");
  var acc = here && here.closest(".m-acc__panel");
  if (acc && acc.previousElementSibling) {
    acc.classList.add("is-open");
    acc.previousElementSibling.setAttribute("aria-expanded", "true");
  }
  /* Lien vers une ancre de la page en cours : le menu mobile se referme (la page ne se recharge pas) */
  var panel = document.querySelector(".m-panel"), closeBtn = document.querySelector(".m-close");
  if (panel && closeBtn) panel.addEventListener("click", function (e) {
    var a = e.target.closest("a[href*='#']");
    if (a && a.pathname === location.pathname && a.search === location.search) closeBtn.click();
  });
})();
