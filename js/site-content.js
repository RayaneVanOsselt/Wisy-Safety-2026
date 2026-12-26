/* =========================================================================
   WISY SAFETY — Registre du contenu public (SOURCE UNIQUE des pages, catégories
   et formations)
   -------------------------------------------------------------------------
   Ce fichier décrit, UNE SEULE FOIS, ce que le site propose : ses pages, ses
   catégories, ses six formations et son SERVICE d'accompagnement d'entreprise
   « VCA Entreprise » (route, ancre, clés i18n, mots-clés, faits de fiche). Il alimente :

     1. la recherche du site            (js/search.js)
     2. l'assistant Wisy                (js/assistant/knowledge.js, validation.js)
     3. le sitemap et les balises SEO   (scripts/build-seo.js → sitemap.xml + <head>)
     4. la copie serveur de l'assistant (scripts/sync-edge.js → site.generated.ts)
     5. les tests de cohérence          (tests/site-content.test.js)

   Ajouter / modifier une formation ou une page = éditer CE fichier (+ ses
   textes i18n), puis lancer `node scripts/build-seo.js && node scripts/sync-edge.js`.
   Les tests échouent si l'une des copies générées est obsolète.

   Ce qui n'est PAS ici (sources uniques distinctes, volontairement) :
     • coordonnées, horaires             → js/faq-data.js  (FAQ.CONTACT)
     • prix, durée, langues, format de la formation à page dédiée
                                         → js/trainings-data.js
     • prix du parcours d'inscription    → js/registration-data.js
     • questions / réponses              → js/faq-data.js

   VÉRACITÉ — aucune donnée inventée : titres, durées, niveaux et descriptions
   reprennent mot pour mot ceux de formations.html / des clés i18n existantes.

   Module « dual-mode » : `window.WisySite` dans le navigateur ET `module.exports`
   sous Node (tests, générateurs) — aucune dépendance, aucun build.
   Dépend de `window.WisyTrainings` (js/trainings-data.js), à charger AVANT.
   ========================================================================= */
(function (root, factory) {
  "use strict";
  var isNode = (typeof module === "object" && module.exports);
  var Trainings = isNode ? require("./trainings-data.js") : root.WisyTrainings;
  var api = factory(Trainings);
  if (isNode) module.exports = api;
  root.WisySite = api;
})(typeof self !== "undefined" ? self : this, function (Trainings) {
  "use strict";

  /* Domaine canonique de production : https://wisysafety.be SANS « www » — c'est l'adresse servie par GitHub Pages
     (fichier CNAME) ; www.wisysafety.be et rayanevanosselt.github.io/Wisy-Safety-2026 y redirigent en 301 (vérifié le
     23/10/2026). Une URL canonique doit répondre 200, jamais être une redirection. */
  var ORIGIN = "https://wisysafety.be";
  var SITE_NAME = "Wisy Safety";
  var VERIFIED_AT = "2026-09-20";

  /* ---------------------------------------------------------------------
     Catégories — l'ordre est celui de l'affichage (filtres, recherche).
     labelKey : clé i18n de la recherche ; filterKey : clé des filtres de formations.html.
     --------------------------------------------------------------------- */
  var CATEGORIES = [
    { id: "securite",   label: "Sécurité",         labelKey: "search.cat_securite",   filterKey: "fo.filter_securite" },
    { id: "secours",    label: "Premiers secours", labelKey: "search.cat_secours",    filterKey: "fo.filter_secours" },
    { id: "technique",  label: "Technique",        labelKey: "search.cat_technique",  filterKey: "fo.filter_technique" },
    { id: "management", label: "Management",       labelKey: "search.cat_management", filterKey: "fo.filter_management" }
  ];

  /* ---------------------------------------------------------------------
     Formations
       url        fiche : ancre du catalogue (formations.html#id) ou page dédiée
       signupUrl  bouton « S'inscrire » : l'agenda filtré sur la formation quand elle a des sessions publiées
                  (agenda.html?formation=…#sessions-a-venir, décision du 07/12/2026), sinon l'inscription pré-remplie
       registrationId  identifiant dans js/registration-data.js (catalogue de prix)
       titleKey / taglineKey / descKey : clés i18n (titre · accroche courte · description)
       keywords   mots-clés de recherche et de l'assistant (sans accents, minuscules)
     --------------------------------------------------------------------- */
  var CATALOGUE = [
    /* VCA Base : page dédiée formation-vca-base.html — construite depuis le registre js/trainings-data.js
       (voir plus bas), comme la nacelle et le BEPS. */
    { id: "vca-base", fromTrainings: true },
    /* VCA Ligne hiérarchique, Diisocyanates, Fibre optique : pages dédiées « fiche » (2026-10-01), faits du registre
       js/trainings-data.js — prix, durée et format NON confirmés : absents (jamais affichés ni affirmés). */
    { id: "vca-hierarchique", fromTrainings: true },
    /* BA4 et BA5 : page commune (2026-12-25), faits du registre ; les sessions BA4 gardent leur nom propre (INSCRIPTION_ONLY). */
    { id: "ba4-ba5", fromTrainings: true },
    { id: "diisocyanates", fromTrainings: true },
    /* Conseiller en prévention niveau III (CP3) : page dédiée (2026-11-19), faits du registre — prix, durée exacte non confirmés. */
    { id: "conseiller-prevention", fromTrainings: true },
    /* Nacelles élévatrices : construite depuis le registre js/trainings-data.js (voir plus bas). */
    { id: "nacelle", fromTrainings: true },
    { id: "fibre-optique", fromTrainings: true },
    /* BEPS — Premier secours : construite depuis le registre js/trainings-data.js (voir plus bas),
       comme la nacelle. Page dédiée formation-beps-premiers-secours.html. */
    { id: "beps", fromTrainings: true }
  ];

  /* Formation à page dédiée : TOUS ses faits viennent du registre js/trainings-data.js
     (aucun n'est recopié ici). Sans registre chargé, l'entrée est simplement omise. */
  function fromTrainings(T) {
    var langs = T.languageLabels ? T.languageLabels.slice() : null;
    var e = {
      id: T.id, registrationId: T.registrationId, category: T.category,
      title: T.title, fullTitle: T.fullTitle,
      titleKey: T.titleKey, fullTitleKey: T.fullTitleKey, taglineKey: T.taglineKey || "dd." + T.id.replace(/-/g, "_") + "_desc", summaryKey: T.summaryKey, descKey: T.summaryKey,
      url: T.url, signupUrl: T.signupUrl,
      duration: T.durationDays != null ? Trainings.formatDuration(T.durationDays) : Trainings.formatDurationHours(T.durationHours),   /* null = non confirmée */
      level: T.level || "Spécialisée",
      description: T.summary, objective: T.objective,
      priceLabel: Trainings.formatPrice(T.price),
      format: T.formatLabel, audience: T.audience.slice(),
      features: T.features ? T.features.slice() : [T.formatLabel, "Approche orientée sécurité"].concat(T.exam && T.exam.included ? ["Examen inclus"] : [], langs ? [langs.join(", ")] : []),
      /* Mots-clés bruts (avec « formation nacelle », « securite nacelle »…) : utiles à la recherche du
         site, qui traite les mots génériques à part. `keywords` (assistant) n'en garde que les
         termes discriminants — voir GENERIC_KEYWORD. */
      searchKeywords: T.keywords.concat(T.searchExtra || []),
      keywords: T.keywords.filter(function (k) { return !GENERIC_KEYWORD.test(k); }),
      thumb: T.images.thumb, image: T.images.card, imageAlt: T.imageAlt,
      factKeys: T.factKeys ? T.factKeys.slice() : ["dur", "fmt", langs ? "langs" : (T.exam && T.exam.included ? "exam" : null)].filter(Boolean)
        .map(function (k) { return "dd." + T.id.replace(/-/g, "_") + "_" + k; }),
      dedicatedPage: true
    };
    /* Champs FACULTATIFS : absents = jamais affichés ni affirmés (langues non confirmées, pas de sous-types,
       pas de liste d'interdits) — un tableau vide serait « vrai » côté assistant, on ne pose donc rien. */
    if (langs) { e.languages = langs; }
    if (T.types && T.types.length) { e.subtypes = T.types.map(function (t) { return t.name; }); }
    if (T.unconfirmed) { e.unconfirmed = T.unconfirmed.slice(); }
    if (T.unconfirmedClaims) { e.unconfirmedClaims = T.unconfirmedClaims.slice(); }
    if (T.price) { e.price = T.price; }                                   /* prix non confirmé / retiré (null) : champ absent, jamais affirmé */
    if (T.pricePending === true && !T.price) { e.pricePending = true; }   /* tarif retiré en attendant sa publication : « En cours de préparation » */
    if (T.priceUnit) { e.priceUnit = T.priceUnit; }
    if (T.venue) { e.venue = T.venue; }
    if (T.durationNote) { e.durationNote = T.durationNote; }              /* page à plusieurs niveaux : une durée par niveau (assistant) */
    if (T.sessionIds) { e.sessionIds = T.sessionIds.slice(); }            /* sessions de l'agenda rattachées à cette page (BA4 → « ba4-ba5 ») */
    if (T.exam) { e.exam = { included: T.exam.included === true }; }
    if (T.certification) { e.certification = T.certification; }
    if (T.official) {
      var O = T.official, src = O.sources || {}, main = src.besacc || src.eurlex;
      e.official = { verifiedAt: O.verifiedAt, exam: O.exam, diplomaValidityYears: O.diplomaValidityYears, worksiteTrainingMinHours: O.worksiteTrainingMinHours };
      /* Fiches 2026-10-01 : libellé du diplôme, cadre légal, source officielle principale (citée par l'assistant). */
      ["diplomaLabel", "regulation", "appliesFrom", "thresholdPercentWeight", "renewalYears", "belgianOel"].forEach(function (k) { if (O[k] != null) e.official[k] = O[k]; });
      if (main) e.official.sourceUrl = typeof main === "string" ? main : main.fr;
    }
    return e;
  }
  /* Mots trop génériques pour discriminer UNE formation (« une formation », « sécurité », « prix ») :
     les garder ferait matcher n'importe quelle demande sur cette formation (« Quel est le tarif ? » ne
     désigne pas la VCA Base). */
  var GENERIC_KEYWORD = /\b(formations?|securite|prix|tarifs?)\b/;

  /* ---------------------------------------------------------------------
     Services — accompagnement d'ENTREPRISE (« VCA Entreprise »). Ni une « formation » (pas de durée, pas d'examen : ne jamais la
     confondre avec la VCA Base) ni une page ordinaire : une page dédiée + un produit du parcours d'inscription + un groupe propre
     dans la recherche + un type propre pour l'assistant. TOUS ses faits viennent de js/trainings-data.js (`vcaEntreprise`) ;
     sans registre chargé, la liste est simplement vide.
     --------------------------------------------------------------------- */
  function fromService(S) {
    var off = S.official || {};
    return {
      id: S.id, kind: "service", registrationId: S.registrationId,
      title: S.title, fullTitle: S.fullTitle,
      titleKey: S.titleKey, fullTitleKey: S.fullTitleKey, taglineKey: S.taglineKey, summaryKey: S.summaryKey, descKey: S.summaryKey,
      url: S.url, signupUrl: S.signupUrl, contactUrl: S.contactUrl,
      description: S.summary, objective: S.objective,
      price: S.price, priceLabel: Trainings.formatPrice(S.price), priceUnit: S.priceUnit, priceIndicative: S.priceIndicative === true,
      pricePending: S.pricePending === true && !S.price,
      audience: S.audience.slice(), sectors: S.sectors.slice(),
      levels: S.levels.map(function (l) { return l.label; }),
      searchKeywords: S.keywords.concat(S.searchExtra || []),
      keywords: S.keywords.filter(function (k) { return !GENERIC_KEYWORD.test(k); }),
      thumb: S.images.thumb, image: S.images.poster, imageAlt: S.imageAlt,
      official: { verifiedAt: off.verifiedAt, certificateValidityYears: off.certificateValidityYears, followUpAudit: off.followUpAudit, issuedBy: off.issuedBy },
      schedule: S.schedule ? { monthsAppliedBeforeAudit: S.schedule.monthsAppliedBeforeAudit, monthsToCorrect: S.schedule.monthsToCorrect } : null,
      unconfirmedClaims: S.unconfirmedClaims.slice(),
      dedicatedPage: true
    };
  }

  /* ---------------------------------------------------------------------
     Pages publiques (l'ordre = celui de la recherche et du plan du site)
     --------------------------------------------------------------------- */
  var PAGES = [
    {
      id: "home", url: "index.html", title: "Accueil", titleKey: "search.page_home_t", descKey: "search.page_home_d",
      content: "Page d'accueil de Wisy Safety, centre de formation à la sécurité.",
      keywords: ["accueil", "home", "start", "startseite", "acasa", "presentation", "wisy"]
    },
    {
      id: "formations", url: "formations.html", title: "Formations", titleKey: "search.page_formations_t", descKey: "search.page_formations_d",
      content: "Catalogue complet des formations Wisy Safety : sécurité, secours, technique et management.",
      keywords: ["formations", "catalogue", "courses", "cours", "liste", "offre", "opleidingen", "schulungen", "corsi"]
    },
    {
      id: "avis", url: "avis.html", title: "Avis clients", titleKey: "search.page_avis_t", descKey: "search.page_avis_d",
      content: "Avis et témoignages des participants aux formations Wisy Safety.",
      keywords: ["avis", "reviews", "temoignages", "feedback", "opinions", "retours", "satisfaction", "bewertungen", "recensioni"]
    },
    {
      id: "contact", url: "contact.html", title: "Contact", titleKey: "search.page_contact_t", descKey: "search.page_contact_d",
      content: "Coordonnées de Wisy Safety : téléphone, e-mail, adresse à Anderlecht et formulaire de contact.",
      keywords: ["contact", "adresse", "telephone", "email", "coordonnees", "joindre", "kontakt"]
    },
    {
      id: "inscription", url: "inscription.html", title: "Inscription", titleKey: "search.page_inscription_t", descKey: "search.page_inscription_d",
      content: "Formulaire d'inscription en ligne aux formations Wisy Safety.",
      keywords: ["inscription", "inscrire", "register", "registration", "enroll", "signup", "s'inscrire", "reserver", "anmeldung", "iscrizione"]
    },
    {
      id: "faq", url: "faq.html", title: "Centre d'aide", titleKey: "search.page_faq_t", descKey: "search.page_faq_d",
      content: "Centre d'aide Wisy Safety : questions fréquentes sur les formations, l'inscription, les tarifs et les attestations.",
      keywords: ["aide", "centre", "faq", "questions", "centre d'aide", "help", "helpcentrum", "hulp", "hilfe", "aiuto", "ajutor", "assistance", "support"]
    },
    {
      id: "agenda", url: "agenda.html", title: "Agenda des formations", titleKey: "search.page_agenda_t", descKey: "search.page_agenda_d",
      content: "Agenda des formations Wisy Safety : la liste des sessions publiées, avec leurs horaires et leurs disponibilités. Une session y apparaît dès qu'elle est confirmée ; sans session publiée, la page renvoie vers l'équipe pour connaître les prochaines disponibilités.",
      keywords: ["agenda", "calendrier", "dates", "date", "sessions", "session", "prochaines", "prochaine", "horaires", "planning", "quand", "disponibilites", "calendar", "schedule", "upcoming", "termine", "kalender", "calendario", "urnik", "program", "datum"]
    },
    /* Articles « Conseils & ressources VCA » (refonte VCA Base, 2026-09-26) — `kind: "article"` : la recherche
       les range dans le groupe « Articles ». Sources officielles citées dans chaque article. */
    {
      id: "article-vca-cout", kind: "article", published: "2026-09-26", modified: "2026-09-26", url: "article-vca-cout-financement.html", title: "Combien coûte une formation VCA et qui peut la financer ?",
      titleKey: "search.page_art_cost_t", descKey: "search.page_art_cost_d",
      content: "Article : ce qu'il faut vérifier avant de comparer le prix d'une formation VCA, et où se renseigner sur les aides possibles en Belgique (employeur, Constructiv, Actiris, Bruxelles Formation). Tarif Wisy Safety : en cours de préparation (examen inclus).",
      keywords: ["cout", "prix", "tarif", "combien", "financement", "financer", "aide", "aides", "subvention", "prise en charge", "employeur", "constructiv", "actiris", "bruxelles formation", "demandeur d'emploi", "vca", "article", "conseil", "kosten", "financiering", "cost", "funding"]
    },
    {
      id: "article-vca-examen", kind: "article", published: "2026-09-26", modified: "2026-09-26", url: "article-vca-erreurs-examen.html", title: "Les erreurs fréquentes à l'examen VCA et comment les éviter",
      titleKey: "search.page_art_exam_t", descKey: "search.page_art_exam_d",
      content: "Article : le format officiel de l'examen VCA Base (40 questions, 60 minutes, 64,5 % pour réussir) et les pièges à éviter pour le préparer sereinement.",
      keywords: ["examen", "erreurs", "erreur", "reussir", "echec", "piege", "pieges", "preparer", "preparation", "conseils", "stress", "temps", "questions", "64,5", "vca", "article", "exam", "fouten", "examen vca"]
    },
    /* Articles des pages « fiche » (2026-10-01) : lus en modale sur leur page de formation (#article-<slug>) ; les 2 articles
       fibre ont aussi leur propre page (URL canonique, reprise de l'ancien site). Faits sourcés : docs/content-sources.md. */
    { id: "article-vlh-communication", kind: "article", published: "2026-10-01", url: "formation-vca-ligne-hierarchique.html#article-communication-hierarchique",
      title: "Communication hiérarchique : faire passer les messages sécurité", titleKey: "search.art_vlh1_t", descKey: "search.art_vlh1_d",
      content: "Conseils de l'équipe pédagogique pour les encadrants : message clair, cohérent et répété, outils (briefings, causeries, retours d'expérience), rôle du responsable.",
      keywords: ["communication", "briefing", "causerie", "message securite", "encadrant", "manager", "ligne hierarchique", "vca"] },
    { id: "article-vlh-erreurs", kind: "article", published: "2026-10-01", url: "formation-vca-ligne-hierarchique.html#article-erreurs-hierarchie",
      title: "Les erreurs fréquentes de la hiérarchie en matière de sécurité", titleKey: "search.art_vlh2_t", descKey: "search.art_vlh2_d",
      content: "Conseils de l'équipe pédagogique : manque d'exemplarité, communication inefficace, facteur humain sous-estimé, écoute du terrain, pilotage, production avant sécurité.",
      keywords: ["erreurs", "exemplarite", "encadrement", "hierarchie", "chef d'equipe", "prevention", "vca"] },
    { id: "article-vlh-culture", kind: "article", published: "2026-10-01", url: "formation-vca-ligne-hierarchique.html#article-culture-securite",
      title: "Ligne hiérarchique et culture sécurité : le rôle de l'encadrement", titleKey: "search.art_vlh3_t", descKey: "search.art_vlh3_d",
      content: "Conseils de l'équipe pédagogique : rôle de la ligne hiérarchique, piliers d'une culture sécurité, leviers de l'encadrement.",
      keywords: ["culture securite", "leadership", "encadrement", "ligne hierarchique", "vca"] },
    { id: "article-dii-definition", kind: "article", published: "2026-10-01", url: "formation-diisocyanates.html#article-diisocyanates-definition",
      title: "Les diisocyanates : définition, familles et dangers", titleKey: "search.art_dii1_t", descKey: "search.art_dii1_d",
      content: "Article sourcé : définition (règlement REACH, annexe XVII, entrée 74), MDI, TDI, HDI, IPDI, NDI, sensibilisants respiratoires et cutanés de catégorie 1, asthme professionnel.",
      keywords: ["diisocyanates", "isocyanate", "mdi", "tdi", "hdi", "ipdi", "ndi", "polyurethane", "asthme professionnel", "sensibilisant", "definition"] },
    { id: "article-dii-reglementation", kind: "article", published: "2026-10-01", url: "formation-diisocyanates.html#article-diisocyanates-reglementation",
      title: "Le règlement (UE) 2020/1149, point par point", titleKey: "search.art_dii2_t", descKey: "search.art_dii2_d",
      content: "Article sourcé : calendrier (24 février 2022, 24 août 2023), personnes visées, obligations de l'employeur, trois niveaux de formation, renouvellement au moins tous les cinq ans, valeurs limites belges.",
      keywords: ["reglement 2020/1149", "reach", "obligation", "formation obligatoire", "24 aout 2023", "employeur", "amende", "diisocyanates", "reglementation"] },
    { id: "article-dii-substances", kind: "article", published: "2026-10-01", url: "formation-diisocyanates.html#article-substances-dangereuses",
      title: "Autres substances dangereuses : les repères officiels", titleKey: "search.art_dii3_t", descKey: "search.art_dii3_d",
      content: "Article sourcé : amiante (directive 1999/77/CE), silice cristalline alvéolaire et chrome VI (directive (UE) 2017/2398), formaldéhyde (directive (UE) 2019/983), comparés aux diisocyanates.",
      keywords: ["amiante", "silice", "silice cristalline", "chrome vi", "chrome 6", "formaldehyde", "cancerigene", "substances dangereuses", "produits dangereux"] },
    { id: "article-fibre-parcours", kind: "article", published: "2026-10-01", url: "article-fibre-parcours-professionnels.html",
      title: "Les parcours professionnels dans la fibre optique : du technicien à l'ingénieur réseau", titleKey: "search.art_fib1_t", descKey: "search.art_fib1_d",
      content: "Article : niveaux de postes (technicien, chef d'équipe, ingénieur réseau), compétences, exemples de certifications (CFOT de la FOA, CCNA de Cisco).",
      keywords: ["metier fibre", "technicien fibre", "ingenieur reseau", "carriere", "parcours", "cfot", "ccna", "certification fibre", "fibre optique"] },
    { id: "article-fibre-expert", kind: "article", published: "2026-10-01", url: "article-fibre-devenir-expert.html",
      title: "Devenir expert en fibre optique : compétences techniques et outils", titleKey: "search.art_fib2_t", descKey: "search.art_fib2_d",
      content: "Article sourcé : fibre monomode et multimode, recommandations UIT-T G.652 et G.657, OM3 et OM4, pertes typiques (connecteur, épissure), microscope, photomètre, VFL, OTDR.",
      keywords: ["otdr", "epissure", "soudure", "monomode", "multimode", "g.652", "g.657", "om3", "om4", "budget optique", "vfl", "expert fibre", "fibre optique"] },
    /* Articles écrits en FRANÇAIS uniquement (2026-12-26, décision 86) : ils répondent aux recherches Google relevées dans la Search Console.
       Titre et résumé traduits pour la recherche du site ; le corps reste en français (note affichée dans les autres langues). */
    { id: "article-vca-definition", kind: "article", published: "2026-12-26", url: "article-cest-quoi-le-vca.html",
      title: "C'est quoi le VCA ? Signification, diplôme et certificat", titleKey: "search.page_art_vca_t", descKey: "search.page_art_vca_d",
      content: "Article : signification du sigle VCA (Veiligheid, Gezondheid en Milieu Checklist Aannemers), différence entre VCA de base (B-VCA), VCA ligne hiérarchique (VOL-VCA) et VCA entreprise, situations où il est demandé, comment obtenir le diplôme.",
      keywords: ["vca signification", "vca definition", "b-vca", "sigle vca", "vca betekenis", "vca meaning"] },
    { id: "article-beps-definition", kind: "article", published: "2026-12-26", url: "article-cest-quoi-le-beps.html",
      title: "C'est quoi le BEPS ? Contenu, durée et valeur du brevet", titleKey: "search.page_art_beps_t", descKey: "search.page_art_beps_d",
      content: "Article : le Brevet Européen des Premiers Secours de la Croix-Rouge de Belgique, sa durée, son contenu, sa validité, et la différence avec le secouriste en entreprise prévu par le Code du bien-être au travail.",
      keywords: ["beps signification", "beps definition", "brevet europeen", "beps ou secouriste", "secouriste en entreprise"] },
    { id: "article-harnais-nacelle", kind: "article", published: "2026-12-26", url: "article-harnais-nacelle-obligatoire.html",
      title: "Harnais en nacelle : est-il obligatoire ?", titleKey: "search.page_art_har_t", descKey: "search.page_art_har_d",
      content: "Article : harnais en nacelle à bras et en nacelle ciseaux, recommandation de la fédération IPAF, principes du Code belge du bien-être au travail, bonne façon de s'attacher.",
      keywords: ["harnais nacelle", "harnais ciseaux", "longe", "point d'ancrage", "effet catapulte", "harnas hoogwerker"] },
    { id: "article-devenir-cp3", kind: "article", published: "2026-12-26", url: "article-devenir-conseiller-prevention-niveau-3.html",
      title: "Comment devenir conseiller en prévention niveau 3 ?", titleKey: "search.page_art_cp3_t", descKey: "search.page_art_cp3_d",
      content: "Article : quand le niveau 3 suffit selon le groupe de l'entreprise (A, B, C ou D), étapes, cours de base d'au moins 40 heures, attestation de participation, recyclage annuel et accès au niveau 2.",
      keywords: ["devenir conseiller en prevention", "devenir cp3", "conditions conseiller en prevention", "acces au niveau 2"] },
    {
      id: "peb", url: "peb-wallonie-bruxelles.html", title: "Devenez certificateur PEB", titleKey: "search.page_peb_t", descKey: "search.page_peb_d",
      content: "Devenir certificateur PEB (performance énergétique des bâtiments) en Wallonie ou à Bruxelles : conditions d'accès, formation réglementaire, examen, demande d'agrément et sessions. Les deux Régions ont des procédures et des autorités distinctes : un agrément wallon ou bruxellois ne permet d'exercer que dans sa propre Région. Tarif de la formation Wisy Safety communiqué sur demande.",
      keywords: ["peb", "certificateur peb", "certificateur peb bruxelles", "certificateur peb wallonie", "formation peb", "formation peb bruxelles", "formation peb wallonie", "formation certificateur peb", "performance energetique des batiments", "performance energetique batiment", "agrement peb", "agrement certificateur peb", "examen peb", "examen certificateur peb", "prix peb", "prix formation peb", "tarif peb", "devenir certificateur", "devenir certificateur peb", "spw energie", "bruxelles environnement", "epb", "certificateur epb", "energieprestatie", "energy performance certificate"]
    },
    /* Conseiller en prévention CP1 / CP2 / CP3 : page d'orientation (2026-12-25). CP3 = formation du registre (sa propre page) ; CP2 et CP1
       « sur demande », jamais présentés comme des cours agréés de Wisy Safety (décision du 25/12/2026, docs/decisions.md). */
    {
      id: "conseiller-prevention-niveaux", url: "formations-conseiller-prevention.html", title: "Conseiller en prévention CP1, CP2, CP3", titleKey: "search.page_cpn_t", descKey: "search.page_cpn_d",
      content: "Les trois niveaux de conseiller en prévention en Belgique. CP3 (niveau III) : cours de base, 40 heures minimum, pour les entreprises de moins de 200 travailleurs ; sessions ouvertes à l'inscription. CP2 (niveau II, 210 heures minimum) et CP1 (niveau I, 400 heures minimum) : formations complémentaires, sur demande ; le cours doit être agréé par le ministre de l'Emploi. La page aide à trouver le niveau exigé selon la taille de l'entreprise (groupes A, B, C et D).",
      keywords: ["cp1", "cp 1", "cp2", "cp 2", "cp1 cp2 cp3", "niveau 1", "niveau 2", "niveau i", "niveau ii", "conseiller en prevention niveau 1", "conseiller en prevention niveau 2", "formation cp1", "formation cp2", "formation complementaire", "groupe a", "groupe b", "quel niveau conseiller en prevention", "preventieadviseur niveau 1", "preventieadviseur niveau 2"]
    },
    {
      id: "accompagnement-securite", url: "accompagnement-securite.html", title: "Accompagnement en sécurité", titleKey: "search.page_acc_t", descKey: "search.page_acc_d",
      content: "Accompagnement en sécurité des entreprises à Bruxelles et en Wallonie par un conseiller en prévention : formation de votre conseiller (CP3), appui à la politique de prévention, état des lieux avec visite, rapport écrit et plan d'action, coordination de vos chantiers. Premier échange sans engagement, sur devis. L'accompagnement ne remplace ni le service interne ni le service externe de prévention.",
      keywords: ["accompagnement", "accompagnement securite", "accompagnement en securite", "accompagnement entreprise", "conseil en securite", "conseil en prevention", "plan d'action", "etat des lieux", "politique de prevention", "analyse des risques", "plan global de prevention", "audit de securite", "consultant securite"]
    },
    {
      id: "coordination", url: "coordination.html", title: "WiSy Coordination", titleKey: "search.page_coordination_t", descKey: "search.page_coordination_d",
      content: "Coordination sécurité-santé de chantier (niveaux A et B) : plan de sécurité et de santé (PSS), coordination des intervenants, visites de chantier, dossier d'intervention ultérieure (DIU), conseil en prévention et accompagnement réglementaire pour maîtres d'ouvrage, architectes et entreprises. Cadre légal belge : loi du 4 août 1996 relative au bien-être des travailleurs et arrêté royal du 25 janvier 2001 concernant les chantiers temporaires ou mobiles.",
      keywords: ["coordination", "coordination securite sante", "coordination securite", "coordinateur", "coordinateur securite sante", "coordinateur securite", "coordinateur chantier", "coordinateur niveau a", "coordinateur niveau b", "niveau a", "niveau b", "pss", "plan de securite et de sante", "diu", "dossier d'intervention ulterieure", "conseiller en prevention", "audit securite", "chantier temporaire", "chantier mobile", "chantier temporaire ou mobile", "maitre d'ouvrage", "bien etre au travail", "wisy coordination", "demander une coordination", "securite chantier"]
    },
    /* Vérification des certificats (registre Google Sheets, google-sheets/certificats.gs) : la recherche et l'assistant ORIENTENT vers
       la page ; ils ne consultent jamais le registre eux-mêmes (données personnelles). Guide : docs/README-CERTIFICATS.md. */
    {
      id: "certificats", url: "certificats.html", title: "Vérification des certificats", titleKey: "search.page_cert_t", descKey: "search.page_cert_d",
      content: "Vérification en ligne d'un certificat de formation délivré par Wisy Safety : on saisit le nom de famille et la date de naissance du titulaire, et le registre indique aussitôt si le certificat est valide, expiré ou annulé, avec la formation suivie, le numéro du certificat et ses dates. La recherche est exacte et la date de naissance n'est jamais affichée. Certificat introuvable, information à corriger ou confirmation écrite : contacter l'équipe Wisy Safety.",
      keywords: ["certificat", "certificats", "verifier certificat", "verifier un certificat", "verifier mon certificat", "verification certificat", "verification des certificats", "validite certificat", "validite du certificat", "certificat valide", "certificat expire", "certificat revoque", "authenticite", "faux certificat", "registre des certificats", "numero de certificat", "retrouver mon certificat", "verifier une attestation", "verifier un diplome", "controler un certificat", "verify certificate", "certificate verification", "certificate check", "certificaat controleren", "certificaat verificatie", "zertifikat prufen", "verifica certificato", "verificare certificat"]
    },
    {
      id: "mentions-legales", url: "mentions-legales.html", title: "Mentions légales", titleKey: "search.page_mentions_t", descKey: "search.page_mentions_d",
      content: "Mentions légales de Wisy Safety ASBL : éditeur et responsable de publication, coordonnées, numéro d'entreprise et numéro de TVA, propriété intellectuelle, protection des données (RGPD), cookies et droit applicable.",
      /* RGPD, cookies et conditions d'utilisation ont leurs propres pages (ci-dessous) : l'assistant et la recherche y envoient. */
      keywords: ["mentions legales", "mentions legales wisy safety", "informations legales", "editeur du site", "responsable de publication", "numero d'entreprise", "numero bce", "numero de tva", "propriete intellectuelle", "droit applicable", "wisy safety asbl"]
    },
    {
      id: "politique-confidentialite", url: "politique-de-confidentialite.html", title: "Politique de confidentialité", titleKey: "search.page_privacy_t", descKey: "search.page_privacy_d",
      content: "Politique de confidentialité de Wisy Safety ASBL, rédigée à partir du fonctionnement réel du site : données traitées par les formulaires (contact, demande de coordination, test d'éligibilité PEB, avis clients), bases juridiques, prestataires techniques (EmailJS, Supabase, jsDelivr, Google Maps uniquement après consentement), transferts hors UE, durées de conservation, cookies et stockage du navigateur (inventaire complet, visible et effaçable sur votre appareil), droits RGPD (accès, rectification, effacement, limitation, portabilité, opposition, retrait du consentement) avec un modèle de demande prêt à envoyer, et réclamation auprès de l'Autorité de protection des données. Les questions posées à l'Assistant Wisy et les recherches sont traitées dans le navigateur et ne sont pas transmises.",
      /* Mots-clés volontairement SANS mots courants du métier (« vie », « accès », « protection », « local », « plainte »…) :
         l'assistant compte chaque mot d'un mot-clé — « vie privée » faisait répondre cette page à « Quel est le sens de la vie ? ». */
      keywords: ["politique de confidentialite", "confidentialite", "privee", "donnees personnelles", "rgpd", "gdpr", "cookies", "cookie", "traceurs", "droits rgpd", "supprimer mes donnees", "effacer mes donnees", "rectification", "portabilite", "consentement", "dpo", "apd", "sous-traitants", "privacy", "privacybeleid", "datenschutz"]
    },
    {
      id: "conditions-utilisation", url: "conditions-generales-utilisation.html", title: "Conditions générales d'utilisation", titleKey: "search.page_terms_t", descKey: "search.page_terms_d",
      content: "Conditions générales d'utilisation (CGU) du site Wisy Safety : accès gratuit sans compte, informations publiées à titre général, outils interactifs (recherche, Assistant Wisy, test d'éligibilité PEB, guide du niveau VCA, parcours d'inscription) et leurs limites, règles de publication et de modération des avis clients, propriété intellectuelle, usages interdits, liens externes, responsabilité, droit belge. Les conditions d'achat d'une formation relèvent de conditions générales de vente distinctes, en préparation ; le paiement en ligne n'est pas encore disponible.",
      keywords: ["conditions generales d'utilisation", "conditions d'utilisation", "cgu", "moderation", "usages interdits", "terms of use", "gebruiksvoorwaarden", "nutzungsbedingungen"]
    }
  ];

  /* ---------------------------------------------------------------------
     Accès (toujours des COPIES : un consommateur ne peut pas corrompre le registre)
     --------------------------------------------------------------------- */
  function clone(o) {
    var c = {};
    Object.keys(o).forEach(function (k) { c[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; });
    return c;
  }
  function buildFormations() {
    return CATALOGUE.map(function (f) {
      if (f.fromTrainings) {
        var t = Trainings && Trainings.get ? Trainings.get(f.id) : null;
        return t ? fromTrainings(t) : null;
      }
      return clone(f);
    }).filter(Boolean);
  }
  var FORMATIONS = buildFormations();
  var SERVICES = (Trainings && Trainings.vcaEntreprise ? [Trainings.vcaEntreprise] : []).map(fromService);

  /* Formations de l'agenda sans fiche PROPRE (BA4, 27/11/2026) : hors formations() / recherche / sitemap ; formation(id) les trouve
     pour nommer leurs sessions. La BA4 partage la page « ba4-ba5 » du CATALOGUE avec la BA5. Durée : Wisy Safety. */
  var INSCRIPTION_ONLY = [
    { id: "ba4", registrationId: "ba4", title: "BA4 — Personne avertie", fullTitle: "Formation BA4 — personne avertie (risque électrique)",
      titleKey: "dd.ba4", fullTitleKey: "dd.ba4_full", url: "formation-ba4-ba5.html", signupUrl: "inscription.html?formation=ba4", inscriptionOnly: true,
      duration: "1 jour" }
  ];

  function categories() { return CATEGORIES.map(clone); }
  function category(id) { return CATEGORIES.filter(function (c) { return c.id === id; }).map(clone)[0] || null; }
  function formations() { return FORMATIONS.map(clone); }
  function formation(id) { return FORMATIONS.concat(INSCRIPTION_ONLY).filter(function (f) { return f.id === id; }).map(clone)[0] || null; }
  function inscriptionOnly() { return INSCRIPTION_ONLY.map(clone); }
  function formationsByCategory(cat) { return FORMATIONS.filter(function (f) { return f.category === cat; }).map(clone); }
  function services() { return SERVICES.map(clone); }
  function service(id) { return SERVICES.filter(function (x) { return x.id === id; }).map(clone)[0] || null; }
  /* Versions linguistiques INDEXABLES (HTML servi dans une autre langue : scripts/lang-pages.js) — sitemap et hreflang,
     jamais dans la recherche ni l'assistant (ils traduisent déjà la page source). */
  var ALTERNATES = [
    ["veiligheidsopleidingen.html", "nl", "formations.html"],
    ["vca-basis-opleiding.html", "nl", "formation-vca-base.html"],
    ["vca-training-brussels.html", "en", "formation-vca-base.html"],
    ["vca-schulung-bruessel.html", "de", "formation-vca-base.html"],
    ["corso-vca-bruxelles.html", "it", "formation-vca-base.html"],
    ["curs-vca-bruxelles.html", "ro", "formation-vca-base.html"],
    ["vca-obuchenie-bryuksel.html", "bg", "formation-vca-base.html"],
    ["vca-dawra-bruxelles.html", "ar", "formation-vca-base.html"],
    ["vol-vca-opleiding.html", "nl", "formation-vca-ligne-hierarchique.html"],
    ["vol-vca-training-brussels.html", "en", "formation-vca-ligne-hierarchique.html"],
    ["hoogwerker-opleiding.html", "nl", "formation-nacelles-elevatrices.html"],
    ["ba4-ba5-opleiding.html", "nl", "formation-ba4-ba5.html"],
    ["diisocyanaten-opleiding.html", "nl", "formation-diisocyanates.html"]
  ].map(function (a) { return { url: a[0], lang: a[1], of: a[2] }; });
  function alternates() { return ALTERNATES.map(clone); }
  function pages() { return PAGES.map(clone); }
  function page(id) { return PAGES.filter(function (p) { return p.id === id; }).map(clone)[0] || null; }

  /* Chemin (sans ancre ni requête) d'une URL interne. */
  function pathOf(url) { return String(url || "").split("#")[0].split("?")[0]; }

  /* Tous les chemins de pages HTML publiques : pages + pages dédiées de formation + pages de services.
     (Sert d'allow-list à l'assistant et de base au sitemap.) */
  function publicPaths() {
    var seen = {}, out = [];
    PAGES.map(function (p) { return pathOf(p.url); })               /* articles en modale : #article-… retiré */
      .concat(FORMATIONS.filter(function (f) { return f.dedicatedPage; }).map(function (f) { return pathOf(f.url); }))
      .concat(SERVICES.map(function (x) { return pathOf(x.url); }))
      .concat(ALTERNATES.map(function (x) { return x.url; }))
      .forEach(function (u) { if (!seen[u]) { seen[u] = 1; out.push(u); } });
    return out;
  }

  /* URL absolue canonique d'un chemin du site ; la page d'accueil est la racine « / ». */
  function absoluteUrl(path) {
    var p = String(path || "");
    return p === "index.html" || p === "" || p === "/" ? ORIGIN + "/" : ORIGIN + "/" + p.replace(/^\//, "");
  }

  return {
    ORIGIN: ORIGIN,
    SITE_NAME: SITE_NAME,
    VERIFIED_AT: VERIFIED_AT,
    categories: categories,
    category: category,
    formations: formations,
    formation: formation,
    inscriptionOnly: inscriptionOnly,
    formationsByCategory: formationsByCategory,
    services: services,
    service: service,
    pages: pages,
    page: page,
    publicPaths: publicPaths,
    alternates: alternates,
    absoluteUrl: absoluteUrl,
    pathOf: pathOf
  };
});
