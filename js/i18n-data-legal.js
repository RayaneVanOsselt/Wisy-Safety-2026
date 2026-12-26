/* =========================================================================
   WISY SAFETY — Traductions communes aux pages juridiques
   -------------------------------------------------------------------------
   Chargé par mentions-legales.html, politique-de-confidentialite.html et
   conditions-generales-utilisation.html (avant le dictionnaire de la page).
   Espace de noms « lgl.* » : sélecteur « Documents juridiques », sommaire,
   fil d'Ariane, dates, versions, boutons copier / imprimer, temps de lecture.
   FR = miroir exact du HTML (tests/i18n-static.test.js). Dates et numéros
   IDENTIQUES dans les 10 langues (node scripts/check-i18n.js).
   ========================================================================= */
(function () {
  var I = window.I18N || (window.I18N = {});
  function m(lang, obj) { I[lang] = Object.assign(I[lang] || {}, obj); }

  /* ---------------- FRANÇAIS (langue source = HTML) ---------------- */
  m("fr", {
    "lgl.anchor_copy": "Copier le lien vers cette section",
    "lgl.anchor_done": "Lien copié",
    "lgl.col_change": "Modification",
    "lgl.col_date": "Date",
    "lgl.col_version": "Version",
    "lgl.copy_aria": "Copier cette information",
    "lgl.copy_done": "Copié !",
    "lgl.crumb_home": "Accueil",
    "lgl.crumbs_label": "Fil d'Ariane",
    "lgl.doc_mentions": "Mentions légales",
    "lgl.doc_privacy": "Politique de confidentialité",
    "lgl.doc_terms": "Conditions générales d'utilisation",
    "lgl.first_pub": "Première publication.",
    "lgl.rev_reviews": "Avis clients : l'adresse e-mail et l'entreprise ne sont plus demandées.",
    "lgl.print_btn": "Imprimer / Enregistrer en PDF",
    "lgl.read_label": "Temps de lecture",
    "lgl.read_time": "≈ {n} min",
    "lgl.seal_code": "Vérifié dans le code du site · 30/09/2026",
    "lgl.suite_label": "Documents juridiques",
    "lgl.toc_title": "Sommaire",
    "lgl.updated_label": "Dernière mise à jour",
    "lgl.version_label": "Version"
  });

  /* ---------------- ENGLISH ---------------- */
  m("en", {
    "lgl.anchor_copy": "Copy the link to this section",
    "lgl.anchor_done": "Link copied",
    "lgl.col_change": "Change",
    "lgl.col_date": "Date",
    "lgl.col_version": "Version",
    "lgl.copy_aria": "Copy this information",
    "lgl.copy_done": "Copied!",
    "lgl.crumb_home": "Home",
    "lgl.crumbs_label": "Breadcrumb",
    "lgl.doc_mentions": "Legal notice",
    "lgl.doc_privacy": "Privacy policy",
    "lgl.doc_terms": "Terms of use",
    "lgl.first_pub": "First publication.",
    "lgl.rev_reviews": "Customer reviews: the email address and the company are no longer requested.",
    "lgl.print_btn": "Print / Save as PDF",
    "lgl.read_label": "Reading time",
    "lgl.read_time": "≈ {n} min",
    "lgl.seal_code": "Checked against the site's code · 30/09/2026",
    "lgl.suite_label": "Legal documents",
    "lgl.toc_title": "Contents",
    "lgl.updated_label": "Last updated",
    "lgl.version_label": "Version"
  });

  /* ---------------- NEDERLANDS ---------------- */
  m("nl", {
    "lgl.anchor_copy": "Link naar deze sectie kopiëren",
    "lgl.anchor_done": "Link gekopieerd",
    "lgl.col_change": "Wijziging",
    "lgl.col_date": "Datum",
    "lgl.col_version": "Versie",
    "lgl.copy_aria": "Deze informatie kopiëren",
    "lgl.copy_done": "Gekopieerd!",
    "lgl.crumb_home": "Home",
    "lgl.crumbs_label": "Kruimelpad",
    "lgl.doc_mentions": "Wettelijke vermeldingen",
    "lgl.doc_privacy": "Privacybeleid",
    "lgl.doc_terms": "Gebruiksvoorwaarden",
    "lgl.first_pub": "Eerste publicatie.",
    "lgl.rev_reviews": "Klantbeoordelingen: het e-mailadres en het bedrijf worden niet meer gevraagd.",
    "lgl.print_btn": "Afdrukken / Opslaan als pdf",
    "lgl.read_label": "Leestijd",
    "lgl.read_time": "≈ {n} min",
    "lgl.seal_code": "Gecontroleerd in de code van de site · 30/09/2026",
    "lgl.suite_label": "Juridische documenten",
    "lgl.toc_title": "Inhoud",
    "lgl.updated_label": "Laatst bijgewerkt",
    "lgl.version_label": "Versie"
  });

  /* ---------------- AFRIKAANS ---------------- */
  m("af", {
    "lgl.anchor_copy": "Kopieer die skakel na hierdie afdeling",
    "lgl.anchor_done": "Skakel gekopieer",
    "lgl.col_change": "Wysiging",
    "lgl.col_date": "Datum",
    "lgl.col_version": "Weergawe",
    "lgl.copy_aria": "Kopieer hierdie inligting",
    "lgl.copy_done": "Gekopieer!",
    "lgl.crumb_home": "Tuis",
    "lgl.crumbs_label": "Broodkrummelpad",
    "lgl.doc_mentions": "Regskennisgewing",
    "lgl.doc_privacy": "Privaatheidsbeleid",
    "lgl.doc_terms": "Gebruiksvoorwaardes",
    "lgl.first_pub": "Eerste publikasie.",
    "lgl.rev_reviews": "Klanteresensies: die e-posadres en die maatskappy word nie meer gevra nie.",
    "lgl.print_btn": "Druk / Stoor as PDF",
    "lgl.read_label": "Leestyd",
    "lgl.read_time": "≈ {n} min",
    "lgl.seal_code": "Nagegaan in die webwerf se kode · 30/09/2026",
    "lgl.suite_label": "Regsdokumente",
    "lgl.toc_title": "Inhoud",
    "lgl.updated_label": "Laas bygewerk",
    "lgl.version_label": "Weergawe"
  });

  /* ---------------- العربية (RTL) ---------------- */
  m("ar", {
    "lgl.anchor_copy": "نسخ رابط هذا القسم",
    "lgl.anchor_done": "تم نسخ الرابط",
    "lgl.col_change": "التعديل",
    "lgl.col_date": "التاريخ",
    "lgl.col_version": "الإصدار",
    "lgl.copy_aria": "نسخ هذه المعلومة",
    "lgl.copy_done": "تم النسخ!",
    "lgl.crumb_home": "الرئيسية",
    "lgl.crumbs_label": "مسار التنقل",
    "lgl.doc_mentions": "الإشعارات القانونية",
    "lgl.doc_privacy": "سياسة الخصوصية",
    "lgl.doc_terms": "شروط الاستخدام",
    "lgl.first_pub": "النشر الأول.",
    "lgl.rev_reviews": "آراء العملاء: لم يعد يُطلب البريد الإلكتروني ولا اسم الشركة.",
    "lgl.print_btn": "طباعة / حفظ بصيغة PDF",
    "lgl.read_label": "مدة القراءة",
    "lgl.read_time": "≈ {n} دقيقة",
    "lgl.seal_code": "تم التحقق منه في شيفرة الموقع · 30/09/2026",
    "lgl.suite_label": "الوثائق القانونية",
    "lgl.toc_title": "المحتويات",
    "lgl.updated_label": "آخر تحديث",
    "lgl.version_label": "الإصدار"
  });

  /* ---------------- БЪЛГАРСКИ ---------------- */
  m("bg", {
    "lgl.anchor_copy": "Копиране на връзката към този раздел",
    "lgl.anchor_done": "Връзката е копирана",
    "lgl.col_change": "Промяна",
    "lgl.col_date": "Дата",
    "lgl.col_version": "Версия",
    "lgl.copy_aria": "Копиране на тази информация",
    "lgl.copy_done": "Копирано!",
    "lgl.crumb_home": "Начало",
    "lgl.crumbs_label": "Навигационна пътека",
    "lgl.doc_mentions": "Правна информация",
    "lgl.doc_privacy": "Политика за поверителност",
    "lgl.doc_terms": "Условия за ползване",
    "lgl.first_pub": "Първо публикуване.",
    "lgl.rev_reviews": "Отзиви на клиенти: имейл адресът и фирмата вече не се изискват.",
    "lgl.print_btn": "Печат / Запазване като PDF",
    "lgl.read_label": "Време за четене",
    "lgl.read_time": "≈ {n} мин.",
    "lgl.seal_code": "Проверено в кода на сайта · 30/09/2026",
    "lgl.suite_label": "Правни документи",
    "lgl.toc_title": "Съдържание",
    "lgl.updated_label": "Последна актуализация",
    "lgl.version_label": "Версия"
  });

  /* ---------------- DEUTSCH ---------------- */
  m("de", {
    "lgl.anchor_copy": "Link zu diesem Abschnitt kopieren",
    "lgl.anchor_done": "Link kopiert",
    "lgl.col_change": "Änderung",
    "lgl.col_date": "Datum",
    "lgl.col_version": "Version",
    "lgl.copy_aria": "Diese Angabe kopieren",
    "lgl.copy_done": "Kopiert!",
    "lgl.crumb_home": "Startseite",
    "lgl.crumbs_label": "Brotkrumennavigation",
    "lgl.doc_mentions": "Impressum",
    "lgl.doc_privacy": "Datenschutzerklärung",
    "lgl.doc_terms": "Nutzungsbedingungen",
    "lgl.first_pub": "Erstveröffentlichung.",
    "lgl.rev_reviews": "Kundenbewertungen: E-Mail-Adresse und Unternehmen werden nicht mehr abgefragt.",
    "lgl.print_btn": "Drucken / Als PDF speichern",
    "lgl.read_label": "Lesezeit",
    "lgl.read_time": "≈ {n} Min.",
    "lgl.seal_code": "Im Code der Website geprüft · 30/09/2026",
    "lgl.suite_label": "Rechtliche Dokumente",
    "lgl.toc_title": "Inhalt",
    "lgl.updated_label": "Zuletzt aktualisiert",
    "lgl.version_label": "Version"
  });

  /* ---------------- ROMÂNĂ ---------------- */
  m("ro", {
    "lgl.anchor_copy": "Copiați linkul către această secțiune",
    "lgl.anchor_done": "Link copiat",
    "lgl.col_change": "Modificare",
    "lgl.col_date": "Data",
    "lgl.col_version": "Versiune",
    "lgl.copy_aria": "Copiați această informație",
    "lgl.copy_done": "Copiat!",
    "lgl.crumb_home": "Acasă",
    "lgl.crumbs_label": "Fir de navigare",
    "lgl.doc_mentions": "Mențiuni legale",
    "lgl.doc_privacy": "Politica de confidențialitate",
    "lgl.doc_terms": "Condiții de utilizare",
    "lgl.first_pub": "Prima publicare.",
    "lgl.rev_reviews": "Recenziile clienților: adresa de e-mail și compania nu mai sunt cerute.",
    "lgl.print_btn": "Imprimați / Salvați ca PDF",
    "lgl.read_label": "Timp de citire",
    "lgl.read_time": "≈ {n} min",
    "lgl.seal_code": "Verificat în codul site-ului · 30/09/2026",
    "lgl.suite_label": "Documente juridice",
    "lgl.toc_title": "Cuprins",
    "lgl.updated_label": "Ultima actualizare",
    "lgl.version_label": "Versiune"
  });

  /* ---------------- ITALIANO ---------------- */
  m("it", {
    "lgl.anchor_copy": "Copia il link a questa sezione",
    "lgl.anchor_done": "Link copiato",
    "lgl.col_change": "Modifica",
    "lgl.col_date": "Data",
    "lgl.col_version": "Versione",
    "lgl.copy_aria": "Copia questa informazione",
    "lgl.copy_done": "Copiato!",
    "lgl.crumb_home": "Home",
    "lgl.crumbs_label": "Percorso di navigazione",
    "lgl.doc_mentions": "Note legali",
    "lgl.doc_privacy": "Informativa sulla privacy",
    "lgl.doc_terms": "Condizioni d'uso",
    "lgl.first_pub": "Prima pubblicazione.",
    "lgl.rev_reviews": "Recensioni dei clienti: l'indirizzo e-mail e l'azienda non vengono più richiesti.",
    "lgl.print_btn": "Stampa / Salva in PDF",
    "lgl.read_label": "Tempo di lettura",
    "lgl.read_time": "≈ {n} min",
    "lgl.seal_code": "Verificato nel codice del sito · 30/09/2026",
    "lgl.suite_label": "Documenti legali",
    "lgl.toc_title": "Indice",
    "lgl.updated_label": "Ultimo aggiornamento",
    "lgl.version_label": "Versione"
  });

  /* ---------------- SLOVENŠČINA ---------------- */
  m("sl", {
    "lgl.anchor_copy": "Kopiraj povezavo do tega razdelka",
    "lgl.anchor_done": "Povezava kopirana",
    "lgl.col_change": "Sprememba",
    "lgl.col_date": "Datum",
    "lgl.col_version": "Različica",
    "lgl.copy_aria": "Kopiraj ta podatek",
    "lgl.copy_done": "Kopirano!",
    "lgl.crumb_home": "Domov",
    "lgl.crumbs_label": "Drobtinice",
    "lgl.doc_mentions": "Pravno obvestilo",
    "lgl.doc_privacy": "Politika zasebnosti",
    "lgl.doc_terms": "Pogoji uporabe",
    "lgl.first_pub": "Prva objava.",
    "lgl.rev_reviews": "Mnenja strank: e-poštnega naslova in podjetja ne zahtevamo več.",
    "lgl.print_btn": "Natisni / Shrani kot PDF",
    "lgl.read_label": "Čas branja",
    "lgl.read_time": "≈ {n} min",
    "lgl.seal_code": "Preverjeno v kodi spletnega mesta · 30/09/2026",
    "lgl.suite_label": "Pravni dokumenti",
    "lgl.toc_title": "Kazalo",
    "lgl.updated_label": "Zadnja posodobitev",
    "lgl.version_label": "Različica"
  });
})();
