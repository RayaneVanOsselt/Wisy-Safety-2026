/* =========================================================================
   WISY SAFETY — Données du parcours d'inscription (SOURCE UNIQUE)
   -------------------------------------------------------------------------
   Ce fichier centralise TOUTES les données métier de l'inscription :
   catalogue des formations, prix, catégories et configuration.
   Aucun prix ne doit être écrit en dur ailleurs dans le code.

   ► PAIEMENT (décision de Wisy Safety du 27/11/2026) : AUCUN paiement en ligne. Le participant règle sa formation
     SUR PLACE, LE JOUR DE LA FORMATION. Dans le parcours d'inscription, une formation sans tarif publié
     (priceCents:null) affiche donc « Paiement le jour de la formation » — jamais « Sur devis » ni « En cours de
     préparation ». Les drapeaux onQuote / pricePending restent ci-dessous pour les AUTRES pages (fiches, recherche).
   ► Prix stockés en CENTIMES (entiers) pour éviter toute erreur de virgule
     flottante (ex. : un tarif de 100,00 € s'écrirait 10000). Un tarif publié s'affiche « 100,00 € / participant »,
     toujours réglé le jour de la formation. Il se saisit dans js/trainings-data.js (registre central).
   ► Structure prête pour un remplacement par une API / un CMS : il suffira
     de fournir le même objet (mêmes clés) depuis le réseau, puis d'appeler
     window.WisyRegistration.setCatalogue(list).
   ► Libellés (name/description) localisés dans les 10 langues du site (fr, en, nl, af, ar, bg, de,
     ro, it, sl ; contrôle : scripts/check-i18n.js) ; repli sur le français si une langue manquait.
   ► image : visuel de la formation (fiche). alt = nom de la formation.

   SÉCURITÉ : ces données sont côté client à des fins d'AFFICHAGE uniquement. La feuille de réservation
   (google-sheets/reservations.gs) ne reçoit que des identifiants de formation et des nombres de places.
   ========================================================================= */
(function () {
  "use strict";

  var CONFIG = {
    storageKey: "wisy-registration-v1",   /* clé VERSIONNÉE (migrations futures) */
    schemaVersion: 1,
    locale: "fr-BE",
    currency: "EUR",
    /* TVA : VOLONTAIREMENT non définie — aucun taux appliqué arbitrairement.
       null => « à déterminer » ; 0.21 => activerait le calcul (à confirmer serveur). */
    vatRate: null,
    minQuantity: 1,
    maxQuantity: 99,
    /* Paiement en ligne SUPPRIMÉ (27/11/2026) : aucun prestataire, aucun bouton « payer ». Règlement sur place, le jour
       de la formation. L'étape 4 RÉSERVE les places (feuille Google) ou, à défaut, ENVOIE la demande par e-mail. */
    payment: {
      provider: null,
      ready: false,
      onSite: true
    }
  };

  /* VCA Base : 250 € TVAC par participant (communiqué le 07/12/2026). Formations « Nacelles élévatrices », BEPS et service
     VCA Entreprise : leurs tarifs ont été RETIRÉS du site (« En cours de préparation »). Leurs faits viennent du registre central js/trainings-data.js (chargé AVANT ce
     fichier) — une seule définition partagée avec la page dédiée, la recherche et l'assistant. Sans registre ou sans
     tarif : jamais de prix inventé. */
  /* VCA Ligne hiérarchique, Diisocyanates, Fibre optique : AUCUN tarif confirmé (l'ancien site se contredisait —
     docs/content-audit.md). Le registre central porte price: null → « Sur devis » tant que Wisy Safety n'a pas
     confirmé un tarif par écrit ; il suffira alors de le saisir dans js/trainings-data.js (une seule définition, reprise
     ici, sur la fiche, dans la recherche et par l'assistant). */
  function registryPriceCents(key) {
    var t = window.WisyTrainings && window.WisyTrainings[key];
    return (t && t.price && t.price.amountCents) || null;
  }
  /* Mention TVA du tarif publié : true = TVA comprise (TVAC), false = hors TVA (HTVA), null = non précisée (aucune mention). */
  function registryVatIncluded(key) {
    var t = window.WisyTrainings && window.WisyTrainings[key];
    return t && t.price && typeof t.price.vatIncluded === "boolean" ? t.price.vatIncluded : null;
  }
  /* Tarif retiré en attendant sa publication : « En cours de préparation » à la place du prix. */
  function registryPending(key) {
    var t = window.WisyTrainings && window.WisyTrainings[key];
    return !!(t && t.pricePending === true && !registryPriceCents(key));
  }

  /* Catégories — clé stable => libellé i18n (résolu dans registration.js) */
  var CATEGORIES = [
    { id: "certification", i18n: "reg.cat_certification" },
    { id: "securite",      i18n: "reg.cat_securite" },
    { id: "secours",       i18n: "reg.cat_secours" },
    { id: "engins",        i18n: "reg.cat_engins" },
    { id: "telecom",       i18n: "reg.cat_telecom" },
    { id: "accompagnement", i18n: "reg.cat_accompagnement" }
  ];

  /* ----------------------------------------------------------------------
     Catalogue — 8 formations + 1 service d'accompagnement d'entreprise (source unique)
     ---------------------------------------------------------------------- */
  var CATALOGUE = [
    {
      id: "vca-base",
      code: "VCA-B",
      priceCents: registryPriceCents("vcaBase"),   /* 250 € TVAC (07/12/2026) — registre central */
      vatIncluded: registryVatIncluded("vcaBase"),
      onQuote: !registryPriceCents("vcaBase") && !registryPending("vcaBase"),
      pricePending: registryPending("vcaBase"),
      unit: "participant",
      category: "certification",
      icon: "shield",
      image: "assets/images/formations/vca-base.webp",
      name: {
        fr: "VCA Base", en: "VCA Base", nl: "VCA Basis", af: "VCA Basis", ar: "VCA الأساسي",
        bg: "VCA основи", de: "VCA Grundlagen", ro: "VCA de bază", it: "VCA base", sl: "VCA osnovni"
      },
      description: {
        fr: "Sécurité de base — examen inclus",
        en: "Basic safety — exam included",
        nl: "Basisveiligheid — examen inbegrepen",
        af: "Basiese veiligheid — eksamen ingesluit",
        ar: "السلامة الأساسية — الامتحان مشمول",
        bg: "Основна безопасност — включен изпит",
        de: "Grundlegende Sicherheit — Prüfung inklusive",
        ro: "Securitate de bază — examen inclus",
        it: "Sicurezza di base — esame incluso",
        sl: "Osnovna varnost — izpit vključen"
      }
    },
    {
      id: "vca-ligne-hierarchique",
      code: "VCA-LH",
      priceCents: registryPriceCents("vcaLigneHierarchique"),   /* tarif non confirmé → « Sur devis » */
      vatIncluded: registryVatIncluded("vcaLigneHierarchique"),
      onQuote: !registryPriceCents("vcaLigneHierarchique"),
      unit: "participant",
      category: "certification",
      icon: "hierarchy",
      image: "assets/images/formations/vca-hierarchique.webp",
      name: {
        fr: "VCA Ligne hiérarchique", en: "VCA for supervisors", nl: "VCA Leidinggevenden", af: "VCA vir Toesighouers",
        ar: "VCA للمشرفين", bg: "VCA за ръководители", de: "VCA für Führungskräfte",
        ro: "VCA pentru personalul de conducere", it: "VCA per responsabili", sl: "VCA za vodstvo"
      },
      description: {
        fr: "Cadres & responsables opérationnels",
        en: "Managers & operational supervisors",
        nl: "Kaderleden & operationeel verantwoordelijken",
        af: "Bestuurders & operasionele toesighouers",
        ar: "الإداريون والمسؤولون التشغيليون",
        bg: "Ръководни кадри и оперативни отговорници",
        de: "Führungskräfte & operative Verantwortliche",
        ro: "Cadre de conducere & responsabili operaționali",
        it: "Dirigenti e responsabili operativi",
        sl: "Vodstveni kader in operativni vodje"
      }
    },
    {
      id: "vca-entreprise",
      code: "VCA-E",
      priceCents: registryPriceCents("vcaEntreprise"),   /* tarif retiré du site — registre central */
      vatIncluded: registryVatIncluded("vcaEntreprise"),
      onQuote: !registryPriceCents("vcaEntreprise") && !registryPending("vcaEntreprise"),
      pricePending: registryPending("vcaEntreprise"),
      unit: "participant",
      category: "accompagnement",
      icon: "building",
      image: "assets/images/vca-entreprise/poster-640.webp",
      /* Même appellation que le menu (clé nav.vca_entreprise) : partout le même nom, dans les 10 langues. */
      name: {
        fr: "VCA Entreprise", en: "VCA for Companies", nl: "VCA Bedrijven", af: "VCA vir Maatskappye", ar: "VCA للشركات",
        bg: "VCA за фирми", de: "VCA für Unternehmen", ro: "VCA pentru companii", it: "VCA aziende", sl: "VCA za podjetja"
      },
      description: {
        fr: "Accompagnement à la certification VCA de votre entreprise",
        en: "Support towards your company's VCA certification",
        nl: "Begeleiding naar de VCA-certificering van uw bedrijf",
        af: "Ondersteuning vir die VCA-sertifisering van jou maatskappy",
        ar: "مرافقة شركتكم نحو شهادة VCA",
        bg: "Съдействие за VCA сертифицирането на вашата фирма",
        de: "Begleitung zur VCA-Zertifizierung Ihres Unternehmens",
        ro: "Sprijin pentru certificarea VCA a companiei dumneavoastră",
        it: "Supporto per la certificazione VCA della vostra azienda",
        sl: "Podpora pri certificiranju VCA vašega podjetja"
      }
    },
    {
      id: "nacelle-elevatrice",
      code: "NAC",
      priceCents: registryPriceCents("nacelles"),   /* tarif retiré du site — registre central */
      vatIncluded: registryVatIncluded("nacelles"),
      onQuote: !registryPriceCents("nacelles") && !registryPending("nacelles"),
      pricePending: registryPending("nacelles"),
      unit: "participant",
      category: "engins",
      icon: "lift",
      image: "assets/images/formations/nacelle-elevatrice.webp",
      name: {
        fr: "Nacelles élévatrices", en: "Aerial work platform", nl: "Hoogwerker", af: "Hoogwerker",
        ar: "منصة العمل المرتفعة", bg: "Автовишка", de: "Hubarbeitsbühne", ro: "Nacelă elevatoare",
        it: "Piattaforma elevatrice", sl: "Dvižna ploščad"
      },
      description: {
        fr: "Conduite en sécurité — théorie + pratique",
        en: "Safe operation — theory + practice",
        nl: "Veilig besturen — theorie + praktijk",
        af: "Veilige bediening — teorie + praktyk",
        ar: "التشغيل الآمن — نظري + عملي",
        bg: "Безопасно управление — теория + практика",
        de: "Sicheres Bedienen — Theorie + Praxis",
        ro: "Operare în siguranță — teorie + practică",
        it: "Guida in sicurezza — teoria + pratica",
        sl: "Varno upravljanje — teorija + praksa"
      }
    },
    {
      id: "fibre-optique",
      code: "FIB",
      priceCents: registryPriceCents("fibreOptique"),   /* tarif non confirmé → « Sur devis » */
      vatIncluded: registryVatIncluded("fibreOptique"),
      onQuote: !registryPriceCents("fibreOptique"),
      unit: "participant",
      category: "telecom",
      icon: "fiber",
      image: "assets/images/formations/fibre-optique.webp",
      name: {
        fr: "Fibre optique", en: "Optical fiber", nl: "Glasvezel", af: "Optiese vesel", ar: "الألياف الضوئية",
        bg: "Оптични влакна", de: "Glasfaser", ro: "Fibră optică", it: "Fibra ottica", sl: "Optična vlakna"
      },
      description: {
        fr: "Raccordement & soudure — pratique terrain",
        en: "Splicing & connection — field practice",
        nl: "Lassen & aansluiten — praktijk op terrein",
        af: "Splitsing & aansluiting — praktyk in die veld",
        ar: "التوصيل واللحام — ممارسة ميدانية",
        bg: "Свързване и заваряване — практика на терен",
        de: "Anschluss & Spleißen — Praxis vor Ort",
        ro: "Racordare & sudură — practică pe teren",
        it: "Giunzione e collegamento — pratica sul campo",
        sl: "Priključitev in spajanje — praksa na terenu"
      }
    },
    {
      id: "beps",
      code: "BEPS",
      priceCents: registryPriceCents("beps"),   /* tarif retiré du site — registre central */
      vatIncluded: registryVatIncluded("beps"),
      onQuote: !registryPriceCents("beps") && !registryPending("beps"),
      pricePending: registryPending("beps"),
      unit: "participant",
      category: "secours",
      icon: "aid",
      image: "assets/images/formations/beps.webp",
      name: {
        fr: "BEPS — Premier secours", en: "BEPS — First aid", nl: "BEPS — Eerste hulp", af: "BEPS — Noodhulp",
        ar: "BEPS — الإسعافات الأولية", bg: "BEPS — Първа помощ", de: "BEPS — Erste Hilfe",
        ro: "BEPS — Prim ajutor", it: "BEPS — Primo soccorso", sl: "BEPS — Prva pomoč"
      },
      description: {
        fr: "Les gestes qui sauvent — brevet européen reconnu",
        en: "Life-saving skills — recognised European certificate",
        nl: "Levensreddende handelingen — erkend Europees brevet",
        af: "Lewensreddende handelinge — erkende Europese brevet",
        ar: "الإجراءات التي تنقذ الحياة — شهادة أوروبية معترف بها",
        bg: "Действия, които спасяват живот — признато европейско удостоверение",
        de: "Lebensrettende Handgriffe — anerkanntes europäisches Zertifikat",
        ro: "Gesturile care salvează vieți — brevet european recunoscut",
        it: "I gesti che salvano la vita — brevetto europeo riconosciuto",
        sl: "Ukrepi, ki rešujejo življenja — priznano evropsko spričevalo"
      }
    },
    {
      id: "diisocyanates",
      code: "DIISO",
      priceCents: registryPriceCents("diisocyanates"),   /* tarif non confirmé → « Sur devis » */
      vatIncluded: registryVatIncluded("diisocyanates"),
      onQuote: !registryPriceCents("diisocyanates"),
      unit: "participant",
      category: "securite",
      icon: "hazard",
      image: "assets/images/formations/diisocyanates.webp",
      name: {
        fr: "Diisocyanates & substances dangereuses",
        en: "Diisocyanates & hazardous substances",
        nl: "Diisocyanaten & gevaarlijke stoffen",
        af: "Di-isosianate & gevaarlike stowwe",
        ar: "ثنائي الأيزوسيانات والمواد الخطرة",
        bg: "Диизоцианати и опасни вещества",
        de: "Diisocyanate & Gefahrstoffe",
        ro: "Diizocianați & substanțe periculoase",
        it: "Diisocianati & sostanze pericolose",
        sl: "Diizocianati in nevarne snovi"
      },
      /* « obligatoire » sans nuance serait inexact : la formation est exigée pour les usages industriels ou professionnels
         de produits à 0,1 % ou plus de diisocyanates (règlement (UE) 2020/1149) — détail sur la page de la formation. */
      description: {
        fr: "Règlement (UE) 2020/1149 — REACH",
        en: "Regulation (EU) 2020/1149 — REACH",
        nl: "Verordening (EU) 2020/1149 — REACH",
        af: "Regulasie (EU) 2020/1149 — REACH",
        ar: "اللائحة (الاتحاد الأوروبي) 2020/1149 — REACH",
        bg: "Регламент (ЕС) 2020/1149 — REACH",
        de: "Verordnung (EU) 2020/1149 — REACH",
        ro: "Regulamentul (UE) 2020/1149 — REACH",
        it: "Regolamento (UE) 2020/1149 — REACH",
        sl: "Uredba (EU) 2020/1149 — REACH"
      }
    },
    {
      id: "conseiller-prevention",
      code: "CP3",
      priceCents: registryPriceCents("conseillerPrevention"),   /* tarif non confirmé → « Sur devis » */
      vatIncluded: registryVatIncluded("conseillerPrevention"),
      onQuote: !registryPriceCents("conseillerPrevention"),
      unit: "participant",
      category: "securite",
      icon: "shield",
      image: "assets/images/formations/conseiller-prevention.webp",
      name: {
        fr: "Conseiller en prévention niveau III",
        en: "Prevention adviser level III",
        nl: "Preventieadviseur niveau III",
        af: "Voorkomingsadviseur vlak III",
        ar: "مستشار الوقاية المستوى III",
        bg: "Консултант по превенция ниво III",
        de: "Gefahrenverhütungsberater Stufe III",
        ro: "Consilier în prevenire nivel III",
        it: "Consulente in prevenzione livello III",
        sl: "Svetovalec za preventivo, raven III"
      },
      description: {
        fr: "Cours de base — Code du bien-être au travail",
        en: "Basic course — Code on well-being at work",
        nl: "Basiscursus — Codex over het welzijn op het werk",
        af: "Basiese kursus — Kode oor welstand by die werk",
        ar: "الدورة الأساسية — قانون الرفاه في العمل",
        bg: "Основен курс — Кодекс за благосъстоянието при работа",
        de: "Grundkurs — Gesetzbuch über das Wohlbefinden bei der Arbeit",
        ro: "Curs de bază — Codul privind bunăstarea la locul de muncă",
        it: "Corso di base — Codice del benessere al lavoro",
        sl: "Osnovni tečaj — Zakonik o dobrem počutju pri delu"
      }
    },
    /* BA4 — personne avertie (risque électrique, RGIE) : ajoutée le 27/11/2026 pour les sessions des mardis et jeudis.
       PAS de page dédiée (js/site-content.js INSCRIPTION_ONLY) ni de photo : la carte affiche une icône. Durée : 1 jour
       (confirmée par Wisy Safety le 27/11/2026). Rien d'inventé : ni prix, ni programme — le nom, le cadre (RGIE), la durée. */
    {
      id: "ba4",
      code: "BA4",
      priceCents: null,
      onQuote: true,
      unit: "participant",
      category: "securite",
      icon: "bolt",
      image: null,
      name: {
        fr: "BA4 — Personne avertie", en: "BA4 — Instructed person", nl: "BA4 — Gewaarschuwde persoon",
        af: "BA4 — Gewaarskude persoon", ar: "BA4 — شخص مُطَّلِع", bg: "BA4 — Инструктирано лице",
        de: "BA4 — Unterwiesene Person", ro: "BA4 — Persoană instruită", it: "BA4 — Persona avvertita", sl: "BA4 — Poučena oseba"
      },
      description: {
        fr: "Risque électrique — qualification BA4 (RGIE) · 1 jour",
        en: "Electrical risk — BA4 qualification (RGIE) · 1 day",
        nl: "Elektrisch risico — BA4-bevoegdheid (AREI) · 1 dag",
        af: "Elektriese risiko — BA4-kwalifikasie (RGIE) · 1 dag",
        ar: "المخاطر الكهربائية — تأهيل BA4 (RGIE) · يوم واحد",
        bg: "Електрически риск — квалификация BA4 (RGIE) · 1 ден",
        de: "Elektrische Gefährdung — Qualifikation BA4 (RGIE) · 1 Tag",
        ro: "Risc electric — calificare BA4 (RGIE) · 1 zi",
        it: "Rischio elettrico — qualifica BA4 (RGIE) · 1 giorno",
        sl: "Električno tveganje — usposobljenost BA4 (RGIE) · 1 dan"
      }
    }
  ];

  var mutableCatalogue = CATALOGUE.slice();

  /* Paramètre d'URL `?formation=` (cartes du catalogue, recherche, assistant) → identifiant du catalogue
     d'inscription. Accepte l'identifiant du site (registre js/site-content.js : « vca-hierarchique »,
     « nacelle », le service « vca-entreprise »…) ou celui du catalogue. Renvoie null si la formation est inconnue. */
  function resolveTrainingId(param) {
    var wanted = String(param == null ? "" : param);
    if (!wanted) return null;
    var site = (window.WisySite && window.WisySite.formations) ? window.WisySite.formations() : [];
    if (window.WisySite && window.WisySite.services) site = site.concat(window.WisySite.services());
    for (var i = 0; i < site.length; i++) {
      if (site[i].id === wanted && site[i].registrationId) { wanted = site[i].registrationId; break; }
    }
    for (var j = 0; j < mutableCatalogue.length; j++) {
      if (mutableCatalogue[j].id === wanted) return wanted;
    }
    return null;
  }

  window.WisyRegistrationData = {
    CONFIG: CONFIG,
    CATEGORIES: CATEGORIES,
    getCatalogue: function () { return mutableCatalogue.slice(); },
    resolveTrainingId: resolveTrainingId,
    getTraining: function (id) {
      for (var i = 0; i < mutableCatalogue.length; i++) {
        if (mutableCatalogue[i].id === id) return mutableCatalogue[i];
      }
      return null;
    },
    setCatalogue: function (list) {
      if (Array.isArray(list)) {
        mutableCatalogue = list.slice();
        document.dispatchEvent(new CustomEvent("wisy-registration:catalogue"));
      }
    }
  };
})();
