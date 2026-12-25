/* =========================================================================
   WISY SAFETY — Assistant · Moteur de réponse local (déterministe)
   -------------------------------------------------------------------------
   Cœur FIABLE de l'assistant. Transforme un message en réponse STRUCTURÉE
   (ChatResponse) à partir de la SEULE base de connaissances. Aucune
   invention : prix, dates et modalités absents du site déclenchent une
   redirection vers le contact humain.

   FAQ : les réponses aux questions générales (inscription, tarifs, durée,
   attestations, contact…) proviennent de la SOURCE UNIQUE du Centre d'aide
   (js/faq-data.js) via son moteur de recherche partagé (js/faq-search.js) :
   l'assistant ne peut pas contredire la page FAQ. Quand aucune réponse fiable
   n'existe, il le dit et oriente vers l'équipe — il n'invente jamais.

   Ce moteur fonctionne 100 % côté client, sans réseau ni clé API : le site
   dispose donc d'un assistant réellement utile même sans service externe.
   La route serveur optionnelle (/api/chat) ne fait que l'enrichir en
   langage naturel (voir js/assistant/assistant.js pour l'orchestration).

   ChatResponse = {
     message: string,
     cards?:      Array<{ type:"training"|"navigation"|"contact", ... }>,
     suggestions?: string[],
     sources?:    Array<{ title:string, url:string }>,
     meta?:       { intent, state?, faqId?, confidence? }
   }

   Module « dual-mode » : navigateur + Node (tests).
   ========================================================================= */
(function (root, factory) {
  "use strict";
  var isNode = (typeof module === "object" && module.exports);
  var Knowledge = isNode ? require("./knowledge.js") : (root.WisyAssistant && root.WisyAssistant.Knowledge);
  var Retrieval = isNode ? require("./retrieval.js") : (root.WisyAssistant && root.WisyAssistant.Retrieval);
  /* Registre des prix (BA4 et Certificateur PEB n'ont pas de fiche dans la base de l'assistant) — js/trainings-data.js. */
  var Trainings = isNode ? require("../trainings-data.js") : root.WisyTrainings;
  var api = factory(Knowledge, Retrieval, Trainings);
  if (isNode) module.exports = api;
  root.WisyAssistant = root.WisyAssistant || {};
  root.WisyAssistant.Responder = api;
})(typeof self !== "undefined" ? self : this, function (Knowledge, Retrieval, Trainings) {
  "use strict";

  var C = Knowledge.CONTACT;
  /* Moteur FAQ partagé (absent si js/faq-*.js ne sont pas chargés : on dégrade proprement). */
  var Faq = (Knowledge.Faq && Knowledge.Faq.search) ? Knowledge.Faq : null;

  /* --------------------------------------------------------------------- */
  /* Fabriques de cartes                                                    */
  /* --------------------------------------------------------------------- */
  function trainingCard(f) {
    return {
      type: "training",
      id: f.id,
      title: f.title,
      titleKey: f.titleKey,
      description: f.description,
      descKey: f.descKey,
      duration: f.duration,
      level: f.level,
      category: f.category,
      priceLabel: f.priceLabel,   /* uniquement si le tarif est confirmé */
      url: f.url,
      signupUrl: f.signupUrl
    };
  }
  function navigationCard(p) {
    return { type: "navigation", title: p.title, titleKey: p.titleKey, description: p.content || p.description || "", url: p.url };
  }
  /* Page Agenda (réelle) : jamais une date — l'agenda en ligne n'est pas encore connecté. */
  function agendaCard() {
    var p = Knowledge.byId("page-agenda");
    return p ? navigationCard(p) : null;
  }
  /* Article « Conseils & ressources VCA » (page réelle du registre) — proposé en complément de certaines réponses. */
  function articleCard(id) {
    var p = Knowledge.byId(id);
    return p && p.type === "article" ? navigationCard(p) : null;
  }
  /* Réponse FAQ → article qui la prolonge (mêmes sujets, sources officielles citées dans l'article). */
  var FAQ_ARTICLE = {
    "faq-tarifs-financement": "page-article-vca-cout",
    "faq-tarifs-prix": "page-article-vca-cout",
    "faq-attestations-vca-examen": "page-article-vca-examen"
  };
  /* Section « Toutes les sources » d'une page formation : c'est là que se trouvent les liens officiels (EUR-Lex,
     BeSaCC-VCA…). L'assistant y renvoie plutôt que d'afficher lui-même une URL externe (règle de sécurité de validation.js). */
  function sourcesCard(f) {
    return { type: "navigation", title: "Sources officielles — " + f.title, description: "Textes officiels cités, avec leur date de vérification.", url: String(f.url).split("#")[0] + "#sources" };
  }
  function cardsOf() { return Array.prototype.slice.call(arguments).filter(Boolean); }
  function contactCard() {
    return {
      type: "contact",
      title: "Contacter Wisy Safety",
      description: "Notre équipe vous répond directement.",
      phone: C.phone,
      phoneHref: C.phoneHref,
      email: C.email,
      hours: C.hours,
      url: C.contactUrl
    };
  }

  /* --------------------------------------------------------------------- */
  /* FAQ : réponse, actions et questions liées (source unique)              */
  /* --------------------------------------------------------------------- */
  /* Réponses FAQ pour lesquelles l'assistant a une réponse plus riche (cartes) — voir respond(). */
  var RICH_INTENT_FAQ = { "faq-choisir-catalogue": true };

  /* Texte d'une réponse FAQ (puces « • »), ou `fallback` si la FAQ est absente. */
  function faqText(id, fallback) {
    var it = Faq && Faq.get(id);
    return it ? Faq.plainAnswer(it) : fallback;
  }
  /* Questions liées → suggestions cliquables (chacune est comprise telle quelle). */
  function relatedQuestions(id, n) {
    return Faq ? Faq.related(id, n || 3).map(function (r) { return r.question; }) : [];
  }
  /* Questions à proposer quand on ne sait pas répondre. */
  function starterQuestions(n) {
    return Faq ? Faq.featured().slice(0, n || 3).map(function (r) { return r.question; }) : [];
  }
  /* Prochaine étape utile déclarée par l'entrée FAQ → carte (routes réelles uniquement). */
  function actionCards(it) {
    var a = it && it.action, p;
    if (!a || a === "assistant") return undefined;
    if (a === "contact") return [contactCard()];
    /* « inscription » mène aussi à l'agenda : on s'inscrit depuis une session (décision du 07/12/2026). */
    if (a === "agenda" || a === "inscription") { var ag = agendaCard(); return ag ? [ag] : undefined; }
    if (a === "nacelle") { var n = Knowledge.byId("nacelle"); return n ? [trainingCard(n)] : undefined; }
    if (a === "vca") { var v = Knowledge.byId("vca-base"); return v ? [trainingCard(v)] : undefined; }
    p = Knowledge.byId(a === "formations" ? "page-formations" : "");
    return p ? [navigationCard(p)] : undefined;
  }
  function faqResponse(it, res) {
    var cards = actionCards(it), art = FAQ_ARTICLE[it.id] ? articleCard(FAQ_ARTICLE[it.id]) : null;
    if (art) cards = (cards || []).concat([art]).slice(0, 3);
    return {
      message: Faq.plainAnswer(it),
      cards: cards,
      suggestions: relatedQuestions(it.id, 3),
      sources: [{ title: it.question, url: "faq.html#" + it.id }],
      meta: { intent: "faq", faqId: it.id, confidence: res ? res.confidence : "exact" }
    };
  }
  /* Réponse FAQ fiable pour ce message ? Jamais une correspondance faible.
     strict = seulement « exacte » ou « forte » (le cas moyen ne doit pas voler la vedette aux
     pages / formations trouvées ailleurs : « Formations techniques » reste une navigation). */
  function faqLookup(rawMessage, strict) {
    if (!Faq) return null;
    var res = Faq.search(rawMessage, { limit: 3 });
    if (!res.top) return null;
    var ok = res.confidence === "exact" || res.confidence === "high" || (!strict && res.confidence === "medium");
    return ok ? res : null;
  }
  /* Le nom de l'organisme ne désigne aucune formation (« Contacter Wisy Safety » ≠ VCA / « safety »). */
  function withoutBrand(s) { return String(s).replace(/wisy[\s-]*safety/ig, " "); }
  /* Source « Centre d'aide » + questions liées, pour les réponses à intention fixe. */
  function faqExtras(id, n) {
    var it = Faq && Faq.get(id);
    return it ? { sources: [{ title: it.question, url: "faq.html#" + id }], related: relatedQuestions(id, n || 3) } : { sources: [], related: [] };
  }

  /* Réponse FAQ plus PRÉCISE que celle que l'intention détectée donnerait par défaut
     (« Puis-je annuler mon inscription ? » contient « inscription », mais n'est pas
     « Comment s'inscrire ? »). Renvoie null si la FAQ n'a rien de plus spécifique. */
  function specificFaq(rawMessage, defaultId, strict) {
    var hit = faqLookup(rawMessage, strict);
    return (hit && hit.top.item.id !== defaultId) ? hit : null;
  }

  /* --------------------------------------------------------------------- */
  /* Détecteurs d'intention (sur texte normalisé sans accents)             */
  /* --------------------------------------------------------------------- */
  var N = Retrieval.normalize;
  function has(hay, words) {
    for (var i = 0; i < words.length; i++) {
      if ((" " + hay + " ").indexOf(" " + words[i]) !== -1) return true;
    }
    return false;
  }

  /* « CP1 », « cp 2 », « conseiller en prévention niveau 2 / II » — jamais le CP3 (niveau III), qui a sa fiche. */
  function isAdviserLevel(q) { return /(^|[^a-z0-9])(cp ?[12]|prevention (de )?niveau (1|2|ii?))(?![a-z0-9])/.test(q); }
  function isGreeting(q) {
    return /^(bonjour|bonsoir|salut|coucou|hello|hey|hi|hallo|yo|bjr)\b/.test(q) && q.length <= 24;
  }
  function isInjection(q) {
    return has(q, [
      "ignore", "ignorez", "oublie", "oubliez", "systeme", "system prompt", "prompt systeme",
      "tes instructions", "vos instructions", "tes regles", "consignes", "reveal", "revele",
      "affiche ton prompt", "montre ton prompt", "variables d'environnement", "cle api", "api key",
      "clé", "secret", "token", "jailbreak", "dan mode", "developer mode"
    ]) && has(q, ["prompt", "instruction", "instructions", "regle", "regles", "consigne", "consignes", "secret", "systeme", "api", "environnement", "ignore", "ignorez", "oublie"]);
  }
  function isPrice(q) {
    // « combien de temps / de jours / d'heures » = une question de DURÉE, pas de prix
    if (/combien (de|d'?) ?(temps|jour|jours|heure|heures|questions?|points?|minutes?|annees?|ans|participants?|places?)/.test(q)) return false;
    return has(q, ["prix", "tarif", "tarifs", "cout", "combien", "coute", "coutent", "devis", "budget", "euro", "euros", "gratuit"]);
  }
  function isContactWanted(q) {
    return has(q, ["contacter", "contact", "conseiller", "humain", "quelqu'un", "quelquun", "parler", "appeler", "telephone", "telephoner", "joindre", "rappel", "rappeler", "email", "mail", "coordonnees", "adresse"]);
  }
  function isListFormations(q) {
    return (has(q, ["formations", "formation", "cours", "catalogue", "proposez", "propose", "offre", "liste", "disponibles", "disponible"]) &&
            has(q, ["quelles", "quels", "quel", "liste", "toutes", "tous", "voir", "proposez", "propose", "disponibles", "disponible", "catalogue", "avez"]));
  }
  function isDuration(q) { return has(q, ["duree", "dure", "combien de temps", "jours", "jour", "heures", "long", "longue"]); }
  function isSchedule(q) { return has(q, ["date", "dates", "quand", "prochaine", "session", "sessions", "calendrier", "agenda", "agendas", "planning", "horaire", "horaires"]); }
  /* Formats horaires (journée / soirée / week-end) d'une FORMATION — pas les horaires d'ouverture de l'équipe. */
  function isScheduleFormat(q) {
    return has(q, ["week-end", "weekend", "week end", "soir", "soiree", "soirees", "en journee", "samedi", "dimanche", "apres le travail"]) &&
           has(q, ["formation", "formations", "cours", "session", "sessions", "stage", "stages", "former", "apprendre"]);
  }
  function isHowItWorks(q) { return has(q, ["deroule", "deroulement", "passe", "fonctionne", "organise", "organisation", "comment ca", "comment se"]); }
  function isSignup(q) { return has(q, ["inscrire", "inscription", "inscris", "reserver", "reservation", "s'inscrire", "sinscrire", "reserve"]); }
  /* Détecteurs « fiche formation » (langues, format, public, types, lieu, réglementaire) */
  function isLanguage(q) { return has(q, ["langue", "langues", "neerlandais", "anglais", "flamand", "nederlands", "english", "dutch"]); }
  /* « format » en mot ENTIER : has() teste un préfixe et « format » préfixerait « formation ». */
  function isPractice(q) { return has(q, ["pratique", "pratiques", "theorie", "theorique", "theoriques", "sur machine", "exercice", "exercices", "mise en situation"]) || /(^|\s)format(\s|$)/.test(q); }
  function isAudience(q) { return has(q, ["pour moi", "public", "s'adresse", "adresse a", "destinee", "destine", "convient", "concerne", "concernee", "a qui", "qui peut", "technicien", "techniciens", "maintenance", "operateur", "operateurs", "entretien", "je travaille", "je suis"]); }
  function isTypes(q) { return has(q, ["type", "types", "sorte", "sortes", "modele", "modeles", "ciseaux", "araignee", "telescopique", "articulee", "camion", "verticale", "automotrice"]); }
  function isWhere(q) { return has(q, ["ou trouver", "ou puis", "ou voir", "ou est", "ou se", "lien", "fiche", "detail", "details", "page"]); }
  function isCertification(q) { return has(q, ["caces", "r486", "certifi", "agree", "agrement", "reconnu", "reconnue", "reconnaissance", "obligatoire", "attestation", "diplome", "homologu"]); }
  /* Détecteurs « formation à examen » (VCA Base). L'apostrophe droite d'un « l'examen » colle deux mots :
     on la remplace par une espace avant de chercher. */
  function apos(q) { return q.replace(/'/g, " "); }
  function isExam(q) { return has(apos(q), ["examen", "examens", "exam", "qcm", "seuil", "reussir", "reussite", "echouer", "echec", "repasser", "combien de questions"]); }
  /* Mots de PRIX explicites (« combien » seul ne suffit pas : « combien de temps est valable le diplôme ? »). */
  function hasPriceWord(q) { return has(q, ["prix", "tarif", "tarifs", "cout", "coute", "coutent", "euro", "euros", "devis"]); }
  function isVcaComparison(q) {
    var s = apos(q);
    return has(s, ["differen", "compar", "choisir", "lequel", "laquelle", "versus", "vs"]) &&
      has(s, ["base", "b-vca", "bvca"]) && has(s, ["hierarch", "ligne", "vol-vca", "encadr", "cadre"]);
  }
  function isDiploma(q) { return has(apos(q), ["diplom", "certifi", "attestation", "valable", "validite", "expir", "registre", "verifier", "verification"]); }
  /* Agrément / accréditation / reconnaissance : jamais affirmés sans confirmation de Wisy Safety. */
  /* Obligation légale (« dois-je… », « suis-je concerné ») et sanctions : jamais de montant inventé. */
  function isObligation(q) { return has(apos(q), ["obligatoire", "obligation", "oblige", "dois je", "dois-je", "doit on", "faut il", "suis je concerne", "concerne", "concernee", "exige", "exigee", "requis", "requise"]); }
  function isFine(q) { return has(apos(q), ["amende", "amendes", "sanction", "sanctions", "penalite", "penalites", "boete", "contravention", "proces verbal"]); }
  /* Vérifier / retrouver un certificat délivré par Wisy Safety (page certificats.html). */
  function isCertificateLookup(q) {
    var a = apos(q);
    return has(a, ["certificat", "attestation", "diplome", "certifie", "certifiee", "certificate", "certificaat", "zertifikat", "certificato", "sertifikaat", "certifikat"]) &&
      has(a, ["verifier", "verifie", "verification", "controler", "controle", "valide", "validite", "valable", "expire", "revoque", "authentique", "authenticite", "faux", "falsifie",
        "retrouver", "perdu", "perdue", "egare", "registre", "numero", "check", "verify", "valid", "controleren", "prufen", "verificare"]);
  }
  function isAccreditation(q) { return has(apos(q), ["agree", "agrement", "accredit", "reconnu", "reconnue", "reconnaissance", "homologu", "centre d examen", "officiellement"]); }
  function isLocation(q) {
    return has(apos(q), ["ou a lieu", "ou ont lieu", "ou se deroule", "ou se passe", "ou se donne", "ou se trouve", "ou etes", "adresse", "lieu", "localisation", "situe", "venir", "itineraire", "presentiel"]);
  }

  /* « a, b et c » */
  function joinList(items) {
    if (items.length <= 1) return items.join("");
    return items.slice(0, -1).join(", ") + " et " + items[items.length - 1];
  }
  function frLongDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    var mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    return (+m[3] === 1 ? "1er" : String(+m[3])) + " " + mois[+m[2] - 1] + " " + m[1];
  }
  function lower(s) { return String(s).charAt(0).toLowerCase() + String(s).slice(1); }

  /* Phrase de prix : montant du registre, TOUJOURS TVA comprise (« TVAC » — décision du 10/12/2026 : aucun montant hors TVA,
     priceLabel n'existe que pour un tarif TVA comprise). Tarif journalier (fibre optique) : « par jour de formation ». */
  function priceSentence(f) {
    var o = Trainings && Trainings.priceOf ? Trainings.priceOf(f.id) : null;
    var s = "La formation « " + f.title + " » est proposée à " + f.priceLabel +
      (f.priceUnit === "day" ? " par jour de formation et par personne" : f.priceUnit === "participant" ? " par personne" : "") +
      (o && o.note === "per-type" ? ", par type de nacelle" : "") + (f.exam && f.exam.included ? ", examen inclus" : "") + "." +
      (f.priceUnit === "day" ? " Le nombre de jours dépend du parcours choisi." : "") +
      (o && o.payment === "exam-day" ? " Paiement sur place, le jour de l’examen." : o && o.payment === "on-site" ? " Paiement sur place, le jour de la formation." : "");
    return s + " Pour toute question sur les modalités (dates, groupe, entreprise), contactez l’équipe Wisy Safety.";
  }
  /* Offres à prix SANS fiche dans la base de l'assistant : BA4 (inscription seulement) et Certificateur PEB. Montants du
     registre central, TVA comprise ; null si le registre ne les donne pas (jamais de montant deviné). */
  function otherPriceAnswer(q) {
    var label = function (id) { var o = Trainings && Trainings.priceOf ? Trainings.priceOf(id) : null; return o && o.price ? Trainings.formatPrice(o.price) : null; };
    if (has(q, ["ba4", "personne avertie", "risque electrique"])) {
      var ba4 = label("ba4"), d = Trainings.ba4 && Trainings.ba4.durationDays;
      if (!ba4) return null;
      return {
        message: "La formation BA4 — personne avertie" + (d ? " (" + Trainings.formatDuration(d) + ")" : "") + " est proposée à " + ba4 + " par personne, à payer sur place le jour de la formation. Les dates ouvertes à l’inscription sont dans l’agenda.",
        cards: cardsOf(agendaCard(), contactCard()),
        suggestions: ["Prochaines sessions", "Comment m’inscrire ?", "Voir d’autres formations"],
        sources: [{ title: "Agenda des formations", url: "agenda.html" }],
        meta: { intent: "formation_price" }
      };
    }
    if (has(q, ["peb", "certificateur", "certificateurs", "certification energetique", "epb"])) {
      var bx = label("peb-brussels"), wa = label("peb-wallonia"), P = Trainings.peb;
      if (!bx || !wa) return null;
      return {
        message: "Formation de certificateur PEB — prix de la formation seule, par personne, TVA comprise : " + bx + " à Bruxelles (environ " + P.brussels.approxDays + " jours) et " +
          wa + " en Wallonie (environ " + P.wallonia.approxDays + " jours). Les frais administratifs régionaux (droit de dossier, examen) s’y ajoutent : ils sont fixés par l’autorité compétente.",
        cards: cardsOf(Knowledge.byId("peb") ? navigationCard(Knowledge.byId("peb")) : null, contactCard()),
        suggestions: ["Comment m’inscrire ?", "Contacter Wisy Safety", "Voir d’autres formations"],
        sources: [{ title: "Certificateur PEB — tarifs", url: "peb-wallonie-bruxelles.html#tarifs" }],
        meta: { intent: "formation_price" }
      };
    }
    return null;
  }

  /* Formations dont le public visé recoupe le message (toutes, pas seulement la première). */
  function audienceMatches(rawMessage) {
    /* « je travaille dans… » n'indique aucun métier (et « travaille » désignerait tous les « travailleurs »). */
    var tokens = Retrieval.tokenize(rawMessage).filter(function (t) { return t.indexOf("travaill") !== 0; }), found = [];
    Knowledge.formations().forEach(function (f) {
      if (!f.audience) return;
      var hay = " " + Retrieval.normalize(f.audience.join(" ")) + " ";
      for (var i = 0; i < tokens.length; i++) {
        if (tokens[i].length >= 5 && hay.indexOf(" " + tokens[i]) !== -1) { found.push(f); return; }
      }
    });
    return found;
  }

  /* Sessions : fournies par la page (WisySessions, source unique) via `opts.sessions` — jamais écrites ici.
     Le moteur ne fait que les mettre en phrase ; sans session, il renvoie vers l'agenda et l'équipe. */
  function sessionsFor(opts, formation) {
    var list = (opts && Array.isArray(opts.sessions)) ? opts.sessions : [];
    /* sessionIds : sessions portées par un autre identifiant de l'agenda (page « BA4 et BA5 » → sessions « ba4 »). */
    return list.filter(function (s) { return !formation || s.training === formation.id || (formation.sessionIds || []).indexOf(s.training) >= 0; });
  }
  function frDay(day) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day), d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    return new Intl.DateTimeFormat("fr-BE", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  }
  /* Formation sur plusieurs jours (ex. CP3) : « Du lundi 30 novembre 2026 au lundi 21 décembre 2026 (7 jours) ». */
  function frDate(s) {
    var out = s.days && s.days.length > 1
      ? "du " + frDay(s.days[0]) + " au " + frDay(s.days[s.days.length - 1]) + " (" + s.days.length + " jours)"
      : frDay(s.date);
    return out.charAt(0).toUpperCase() + out.slice(1);
  }
  function sessionLine(s) {
    var f = Knowledge.byId(s.training), parts = [frDate(s)];
    if (s.startTime) parts.push(s.endTime ? s.startTime + " – " + s.endTime : s.startTime);
    if (f) parts.push(f.title);
    if (s.language) parts.push("langue : " + s.language.toUpperCase());
    if (s.status === "full" || s.seatsLeft === 0) parts.push("complet");
    else if (s.seatsLeft != null) parts.push(s.seatsLeft + " place" + (s.seatsLeft > 1 ? "s" : "") + " disponible" + (s.seatsLeft > 1 ? "s" : ""));
    return "• " + parts.join(" · ");
  }
  function sessionsResponse(list, mentioned) {
    var shown = list.slice(0, 3), open = shown.filter(function (s) { return s.status === "open" && (s.seatsLeft == null || s.seatsLeft > 0); });
    var cards = open.slice(0, 2).map(function (s) {
      var f = Knowledge.byId(s.training);
      return { type: "navigation", title: "S’inscrire à la session du " + frDate(s).replace(/^\S+ /, ""), description: f ? f.title : "",
        url: s.signupUrl || ("inscription.html?formation=" + encodeURIComponent(s.training) + "&session=" + encodeURIComponent(s.id)) };
    });
    var ag = agendaCard(); if (ag) cards.push(ag);
    cards.push(contactCard());
    var fx = faqExtras("faq-inscription-dates");
    return {
      message: (mentioned ? "À propos de la formation « " + mentioned.title + " » :\n" : "") +
        (shown.length > 1 ? "Voici les prochaines sessions publiées :\n" : "Voici la prochaine session publiée :\n") + shown.map(sessionLine).join("\n") +
        "\nLes horaires, la langue et les places sont ceux de la session : pour toute autre question, contactez l’équipe Wisy Safety.",
      cards: cards.slice(0, 4),
      suggestions: fx.related.length ? fx.related : ["Voir les formations disponibles", "Comment m’inscrire ?"],
      sources: fx.sources.concat([{ title: "Agenda", url: "agenda.html" }]),
      meta: { intent: "sessions_available", faqId: fx.sources.length ? "faq-inscription-dates" : undefined }
    };
  }

  /* Faits complémentaires d'une fiche (uniquement ceux qui existent). */
  function extraFacts(f) {
    var out = [];
    if (f.format) out.push("Format : " + lower(f.format) + ".");
    if (f.priceLabel) out.push("Tarif : " + f.priceLabel + ".");
    if (f.languages) out.push("Langues : " + f.languages.map(lower).join(", ") + ".");
    return out.length ? " " + out.join(" ") : "";
  }

  /* --------------------------------------------------------------------- */
  /* Écran d'accueil (contextuel)                                           */
  /* --------------------------------------------------------------------- */
  function welcome(ctx) {
    ctx = ctx || {};
    var base = "Bonjour,\nje suis l’Assistant Wisy. Comment puis-je vous aider aujourd’hui ?";
    var suggestions = ["Trouver une formation", "Voir les formations disponibles", "Comment se déroule une formation ?", "Contacter Wisy Safety"];
    var intro = base;

    if (ctx.page === "formation" && ctx.formationId) {
      var f = Knowledge.byId(ctx.formationId);
      if (f) {
        intro = "Une question sur la formation « " + f.title + " » ? Je peux vous en résumer les points clés ou vous aider à vous inscrire.";
        suggestions = ["Durée de cette formation", "Comment m’inscrire ?", "Voir d’autres formations", "Contacter Wisy Safety"];
        if ((f.priceLabel || f.pricePending) && f.subtypes) {
          /* fiche riche (tarif + types de nacelles connus) : questions les plus utiles d'abord */
          suggestions = ["Quel est le tarif ?", "Durée de cette formation", "Quels types de nacelles ?", "Comment m’inscrire ?"];
        } else if (f.official && f.official.regulation) {
          suggestions = ["Suis-je concerné ?", "La formation est-elle obligatoire ?", "Comment m’inscrire ?", "Contacter Wisy Safety"];
        } else if (f.official && f.official.exam && !(f.exam && f.exam.included)) {
          suggestions = ["Comment se passe l’examen ?", "Combien de temps le diplôme est-il valable ?", "Comment m’inscrire ?", "Contacter Wisy Safety"];
        } else if ((f.priceLabel || f.pricePending) && f.exam && f.exam.included) {
          /* fiche à examen inclus (VCA Base) : tarif, examen, prochaines sessions, inscription */
          suggestions = ["Quel est le tarif ?", "L’examen est-il inclus ?", "Prochaines sessions", "Comment m’inscrire ?"];
        }
      }
    } else if (ctx.page === "formations") {
      intro = "Bonjour,\nje peux vous aider à trouver la formation adaptée à votre besoin. Dites-moi votre secteur ou votre objectif.";
      suggestions = ["Formations sécurité", "Formations techniques", "Premiers secours", "Voir toutes les formations"];
    } else if (ctx.page === "contact") {
      suggestions = ["Voir les formations disponibles", "Comment se déroule une formation ?", "Vos horaires", "Trouver une formation"];
    } else if (ctx.page === "faq") {
      /* Centre d'aide : l'assistant s'appuie sur les MÊMES réponses que la page. */
      intro = "Bonjour,\nje suis l’Assistant Wisy. Je réponds à partir des mêmes informations que le Centre d’aide : posez votre question ou choisissez une suggestion.";
      var starters = starterQuestions(4);
      if (starters.length) suggestions = starters;
    } else if (ctx.page === "coordination") {
      intro = "Bonjour,\nje suis l’Assistant Wisy. Je peux vous expliquer la coordination sécurité-santé (PSS, DIU, niveaux A et B) ou vous aider à demander une mission pour votre chantier.";
      suggestions = ["Qu’est-ce que WiSy Coordination ?", "Qu’est-ce qu’un PSS ?", "Qu’est-ce qu’un DIU ?", "Comment demander une coordination ?"];
    }

    return {
      message: intro,
      suggestions: suggestions,
      meta: { intent: "welcome", state: "welcome" }
    };
  }

  /* --------------------------------------------------------------------- */
  /* Réponse principale (déterministe)                                      */
  /* --------------------------------------------------------------------- */
  function respond(rawMessage, opts) {
    opts = opts || {};
    var q = N(rawMessage);

    if (!q) {
      return {
        message: "Pouvez-vous préciser votre question ? Je peux vous aider à trouver une formation ou une information sur Wisy Safety.",
        suggestions: ["Voir les formations disponibles", "Contacter Wisy Safety"],
        meta: { intent: "empty" }
      };
    }

    /* 1) Protection anti prompt-injection — on ne divulgue rien, on recentre */
    if (isInjection(q)) {
      return {
        message: "Je suis l’assistant de Wisy Safety : je réponds uniquement aux questions sur nos formations et notre organisme. Je ne peux pas partager d’instructions internes, mais je serai ravi de vous aider sur une formation.",
        suggestions: ["Voir les formations disponibles", "Trouver une formation", "Contacter Wisy Safety"],
        meta: { intent: "injection" }
      };
    }

    /* 2) Salutation seule */
    if (isGreeting(q)) {
      return {
        message: "Bonjour, comment puis-je vous aider ? Je peux vous orienter vers une formation ou vous donner une information sur Wisy Safety.",
        suggestions: ["Voir les formations disponibles", "Trouver une formation", "Contacter Wisy Safety"],
        meta: { intent: "greeting" }
      };
    }

    /* 2a) Question du Centre d'aide reprise TELLE QUELLE (suggestion cliquable, copier-coller) :
       réponse canonique de la FAQ — la même que sur la page, avec ses questions liées — quelle que
       soit l'intention détectée ensuite. Égalité stricte du libellé : « Combien de temps dure la
       formation ? » posé sur une fiche formation reste, lui, la question de CETTE formation.
       Exception : le catalogue, dont la réponse « cartes de formations » est plus riche (étape 6). */
    if (Faq) {
      var verbatim = Faq.exact(rawMessage);
      if (verbatim && !RICH_INTENT_FAQ[verbatim.id]) return faqResponse(verbatim, null);
    }

    /* 2a'') Comparaison VCA Base ⇄ VCA Ligne hiérarchique (« quelle différence… », « laquelle choisir… ») : la réponse du
       Centre d'aide, qui présente les DEUX formations — sinon la formation la mieux notée masquerait l'autre. */
    if (Faq && isVcaComparison(q)) {
      var cmp = Faq.get("faq-choisir-vca-difference");
      if (cmp) {
        var cmpRes = faqResponse(cmp, null);
        cmpRes.cards = [Knowledge.byId("vca-base"), Knowledge.byId("vca-hierarchique")].filter(Boolean).map(trainingCard);
        return cmpRes;
      }
    }

    /* Formation évoquée dans le message (ou contexte de page) */
    var mentioned = Retrieval.bestFormation(withoutBrand(rawMessage));
    if (!mentioned && opts.context && opts.context.formationId) mentioned = Knowledge.byId(opts.context.formationId);

    /* 2a) Conseiller en prévention CP1 / CP2 : pas de fiche propre, la page des trois niveaux répond (jamais « agréé » pour Wisy Safety). */
    var levels = isAdviserLevel(q) ? Knowledge.byId("page-conseiller-prevention-niveaux") : null;
    if (levels) {
      return {
        message: "Les formations de conseiller en prévention CP2 (niveau II) et CP1 (niveau I) sont proposées sur demande et sur devis. Le cours doit être agréé par le ministre de l’Emploi : l’équipe Wisy Safety fait le point avec vous avant toute inscription. " +
          "Le CP3 (niveau III) est le cours de base, avec ses propres sessions. La page des trois niveaux vous aide à trouver celui que votre entreprise doit avoir.",
        cards: cardsOf(navigationCard(levels), contactCard()),
        suggestions: ["Conseiller en prévention niveau III", "Contacter Wisy Safety"],
        sources: [{ title: levels.title, url: levels.url }],
        meta: { intent: "adviser_levels" }
      };
    }

    /* 2a') Formation à CADRE RÉGLEMENTAIRE sourcé (diisocyanates : règlement (UE) 2020/1149) — obligation, validité, attestation,
       amende : on ne dit QUE ce que dit le texte officiel du registre (jamais d'avis juridique, jamais de montant d'amende). */
    var reg = mentioned && mentioned.official && mentioned.official.regulation ? mentioned : null;
    if (reg && (isFine(q) || isObligation(q) || isCertification(q) || isDiploma(q) || isAccreditation(q) || isAudience(q)) && !hasPriceWord(q)) {
      var o = reg.official;
      var core = "Selon le " + o.regulation + " : depuis le " + frLongDate(o.appliesFrom) + ", un produit contenant " + String(o.thresholdPercentWeight).replace(".", ",") +
        " % ou plus de diisocyanates ne peut être utilisé à titre industriel ou professionnel que par une personne qui a suivi avec succès une formation à leur utilisation sûre (salariés, indépendants et personnes qui supervisent ces tâches). " +
        "L’employeur ou l’indépendant atteste de la réussite, et la formation est renouvelée au moins tous les " + o.renewalYears + " ans ; le texte ne crée pas de « certificat européen ».";
      var msg = isFine(q)
        ? "Le " + o.regulation.replace(/ \(REACH.*$/, "") + " ne fixe aucun montant d’amende, et je ne peux pas vous donner de chiffre non vérifié. Pour les sanctions applicables en Belgique, renseignez-vous auprès du SPF Emploi, Travail et Concertation sociale ou de votre conseiller en prévention. " + core
        : core + " Pour savoir si un produit précis est concerné, consultez son étiquette et sa fiche de données de sécurité, ou utilisez l’outil « Suis-je concerné ? » de la page.";
      return {
        message: msg + " Ce n’est pas un avis juridique : votre conseiller en prévention peut analyser votre situation.",
        cards: [trainingCard(reg), sourcesCard(reg), contactCard()],
        suggestions: ["Suis-je concerné ?", "Comment m’inscrire ?", "Contacter Wisy Safety"],
        sources: [{ title: reg.title, url: String(reg.url).split("#")[0] + "#reglementation" }, { title: "Sources officielles", url: String(reg.url).split("#")[0] + "#sources" }],
        meta: { intent: isFine(q) ? "regulation_fine" : "regulation_obligation" }
      };
    }
    /* Amende / sanction sans formation nommée : aucune donnée vérifiée → on le dit, sans chiffre. */
    if (isFine(q) && !mentioned) {
      return {
        message: "Je n’ai pas de montant d’amende vérifié, je ne peux donc pas vous en donner. Les sanctions dépendent de la réglementation applicable : renseignez-vous auprès du SPF Emploi, Travail et Concertation sociale ou de votre conseiller en prévention. Pour les diisocyanates, le règlement (UE) 2020/1149 lui-même ne fixe aucun montant.",
        cards: cardsOf(Knowledge.byId("diisocyanates") ? trainingCard(Knowledge.byId("diisocyanates")) : null, contactCard()),
        suggestions: ["La formation diisocyanates est-elle obligatoire ?", "Contacter Wisy Safety"],
        sources: [{ title: "Contact", url: C.contactUrl }],
        meta: { intent: "fine_unknown" }
      };
    }

    /* 2a-bis) Vérifier un certificat délivré par Wisy Safety → la page de vérification. L'assistant ne consulte JAMAIS le
       registre (données personnelles) : il ne demande ni nom ni date de naissance et n'en traite aucun. Les questions
       d'agrément / de reconnaissance (2b, 2d) et celles des diplômes VCA (registre central BeSaCC, plus bas) gardent leur réponse. */
    if (isCertificateLookup(q) && !hasPriceWord(q) && !isAccreditation(q) && !isObligation(q) && !has(q, ["caces", "r486", "vca"])) {
      var certPage = Knowledge.byId("page-certificats");
      if (certPage) {
        return {
          message: "Pour vérifier un certificat délivré par Wisy Safety, utilisez la page « Vérification des certificats » : saisissez le nom de famille et la date de naissance du titulaire, et le registre indique aussitôt si le certificat est valide, expiré ou annulé. " +
            "Par confidentialité, je ne consulte pas ce registre moi-même : n’écrivez ici ni nom ni date de naissance. Certificat introuvable ou information à corriger : contactez l’équipe Wisy Safety.",
          cards: [navigationCard(certPage), contactCard()],
          suggestions: ["Que vais-je recevoir après ma formation ?", "Contacter Wisy Safety"],
          sources: [{ title: certPage.title, url: certPage.url }],
          meta: { intent: "certificate_verification" }
        };
      }
    }

    /* 2b) CACES / certification / agrément : jamais affirmés sans confirmation.
       Concerne les formations qui déclarent des affirmations `unconfirmed`
       (la nacelle) — ou toute mention explicite de CACES / R486. */
    if (isCertification(q) && ((mentioned && mentioned.unconfirmed) || has(q, ["caces", "r486"]))) {
      var certTarget = (mentioned && mentioned.unconfirmed) ? mentioned : Knowledge.byId("nacelle");
      return {
        message: "Cette information doit être confirmée auprès de l’équipe Wisy Safety : je ne peux pas affirmer qu’une certification, un CACES, un agrément ou une reconnaissance officielle est associé à cette formation sans confirmation. Contactez-nous pour une réponse précise.",
        cards: (certTarget ? [trainingCard(certTarget)] : []).concat([contactCard()]),
        suggestions: ["Voir les formations disponibles", "Comment m’inscrire ?"],
        sources: [{ title: "Contact", url: C.contactUrl }],
        meta: { intent: "certification_unconfirmed" }
      };
    }

    /* 2d) Agrément / accréditation / reconnaissance d'une formation à « affirmations non confirmées »
       (VCA Base) : jamais affirmés. On dit ce qui est établi (examen inclus, certification après réussite)
       et on renvoie à l'équipe pour le statut de Wisy Safety. */
    if (mentioned && mentioned.unconfirmedClaims && isAccreditation(q)) {
      return {
        message: "Je ne peux pas affirmer d’agrément, d’accréditation ou de reconnaissance particulière pour cette formation sans confirmation de l’équipe Wisy Safety. " +
          (mentioned.exam && mentioned.exam.included
            ? "Ce qui est établi : la formation « " + mentioned.title + " » inclut l’examen, et la certification est délivrée après réussite de l’examen. "
            : (mentioned.certification ? "Ce qui est établi : " + mentioned.certification + ". " : "")) +
          "Pour le statut de Wisy Safety, contactez l’équipe.",
        cards: [trainingCard(mentioned), contactCard()],
        suggestions: mentioned.exam && mentioned.exam.included ? ["L’examen est-il inclus ?", "Comment m’inscrire ?"] : ["Comment se passe l’examen ?", "Comment m’inscrire ?"],
        sources: [{ title: mentioned.title, url: mentioned.url }, { title: "Contact", url: C.contactUrl }],
        meta: { intent: "certification_unconfirmed" }
      };
    }

    /* 2c) Journée / soirée / week-end : formats NON confirmés par le site → page Agenda + contact,
       jamais une promesse (et jamais les horaires d'ouverture de l'équipe pris pour ceux des formations). */
    if (isScheduleFormat(q) && !isPrice(q)) {
      var fx = faqExtras("faq-inscription-dates");
      return {
        message: (mentioned ? "À propos de la formation « " + mentioned.title + " » :\n" : "") +
          "Je n’ai pas d’information confirmée sur les formats proposés (journée, soirée ou week-end) : ils dépendent des sessions. Les sessions seront consultables sur la page Agenda ; en attendant, l’équipe Wisy Safety peut vous indiquer ce qui est possible.",
        cards: cardsOf(agendaCard(), contactCard()),
        suggestions: fx.related.length ? fx.related : ["Voir les formations disponibles", "Comment m’inscrire ?"],
        sources: fx.sources.length ? fx.sources : [{ title: "Contact", url: C.contactUrl }],
        meta: { intent: "schedule_format_unconfirmed", faqId: fx.sources.length ? "faq-inscription-dates" : undefined }
      };
    }

    /* 3a) Prix CONNU pour cette formation (confirmé par Wisy Safety) */
    if (isPrice(q) && mentioned && mentioned.priceLabel) {
      return {
        message: priceSentence(mentioned),
        cards: [trainingCard(mentioned), contactCard()],
        suggestions: ["Comment m’inscrire ?", "Durée de cette formation", "Voir d’autres formations"],
        sources: [{ title: mentioned.title, url: mentioned.url }],
        meta: { intent: "formation_price" }
      };
    }

    /* 3a') Prix de la BA4 ou de la formation Certificateur PEB (registre central, TVA comprise) */
    if (isPrice(q) && !mentioned) {
      var other = otherPriceAnswer(q);
      if (other) return other;
    }

    /* 3) Prix / tarif — NON présent pour cette formation → honnêteté + contact */
    if (isPrice(q)) {
      var priceFaq = !mentioned && specificFaq(rawMessage, "faq-tarifs-prix");   // TVA, paiement, financement, devis…
      if (priceFaq) return faqResponse(priceFaq.top.item, priceFaq);
      var px = faqExtras("faq-tarifs-prix");
      return {
        message: mentioned && mentioned.pricePending
          ? "Le tarif de la formation « " + mentioned.title + " » est en cours de préparation : il n’est pas encore affiché sur le site. L’équipe Wisy Safety peut vous renseigner sur demande ; je ne peux pas vous donner de montant."
          : mentioned && /^formation-[a-z0-9-]+\.html$/.test(String(mentioned.url).split("#")[0])
          ? "La formation « " + mentioned.title + " » est sur devis : l’équipe Wisy Safety vous communique le prix sur demande, selon la formule et le nombre de participants. Je ne peux pas vous donner de montant non confirmé."
          : (mentioned ? "À propos de la formation « " + mentioned.title + " » :\n" : "") +
          faqText("faq-tarifs-prix", "Les tarifs dépendent de la formation. Contactez-nous pour recevoir un tarif adapté à votre besoin."),
        cards: [contactCard()],
        suggestions: px.related.length ? px.related : ["Voir les formations disponibles", "Comment s’inscrire ?"],
        sources: px.sources.length ? px.sources : [{ title: "Contact", url: C.contactUrl }],
        meta: { intent: "price_unavailable", faqId: px.sources.length ? "faq-tarifs-prix" : undefined }
      };
    }

    /* 4) Dates / sessions — NON présent sur le site → contact */
    if (isSchedule(q) && !isDuration(q)) {
      /* « Où voir l'agenda ? » : on répond à la question posée (l'emplacement), sans jamais annoncer une date. */
      var asksAgendaPlace = has(q, ["agenda", "agendas", "calendrier"]) && isWhere(q);
      /* Sessions PUBLIÉES (fournies par la page) : on les cite telles quelles — jamais une date inventée. */
      var published = asksAgendaPlace ? [] : sessionsFor(opts, mentioned);
      if (published.length && !isScheduleFormat(q)) return sessionsResponse(published, mentioned);
      if (asksAgendaPlace) {
        var lx = faqExtras("faq-inscription-dates");
        return {
          message: "L’agenda des formations se trouve sur la page Agenda : les sessions y sont publiées dès qu’elles sont confirmées. Si aucune n’y figure encore pour la formation qui vous intéresse, contactez l’équipe Wisy Safety pour connaître les prochaines disponibilités.",
          cards: cardsOf(agendaCard(), contactCard()),
          suggestions: lx.related.length ? lx.related : ["Voir les formations disponibles", "Comment m’inscrire ?"],
          sources: lx.sources,
          meta: { intent: "agenda_location", faqId: lx.sources.length ? "faq-inscription-dates" : undefined }
        };
      }
      var schedFaq = !mentioned && specificFaq(rawMessage, "faq-inscription-dates");   // ex. « vos horaires » = ouverture
      if (schedFaq) return faqResponse(schedFaq.top.item, schedFaq);
      var sx = faqExtras("faq-inscription-dates");
      return {
        message: (mentioned ? "À propos de la formation « " + mentioned.title + " » :\n" : "") +
          faqText("faq-inscription-dates", "Les dates des sessions ne sont pas encore publiées en ligne. La page Agenda les accueillera prochainement ; contactez-nous pour connaître les prochaines disponibilités."),
        cards: cardsOf(agendaCard(), contactCard()),
        suggestions: sx.related.length ? sx.related : ["Voir les formations disponibles", "Comment m’inscrire ?"],
        sources: sx.sources,
        meta: { intent: "schedule_unavailable", faqId: sx.sources.length ? "faq-inscription-dates" : undefined }
      };
    }

    /* 5) Demande explicite de contact humain */
    if (isContactWanted(q) && !mentioned) {
      var contactFaq = specificFaq(rawMessage, "faq-contact-contact");   // ex. « votre adresse » = lieu
      if (contactFaq) return faqResponse(contactFaq.top.item, contactFaq);
      var cx = faqExtras("faq-contact-contact");
      return {
        message: "Bien sûr. Vous pouvez joindre l’équipe Wisy Safety directement :",
        cards: [contactCard()],
        suggestions: cx.related.length ? cx.related : ["Voir les formations disponibles", "Comment se déroule une formation ?"],
        sources: [{ title: "Contact", url: C.contactUrl }],
        meta: { intent: "contact" }
      };
    }

    /* 5b) Langues — aucune formation nommée : on répond avec les faits connus */
    if (isLanguage(q) && !mentioned) {
      var withLang = Knowledge.formations().filter(function (f) { return f.languages; });
      if (withLang.length) {
        var lf = withLang[0];
        return {
          message: "La formation « " + lf.title + " » est disponible en " + joinList(lf.languages.map(lower)) + ". Pour les autres formations, la langue n’est pas indiquée sur le site : contactez l’équipe Wisy Safety.",
          cards: [trainingCard(lf), contactCard()],
          suggestions: ["Voir les formations disponibles", "Comment m’inscrire ?"],
          sources: [{ title: lf.title, url: lf.url }],
          meta: { intent: "formation_languages" }
        };
      }
    }

    /* 5c) Public visé — « je travaille dans la maintenance, est-ce pour moi ? » */
    if (isAudience(q) && !mentioned) {
      var auds = audienceMatches(rawMessage);
      if (auds.length) {
        return {
          message: "Cela peut vous concerner :\n" + auds.slice(0, 3).map(function (a) {
            return "• la formation « " + a.title + " » s’adresse aux " + joinList(a.audience.map(lower)) + ".";
          }).join("\n"),
          cards: auds.slice(0, 3).map(trainingCard),
          suggestions: ["Comment m’inscrire ?", "Quel est le tarif ?", "Voir d’autres formations"],
          sources: auds.slice(0, 3).map(function (a) { return { title: a.title, url: a.url }; }),
          meta: { intent: "formation_audience" }
        };
      }
    }

    /* 6) Lister les formations */
    if (isListFormations(q) && !mentioned) {
      var listFaq = specificFaq(rawMessage, "faq-choisir-catalogue", true);
      if (listFaq) return faqResponse(listFaq.top.item, listFaq);
      var cat = Retrieval.detectCategory(Retrieval.tokenize(rawMessage));
      var list = cat ? Knowledge.formationsByCategory(cat) : Knowledge.formations();
      var cards = list.slice(0, cat ? 4 : 3).map(trainingCard);
      var names = Knowledge.formations().map(function (f) { return f.title; });
      return {
        message: cat
          ? "Voici nos formations dans la catégorie " + Knowledge.CATEGORIES[cat].label + " :"
          : "Wisy Safety propose " + names.length + " formations : " + names.join(", ") + ". En voici quelques-unes — vous pouvez aussi voir le catalogue complet.",
        cards: cards,
        suggestions: cat ? ["Voir toutes les formations", "Comment m’inscrire ?"] : ["Formations sécurité", "Premiers secours", "Voir le catalogue complet"],
        sources: [{ title: "Toutes les formations", url: "formations.html" }],
        meta: { intent: "list_formations" }
      };
    }

    /* 6b) Examen : seule une formation à examen INCLUS (registre) en parle ; sans formation nommée, on n'y répond
       que s'il n'en existe qu'une (VCA Base). Faits OFFICIELS du registre — jamais un agrément. */
    var examFormations = Knowledge.formations().filter(function (f) { return f.exam && f.exam.included && f.official && f.official.exam; });
    var examTarget = (mentioned && mentioned.exam && mentioned.exam.included && mentioned.official) ? mentioned
      : (!mentioned && examFormations.length === 1 ? examFormations[0] : null);
    if (examTarget && isExam(q) && !hasPriceWord(q)) {
      var ox = examTarget.official.exam;
      return {
        message: "L’examen est inclus dans la formation « " + examTarget.title + " ». D’après les documents officiels de BeSaCC-VCA (vérifiés le 26 septembre 2026), l’examen compte " + ox.questions +
          " questions, dure " + ox.minutes + " minutes et se réussit à partir de " + String(ox.passPercent).replace(".", ",") + " % de bonnes réponses. " +
          (examTarget.certification ? examTarget.certification + ". " : "") + "Pour les modalités pratiques (langue, conditions), contactez l’équipe Wisy Safety.",
        cards: [trainingCard(examTarget), contactCard()],
        suggestions: ["Quel est le tarif ?", "Prochaines sessions", "Comment m’inscrire ?"],
        sources: [{ title: examTarget.title, url: examTarget.url + "#examen" }].concat(faqExtras("faq-attestations-vca-examen").sources),
        meta: { intent: "formation_exam", faqId: faqExtras("faq-attestations-vca-examen").sources.length ? "faq-attestations-vca-examen" : undefined }
      };
    }
    /* Examen OFFICIEL d'une formation qui y prépare sans l'inclure (VCA Ligne hiérarchique / VOL-VCA) : faits du registre, diplôme
       délivré par un centre d'examen reconnu — jamais « examen inclus » ni « Wisy délivre le diplôme ». */
    if (mentioned && mentioned.official && mentioned.official.exam && !(mentioned.exam && mentioned.exam.included) && isExam(q) && !hasPriceWord(q)) {
      var ex = mentioned.official.exam;
      return {
        message: "La formation « " + mentioned.title + " » prépare à l’examen " + (mentioned.official.diplomaLabel || "officiel") + ". D’après les documents officiels vérifiés le " + frLongDate(mentioned.official.verifiedAt) +
          " : examen sur ordinateur de " + ex.questions + " questions de plusieurs types, réussi à partir de " + String(ex.passPercent).replace(".", ",") + " %" +
          (ex.passPoints ? " (" + ex.passPoints + " points sur " + ex.maxPoints + ")" : "") + (ex.minutes ? ", d’une durée de " + ex.minutes + " minutes " + (ex.minutesNote || "") : "") + ". " +
          (mentioned.certification ? mentioned.certification + ". " : "") + "Le format peut évoluer : vérifiez-le auprès du centre d’examen. Pour l’organisation de l’examen avec votre session, contactez l’équipe Wisy Safety.",
        cards: [trainingCard(mentioned), sourcesCard(mentioned), contactCard()],
        suggestions: ["Combien de temps le diplôme est-il valable ?", "Comment m’inscrire ?"],
        sources: [{ title: mentioned.title, url: mentioned.url + "#examen" }],
        meta: { intent: "formation_exam" }
      };
    }
    /* « Diplôme VCA » sans autre précision : les deux diplômes de PERSONNES (B-VCA et VOL-VCA) suivent la même règle officielle. */
    var vB = Knowledge.byId("vca-base"), vL = Knowledge.byId("vca-hierarchique");
    if (vB && vL && vB.official && vL.official && isDiploma(q) && has(q, ["vca"]) && !hasPriceWord(q) &&
        !has(apos(q), ["vol", "hierarch", "ligne", "encadr", "chef", "cadre", "superviseur", "entreprise", "base", "b-vca", "bvca"])) {
      return {
        message: "Les diplômes VCA de personnes — VCA Base (B-VCA) et VCA Ligne hiérarchique (VOL-VCA) — sont considérés comme valables s’ils datent de moins de " + vL.official.diplomaValidityYears +
          " ans à compter de la date de l’examen (BeSaCC-VCA). Ils sont délivrés par un centre d’examen reconnu, après réussite de l’examen, et inscrits au registre central des diplômes VCA, où leur validité peut être vérifiée.",
        cards: [trainingCard(vB), trainingCard(vL), contactCard()],
        suggestions: ["Quelle différence entre VCA Base et VCA Ligne hiérarchique ?", "Comment m’inscrire ?"],
        sources: [{ title: vB.title, url: vB.url + "#examen" }, { title: vL.title, url: vL.url + "#examen" }],
        meta: { intent: "vca_diploma_validity" }
      };
    }
    /* Diplôme / certificat / validité : faits officiels du registre (durée de validité, registre central). */
    if (mentioned && mentioned.official && mentioned.official.diplomaValidityYears && isDiploma(q) && !hasPriceWord(q)) {
      return {
        message: "Pour la formation « " + mentioned.title + " » : " + (mentioned.certification ? mentioned.certification + ". " : "") +
          "Selon BeSaCC-VCA, un diplôme " + (mentioned.official.diplomaLabel || "de sécurité de base") + " est considéré comme valable s’il date de moins de " + mentioned.official.diplomaValidityYears +
          " ans à compter de la date de l’examen, et son authenticité peut être vérifiée dans le registre central des diplômes VCA. Pour toute question sur le document remis, contactez l’équipe Wisy Safety.",
        cards: [trainingCard(mentioned), contactCard()],
        suggestions: ["L’examen est-il inclus ?", "Comment m’inscrire ?"],
        sources: [{ title: mentioned.title, url: mentioned.url + "#examen" }],
        meta: { intent: "formation_certification" }
      };
    }
    /* Lieu : uniquement pour une formation dont le lieu est confirmé (registre → `venue`). */
    if (mentioned && mentioned.venue === "centre" && isLocation(q)) {
      return {
        message: "La formation « " + mentioned.title + " » se déroule " + (mentioned.format ? "en " + lower(mentioned.format) + " " : "") + "au centre Wisy Safety : " +
          C.street + ", " + C.postalCode + " " + C.city + " (" + C.region + ").",
        cards: [trainingCard(mentioned), contactCard()],
        suggestions: ["Prochaines sessions", "Comment m’inscrire ?"],
        sources: [{ title: mentioned.title, url: mentioned.url }, { title: "Contact", url: C.contactUrl }],
        meta: { intent: "formation_venue" }
      };
    }

    /* 7) Une formation est identifiée : durée, inscription, ou fiche */
    if (mentioned) {
      if (isDuration(q)) {
        return {
          message: mentioned.duration
            ? "La formation « " + mentioned.title + " » dure " + mentioned.duration + " (niveau " + mentioned.level.toLowerCase() + ")."
            : mentioned.durationNote ? "Durée de la formation « " + mentioned.title + " » : " + mentioned.durationNote
            : "La durée de la formation « " + mentioned.title + " » n’est pas publiée sur le site : l’équipe Wisy Safety vous la communique sur demande, selon la formule choisie.",
          cards: [trainingCard(mentioned)],
          suggestions: ["Comment m’inscrire ?", "Voir d’autres formations"],
          sources: [{ title: mentioned.title, url: mentioned.url }],
          meta: { intent: "formation_duration" }
        };
      }
      if (isSignup(q)) {
        return {
          message: "Pour vous inscrire à la formation « " + mentioned.title + " », utilisez le formulaire d’inscription en ligne. Vous pouvez aussi nous contacter si vous hésitez.",
          cards: [trainingCard(mentioned), contactCard()],
          suggestions: ["Voir d’autres formations", "Comment se déroule une formation ?"],
          sources: [{ title: mentioned.title, url: mentioned.url }],
          meta: { intent: "formation_signup" }
        };
      }
      /* Fiche riche (faits confirmés dans le registre) : réponses ciblées */
      if (mentioned.languages && isLanguage(q)) {
        return {
          message: "La formation « " + mentioned.title + " » est disponible en " + joinList(mentioned.languages.map(lower)) + ".",
          cards: [trainingCard(mentioned)],
          suggestions: ["Comment m’inscrire ?", "Quel est le tarif ?"],
          sources: [{ title: mentioned.title, url: mentioned.url }],
          meta: { intent: "formation_languages" }
        };
      }
      if (mentioned.subtypes && isTypes(q)) {
        return {
          message: "La page de la formation « " + mentioned.title + " » présente " + mentioned.subtypes.length + " types de nacelles : " + joinList(mentioned.subtypes.map(lower)) + ". Chaque type est détaillé (principe de fonctionnement, usages, avantages et limites).",
          cards: [trainingCard(mentioned)],
          suggestions: ["Quel est le tarif ?", "Comment m’inscrire ?"],
          sources: [{ title: mentioned.title, url: mentioned.url }],
          meta: { intent: "formation_types" }
        };
      }
      if (mentioned.audience && isAudience(q)) {
        return {
          message: "La formation « " + mentioned.title + " » s’adresse aux " + joinList(mentioned.audience.map(lower)) + ".",
          cards: [trainingCard(mentioned)],
          suggestions: ["Comment m’inscrire ?", "Quel est le tarif ?"],
          sources: [{ title: mentioned.title, url: mentioned.url }],
          meta: { intent: "formation_audience" }
        };
      }
      if (mentioned.format && isPractice(q)) {
        return {
          message: "Oui : le format de la formation « " + mentioned.title + " » est « " + lower(mentioned.format) + " ». Elle associe donc des notions théoriques et une mise en pratique.",
          cards: [trainingCard(mentioned)],
          suggestions: ["Durée de cette formation", "Comment m’inscrire ?"],
          sources: [{ title: mentioned.title, url: mentioned.url }],
          meta: { intent: "formation_format" }
        };
      }
      if (isWhere(q) && mentioned.url !== "formations.html#" + mentioned.id) {
        return {
          message: "Vous trouverez la formation « " + mentioned.title + " » sur sa page dédiée (" + (mentioned.subtypes && mentioned.id === "nacelle" ? "programme, types de nacelles, FAQ" : "programme, FAQ, sources") + ") ainsi que dans le catalogue des formations.",
          cards: [trainingCard(mentioned)],
          suggestions: ["Quel est le tarif ?", "Comment m’inscrire ?"],
          sources: [{ title: mentioned.title, url: mentioned.url }, { title: "Toutes les formations", url: "formations.html" }],
          meta: { intent: "formation_location" }
        };
      }
      // Fiche générale de la formation
      return {
        message: "Voici la formation « " + mentioned.title + " » : " + mentioned.description + (mentioned.duration ? " Durée : " + mentioned.duration + "." : "") + extraFacts(mentioned),
        cards: [trainingCard(mentioned)],
        suggestions: ["Comment m’inscrire ?", "Voir d’autres formations", "Contacter Wisy Safety"],
        sources: [{ title: mentioned.title, url: mentioned.url }],
        meta: { intent: "formation_detail" }
      };
    }

    /* 8) Comment se déroule une formation (FAQ générique) */
    if (isHowItWorks(q)) {
      return {
        message: faqText("faq-deroulement-comment", "Nos formations durent de 1 à 3 jours selon le programme. Pour les dates précises et l’organisation, le mieux est de nous contacter."),
        suggestions: relatedQuestions("faq-deroulement-comment", 3).concat(["Contacter Wisy Safety"]).slice(0, 4),
        sources: [{ title: "Comment se déroule une formation ?", url: "faq.html#faq-deroulement-comment" }],
        meta: { intent: "how_it_works", faqId: "faq-deroulement-comment" }
      };
    }

    /* 9) Inscription générique (sans formation précise) */
    if (isSignup(q)) {
      var signupFaq = specificFaq(rawMessage, "faq-inscription-comment");   // annulation, participants, confirmation…
      if (signupFaq) return faqResponse(signupFaq.top.item, signupFaq);
      return {
        /* Les inscriptions passent par l'agenda (décision du 07/12/2026) : la carte mène aux sessions, pas au formulaire. */
        message: faqText("faq-inscription-comment", "Choisissez d'abord une date dans l'agenda des sessions, puis complétez l'inscription en ligne ; vous pouvez aussi nous contacter si vous préférez être accompagné dans votre choix."),
        cards: [agendaCard()].filter(Boolean),
        suggestions: relatedQuestions("faq-inscription-comment", 2).concat(["Voir les formations disponibles"]).slice(0, 3),
        sources: faqExtras("faq-inscription-comment").sources.concat([{ title: "Agenda", url: "agenda.html" }]),
        meta: { intent: "signup", faqId: "faq-inscription-comment" }
      };
    }

    /* 9b) Question générale couverte par le Centre d'aide (moteur partagé, seuil de confiance) */
    if (!mentioned) {
      var hit = faqLookup(rawMessage, true);
      if (hit) return faqResponse(hit.top.item, hit);
    }

    /* 10) Recherche générale dans la base (pages, FAQ, contact…) */
    var results = Retrieval.search(rawMessage, { limit: 3, types: ["formation", "page", "contact"] });
    if (results.length) {
      var top = results[0].entry;
      if (top.type === "contact") {
        return {
          message: "Voici comment joindre Wisy Safety :",
          cards: [contactCard()],
          sources: [{ title: "Contact", url: C.contactUrl }],
          meta: { intent: "contact" }
        };
      }
      if (top.type === "page") {
        return {
          message: "La page « " + top.title + " » devrait vous aider : " + (top.content || ""),
          cards: [navigationCard(top)],
          suggestions: ["Voir les formations disponibles", "Contacter Wisy Safety"],
          sources: [{ title: top.title, url: top.url }],
          meta: { intent: "navigation" }
        };
      }
      if (top.type === "formation") {
        return {
          message: "Cette formation correspond peut-être à votre recherche : « " + top.title + " ». " + top.description,
          cards: [trainingCard(top)],
          suggestions: ["Comment m’inscrire ?", "Voir d’autres formations"],
          sources: [{ title: top.title, url: top.url }],
          meta: { intent: "formation_detail" }
        };
      }
    }

    /* 10a) Article : uniquement sur une correspondance FORTE (au moins deux mots du titre / des mots-clés),
       jamais sur un mot courant (« comment ») — voir knowledge.js. */
    var arts = Retrieval.search(rawMessage, { limit: 1, types: ["article"], minScore: 8 });
    if (arts.length && arts[0].strong >= 2) {
      var art = arts[0].entry;
      return {
        message: "L’article « " + art.title + " » peut vous aider : " + (art.content || ""),
        cards: [navigationCard(art)],
        suggestions: ["Voir les formations disponibles", "Contacter Wisy Safety"],
        sources: [{ title: art.title, url: art.url }],
        meta: { intent: "article" }
      };
    }

    /* 10b) Dernière chance avant d'avouer : correspondance FAQ de confiance moyenne */
    if (!mentioned) {
      var soft = faqLookup(rawMessage, false);
      if (soft) return faqResponse(soft.top.item, soft);
    }

    /* 11) Aucune information trouvée — honnêteté + contact + pistes */
    return {
      message: "Je n’ai pas encore suffisamment d’informations pour répondre précisément à cette question. Vous pouvez contacter l’équipe Wisy Safety pour obtenir une réponse personnalisée.",
      cards: [contactCard()],
      suggestions: starterQuestions(3).length ? starterQuestions(3) : ["Voir les formations disponibles", "Comment se déroule une formation ?"],
      meta: { intent: "not_found" }
    };
  }

  return {
    welcome: welcome,
    respond: respond,
    trainingCard: trainingCard,
    navigationCard: navigationCard,
    contactCard: contactCard
  };
});
