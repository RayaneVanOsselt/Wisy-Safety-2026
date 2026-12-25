/* =========================================================================
   WISY SAFETY — Traductions COMMUNES (header · navigation · footer)
   Chargé sur toutes les pages. Fusionne dans window.I18N.
   Pour corriger une phrase : modifiez la valeur correspondante ci-dessous.
   Les noms propres (VCA, BEPS, PEB, CACES, REACH, PEMP, Wisy Safety),
   l'adresse, le téléphone et l'e-mail ne sont pas traduits.
   ========================================================================= */
(function () {
  var I = window.I18N || (window.I18N = {});
  function m(lang, obj) { I[lang] = Object.assign(I[lang] || {}, obj); }

  // Noms des langues (dans leur propre écriture) — pour le sélecteur
  I.__names__ = Object.assign(I.__names__ || {}, {
    fr: "Français", en: "English", nl: "Nederlands", af: "Afrikaans",
    ar: "العربية", bg: "Български", de: "Deutsch", ro: "Română",
    it: "Italiano", sl: "Slovenščina"
  });

  /* ---------------- FRANÇAIS (langue source) ---------------- */
  m("fr", {
    "a11y.skip": "Aller au contenu",
    "util.badge": "Formation sécurité · Anderlecht · Bruxelles & Wallonie",
    "nav.formations": "Formations",
    "nav.all_formations": "Voir toutes les formations",
    "nav.all_formations_desc": "Le catalogue complet",
    "dd.vca_base": "VCA de base", "dd.vca_base_desc": "Les fondamentaux de la sécurité chantier",
    "dd.vca_hier": "VCA ligne hiérarchique", "dd.vca_hier_desc": "Pour l'encadrement et les responsables",
    "dd.nacelle": "Nacelles élévatrices", "dd.nacelle_desc": "Conduite en sécurité des PEMP",
    "dd.nacelle_full": "Formation Nacelles Élévatrices", "dd.nacelle_dur": "1 jour", "dd.nacelle_fmt": "Théorie + pratique",
    "dd.nacelle_langs": "Français · Néerlandais · Anglais",
    "dd.nacelle_summary": "Développez les compétences nécessaires pour utiliser les nacelles élévatrices de manière sûre, efficace et responsable dans un environnement professionnel.",
    "dd.fibre": "Fibre optique", "dd.fibre_desc": "Installation et raccordement",
    "dd.beps": "BEPS — Premier secours", "dd.beps_desc": "Les gestes qui sauvent",
    "dd.beps_full": "Brevet Européen de Premiers Secours", "dd.beps_dur": "15 heures", "dd.beps_fmt": "Essentiellement pratique",
    "dd.beps_langs": "Français · Néerlandais · Anglais",
    "dd.beps_summary": "Apprendre, en 15 heures, à protéger, alerter le 112 et secourir une victime en attendant les professionnels : réanimation, défibrillation, position latérale de sécurité, hémorragies, étouffement, malaises et brûlures.",
    "dd.diiso": "Diisocyanates & substances dangereuses", "dd.diiso_desc": "Manipulation conforme à la réglementation",
    "nav.vca_entreprise": "VCA Entreprise", "nav.peb": "PEB Wallonie & Bruxelles",
    "nav.coordination": "Coordination", "nav.certificat": "Certificat", "nav.agenda": "Agenda", "nav.avis": "Avis",
    "header.contact": "Contact", "header.register": "S'inscrire", "header.book": "Réserver une place", "header.book_short": "Réserver",
    "aria.open_menu": "Ouvrir le menu", "aria.close_menu": "Fermer le menu", "aria.choose_lang": "Choisir la langue",
    "footer.cta_eyebrow": "On commence quand vous voulez",
    "footer.cta_title": "Prêt à <span class=\"hl\">sécuriser vos équipes</span> ?",
    "footer.cta_text": "Réservez une session ou demandez un devis sur mesure — réponse rapide, sans engagement.",
    "footer.cta_btn": "S'inscrire à une formation",
    "footer.loc": "Anderlecht · Belgique", "footer.tagline": "Sécurité & certifications VCA",
    "footer.pitch": "La sécurité de vos équipes commence par la <span class=\"hl\">bonne formation.</span>",
    "footer.col_services": "Nos services", "footer.label_phone": "Téléphone", "footer.label_email": "E-mail",
    "footer.label_address": "Adresse", "footer.col_hours": "Heures d'ouverture",
    "footer.mon": "Lundi", "footer.tue": "Mardi", "footer.wed": "Mercredi", "footer.thu": "Jeudi",
    "footer.fri": "Vendredi", "footer.sat": "Samedi", "footer.sun": "Dimanche", "footer.closed": "Fermé",
    "footer.status_open": "ACTUELLEMENT OUVERT", "footer.status_closed": "ACTUELLEMENT FERMÉ",
    "footer.legal_mentions": "Mentions légales", "footer.legal_privacy": "Politique de confidentialité",
    "footer.legal_terms": "Conditions générales", "footer.rights": "Tous droits réservés.",
    "dd.vca_base_full": "Formation VCA Base",
    "dd.vca_base_summary": "Maîtrisez les règles fondamentales de sécurité au travail et préparez votre examen VCA Base, en présentiel à Anderlecht (Bruxelles), examen inclus.",
    "dd.vca_entreprise_desc": "Accompagnement à la certification VCA de votre entreprise",
    "dd.vca_entreprise_full": "VCA Entreprise — accompagnement à la certification VCA de votre entreprise",
    "dd.vca_entreprise_summary": "Wisy Safety accompagne votre entreprise dans sa démarche de certification VCA (LSC), au niveau VCA*, VCA** ou VCA-P : le certificat est délivré par un organisme de certification reconnu, après audit.",
    "dd.vca_base_dur": "1 jour",
    "dd.vca_base_fmt": "Présentiel",
    "dd.vca_base_exam": "Examen inclus"
  });

  /* ---------------- ENGLISH ---------------- */
  m("en", {
    "a11y.skip": "Skip to content",
    "util.badge": "Safety training · Anderlecht · Brussels & Wallonia",
    "nav.formations": "Training",
    "nav.all_formations": "View all courses", "nav.all_formations_desc": "The full catalogue",
    "dd.vca_base": "VCA Basic", "dd.vca_base_desc": "The fundamentals of site safety",
    "dd.vca_hier": "VCA for Supervisors", "dd.vca_hier_desc": "For managers and supervisors",
    "dd.nacelle": "Aerial work platform", "dd.nacelle_desc": "Safe operation of MEWPs",
    "dd.nacelle_full": "Aerial Work Platform Training", "dd.nacelle_dur": "1 day", "dd.nacelle_fmt": "Theory + practice",
    "dd.nacelle_langs": "French · Dutch · English",
    "dd.nacelle_summary": "Develop the skills needed to use aerial work platforms safely, efficiently and responsibly in a professional environment.",
    "dd.fibre": "Optical fibre", "dd.fibre_desc": "Installation and splicing",
    "dd.beps": "BEPS — First aid", "dd.beps_desc": "The gestures that save lives",
    "dd.beps_full": "European First Aid Certificate", "dd.beps_dur": "15 hours", "dd.beps_fmt": "Mostly hands-on practice",
    "dd.beps_langs": "French · Dutch · English",
    "dd.beps_summary": "Learn, in 15 hours, to protect, alert 112 and assist a victim while waiting for professional help: CPR, defibrillation, recovery position, bleeding, choking, sudden illness and burns.",
    "dd.diiso": "Diisocyanates & hazardous substances", "dd.diiso_desc": "Handling in line with regulations",
    "nav.vca_entreprise": "VCA for Companies", "nav.peb": "PEB Wallonia & Brussels",
    "nav.coordination": "Coordination", "nav.certificat": "Certificate", "nav.agenda": "Schedule", "nav.avis": "Reviews",
    "header.contact": "Contact", "header.register": "Register", "header.book": "Book a place", "header.book_short": "Book",
    "aria.open_menu": "Open menu", "aria.close_menu": "Close menu", "aria.choose_lang": "Choose language",
    "footer.cta_eyebrow": "We start whenever you're ready",
    "footer.cta_title": "Ready to <span class=\"hl\">keep your teams safe</span>?",
    "footer.cta_text": "Book a session or request a tailored quote — quick reply, no commitment.",
    "footer.cta_btn": "Enrol in a course",
    "footer.loc": "Anderlecht · Belgium", "footer.tagline": "Safety & VCA certifications",
    "footer.pitch": "Your teams' safety starts with the <span class=\"hl\">right training.</span>",
    "footer.col_services": "Our services", "footer.label_phone": "Phone", "footer.label_email": "E-mail",
    "footer.label_address": "Address", "footer.col_hours": "Opening hours",
    "footer.mon": "Monday", "footer.tue": "Tuesday", "footer.wed": "Wednesday", "footer.thu": "Thursday",
    "footer.fri": "Friday", "footer.sat": "Saturday", "footer.sun": "Sunday", "footer.closed": "Closed",
    "footer.status_open": "CURRENTLY OPEN", "footer.status_closed": "CURRENTLY CLOSED",
    "footer.legal_mentions": "Legal notice", "footer.legal_privacy": "Privacy policy",
    "footer.legal_terms": "Terms & conditions", "footer.rights": "All rights reserved.",
    "dd.vca_base_full": "VCA Basic course",
    "dd.vca_base_summary": "Master the fundamental workplace safety rules and prepare for your VCA Basic exam, in person in Anderlecht (Brussels), exam included.",
    "dd.vca_entreprise_desc": "Support towards your company's VCA certification",
    "dd.vca_entreprise_full": "VCA for Companies — support towards your company's VCA certification",
    "dd.vca_entreprise_summary": "Wisy Safety supports your company in its VCA certification process, at level VCA*, VCA** or VCA-P: the certificate is issued by a recognised certification body, after an audit.",
    "dd.vca_base_dur": "1 day",
    "dd.vca_base_fmt": "In person",
    "dd.vca_base_exam": "Exam included"
  });

  /* ---------------- NEDERLANDS ---------------- */
  m("nl", {
    "a11y.skip": "Naar de inhoud",
    "util.badge": "Veiligheidsopleidingen · Anderlecht · Brussel & Wallonië",
    "nav.formations": "Opleidingen",
    "nav.all_formations": "Alle opleidingen bekijken", "nav.all_formations_desc": "De volledige catalogus",
    "dd.vca_base": "VCA Basis", "dd.vca_base_desc": "De basis van de veiligheid op de werf",
    "dd.vca_hier": "VCA voor Leidinggevenden", "dd.vca_hier_desc": "Voor kaderleden en leidinggevenden",
    "dd.nacelle": "Hoogwerker", "dd.nacelle_desc": "Veilig bedienen van hoogwerkers",
    "dd.nacelle_full": "Opleiding Hoogwerkers", "dd.nacelle_dur": "1 dag", "dd.nacelle_fmt": "Theorie + praktijk",
    "dd.nacelle_langs": "Frans · Nederlands · Engels",
    "dd.nacelle_summary": "Ontwikkel de vaardigheden die nodig zijn om hoogwerkers veilig, efficiënt en verantwoord te gebruiken in een professionele omgeving.",
    "dd.fibre": "Glasvezel", "dd.fibre_desc": "Installatie en aansluiting",
    "dd.beps": "BEPS — Eerste hulp", "dd.beps_desc": "De handelingen die levens redden",
    "dd.beps_full": "Europees Brevet Eerste Hulp", "dd.beps_dur": "15 uur", "dd.beps_fmt": "Overwegend praktijkgericht",
    "dd.beps_langs": "Frans · Nederlands · Engels",
    "dd.beps_summary": "Leer in 15 uur hoe u beschermt, 112 alarmeert en een slachtoffer helpt in afwachting van de hulpdiensten: reanimatie, defibrillatie, stabiele zijligging, bloedingen, verslikking, onwel wording en brandwonden.",
    "dd.diiso": "Di-isocyanaten & gevaarlijke stoffen", "dd.diiso_desc": "Hantering conform de regelgeving",
    "nav.vca_entreprise": "VCA Bedrijven", "nav.peb": "PEB Wallonië & Brussel",
    "nav.coordination": "Coördinatie", "nav.certificat": "Certificaat", "nav.agenda": "Agenda", "nav.avis": "Beoordelingen",
    "header.contact": "Contact", "header.register": "Inschrijven", "header.book": "Plaats reserveren", "header.book_short": "Reserveren",
    "aria.open_menu": "Menu openen", "aria.close_menu": "Menu sluiten", "aria.choose_lang": "Kies taal",
    "footer.cta_eyebrow": "We beginnen wanneer u wilt",
    "footer.cta_title": "Klaar om <span class=\"hl\">uw teams te beveiligen</span>?",
    "footer.cta_text": "Boek een sessie of vraag een offerte op maat — snel antwoord, vrijblijvend.",
    "footer.cta_btn": "Inschrijven voor een opleiding",
    "footer.loc": "Anderlecht · België", "footer.tagline": "Veiligheid & VCA-certificeringen",
    "footer.pitch": "De veiligheid van uw teams begint met de <span class=\"hl\">juiste opleiding.</span>",
    "footer.col_services": "Onze diensten", "footer.label_phone": "Telefoon", "footer.label_email": "E-mail",
    "footer.label_address": "Adres", "footer.col_hours": "Openingsuren",
    "footer.mon": "Maandag", "footer.tue": "Dinsdag", "footer.wed": "Woensdag", "footer.thu": "Donderdag",
    "footer.fri": "Vrijdag", "footer.sat": "Zaterdag", "footer.sun": "Zondag", "footer.closed": "Gesloten",
    "footer.status_open": "NU GEOPEND", "footer.status_closed": "NU GESLOTEN",
    "footer.legal_mentions": "Wettelijke vermeldingen", "footer.legal_privacy": "Privacybeleid",
    "footer.legal_terms": "Algemene voorwaarden", "footer.rights": "Alle rechten voorbehouden.",
    "dd.vca_base_full": "Opleiding VCA Basis",
    "dd.vca_base_summary": "Beheers de basisregels van veiligheid op het werk en bereid uw examen VCA Basis voor, op locatie in Anderlecht (Brussel), examen inbegrepen.",
    "dd.vca_entreprise_desc": "Begeleiding naar de VCA-certificering van uw bedrijf",
    "dd.vca_entreprise_full": "VCA Bedrijven — begeleiding naar de VCA-certificering van uw bedrijf",
    "dd.vca_entreprise_summary": "Wisy Safety begeleidt uw bedrijf bij zijn VCA-certificering, op niveau VCA*, VCA** of VCA-P: het certificaat wordt na een audit afgegeven door een erkende certificatie-instelling.",
    "dd.vca_base_dur": "1 dag",
    "dd.vca_base_fmt": "Op locatie",
    "dd.vca_base_exam": "Examen inbegrepen"
  });

  /* ---------------- AFRIKAANS ---------------- */
  m("af", {
    "a11y.skip": "Gaan na die inhoud",
    "util.badge": "Veiligheidsopleiding · Anderlecht · Brussel & Wallonië",
    "nav.formations": "Opleidings",
    "nav.all_formations": "Bekyk alle opleidings", "nav.all_formations_desc": "Die volledige katalogus",
    "dd.vca_base": "VCA Basis", "dd.vca_base_desc": "Die grondbeginsels van terreinveiligheid",
    "dd.vca_hier": "VCA vir Toesighouers", "dd.vca_hier_desc": "Vir bestuur en toesighouers",
    "dd.nacelle": "Hoogwerker", "dd.nacelle_desc": "Veilige bediening van hoogwerkers",
    "dd.nacelle_full": "Opleiding Hoogwerkers", "dd.nacelle_dur": "1 dag", "dd.nacelle_fmt": "Teorie + praktyk",
    "dd.nacelle_langs": "Frans · Nederlands · Engels",
    "dd.nacelle_summary": "Ontwikkel die vaardighede wat nodig is om hoogwerkers veilig, doeltreffend en verantwoordelik in 'n professionele omgewing te gebruik.",
    "dd.fibre": "Optiese vesel", "dd.fibre_desc": "Installasie en aansluiting",
    "dd.beps": "BEPS — Noodhulp", "dd.beps_desc": "Die handelinge wat lewens red",
    "dd.beps_full": "Europese Sertifikaat vir Noodhulp", "dd.beps_dur": "15 uur", "dd.beps_fmt": "Grotendeels prakties",
    "dd.beps_langs": "Frans · Nederlands · Engels",
    "dd.beps_summary": "Leer in 15 uur om te beskerm, 112 te bel en 'n slagoffer by te staan terwyl u op professionele hulp wag: hartmassering, defibrillasie, stabiele sylegging, bloeding, verstikking, onwelwording en brandwonde.",
    "dd.diiso": "Di-isosianate & gevaarlike stowwe", "dd.diiso_desc": "Hantering volgens die regulasies",
    "nav.vca_entreprise": "VCA vir Maatskappye", "nav.peb": "PEB Wallonië & Brussel",
    "nav.coordination": "Koördinasie", "nav.certificat": "Sertifikaat", "nav.agenda": "Agenda", "nav.avis": "Resensies",
    "header.contact": "Kontak", "header.register": "Registreer", "header.book": "Bespreek 'n plek", "header.book_short": "Bespreek",
    "aria.open_menu": "Maak kieslys oop", "aria.close_menu": "Sluit kieslys", "aria.choose_lang": "Kies taal",
    "footer.cta_eyebrow": "Ons begin wanneer u gereed is",
    "footer.cta_title": "Gereed om <span class=\"hl\">u spanne veilig te hou</span>?",
    "footer.cta_text": "Bespreek 'n sessie of vra 'n pasgemaakte kwotasie — vinnige antwoord, geen verpligting.",
    "footer.cta_btn": "Skryf in vir 'n opleiding",
    "footer.loc": "Anderlecht · België", "footer.tagline": "Veiligheid & VCA-sertifisering",
    "footer.pitch": "U spanne se veiligheid begin met die <span class=\"hl\">regte opleiding.</span>",
    "footer.col_services": "Ons dienste", "footer.label_phone": "Telefoon", "footer.label_email": "E-pos",
    "footer.label_address": "Adres", "footer.col_hours": "Openingsure",
    "footer.mon": "Maandag", "footer.tue": "Dinsdag", "footer.wed": "Woensdag", "footer.thu": "Donderdag",
    "footer.fri": "Vrydag", "footer.sat": "Saterdag", "footer.sun": "Sondag", "footer.closed": "Gesluit",
    "footer.status_open": "TANS OOP", "footer.status_closed": "TANS GESLUIT",
    "footer.legal_mentions": "Regskennisgewing", "footer.legal_privacy": "Privaatheidsbeleid",
    "footer.legal_terms": "Algemene voorwaardes", "footer.rights": "Alle regte voorbehou.",
    "dd.vca_base_full": "VCA Basis-opleiding",
    "dd.vca_base_summary": "Bemeester die grondliggende werkplekveiligheidsreëls en berei voor vir u VCA Basis-eksamen, in persoon in Anderlecht (Brussel), eksamen ingesluit.",
    "dd.vca_entreprise_desc": "Ondersteuning vir die VCA-sertifisering van jou maatskappy",
    "dd.vca_entreprise_full": "VCA vir Maatskappye — ondersteuning vir die VCA-sertifisering van jou maatskappy",
    "dd.vca_entreprise_summary": "Wisy Safety ondersteun jou maatskappy met sy VCA-sertifisering, op vlak VCA*, VCA** of VCA-P: die sertifikaat word ná 'n oudit deur 'n erkende sertifiseringsliggaam uitgereik.",
    "dd.vca_base_dur": "1 dag",
    "dd.vca_base_fmt": "In persoon",
    "dd.vca_base_exam": "Eksamen ingesluit"
  });

  /* ---------------- العربية (RTL) ---------------- */
  m("ar", {
    "a11y.skip": "الانتقال إلى المحتوى",
    "util.badge": "تدريب على السلامة · أندرلخت · بروكسل ووالونيا",
    "nav.formations": "الدورات",
    "nav.all_formations": "عرض جميع الدورات", "nav.all_formations_desc": "الكتالوج الكامل",
    "dd.vca_base": "VCA الأساسي", "dd.vca_base_desc": "أساسيات السلامة في موقع العمل",
    "dd.vca_hier": "VCA للمشرفين", "dd.vca_hier_desc": "للإدارة والمسؤولين",
    "dd.nacelle": "منصة العمل المرتفعة", "dd.nacelle_desc": "التشغيل الآمن لمنصات العمل المرتفعة",
    "dd.nacelle_full": "دورة تدريبية: منصات العمل المرتفعة", "dd.nacelle_dur": "يوم واحد", "dd.nacelle_fmt": "نظري + عملي",
    "dd.nacelle_langs": "الفرنسية · الهولندية · الإنجليزية",
    "dd.nacelle_summary": "طوّر المهارات اللازمة لاستخدام منصات العمل المرتفعة بشكل آمن وفعّال ومسؤول في بيئة مهنية.",
    "dd.fibre": "الألياف الضوئية", "dd.fibre_desc": "التركيب والتوصيل",
    "dd.beps": "BEPS — الإسعافات الأولية", "dd.beps_desc": "الإجراءات التي تنقذ الحياة",
    "dd.beps_full": "الشهادة الأوروبية للإسعافات الأولية", "dd.beps_dur": "15 ساعة", "dd.beps_fmt": "عملي في الغالب",
    "dd.beps_langs": "الفرنسية · الهولندية · الإنجليزية",
    "dd.beps_summary": "تعلّم خلال 15 ساعة كيفية الحماية والاتصال بالرقم 112 ومساعدة المصاب في انتظار وصول المختصين: الإنعاش القلبي الرئوي، إزالة الرجفان، وضعية الإفاقة الجانبية، النزيف، الاختناق، الوعكات الصحية والحروق.",
    "dd.diiso": "ثنائي الأيزوسيانات والمواد الخطرة", "dd.diiso_desc": "التعامل وفقًا للوائح",
    "nav.vca_entreprise": "VCA للشركات", "nav.peb": "PEB والونيا وبروكسل",
    "nav.coordination": "التنسيق", "nav.certificat": "الشهادة", "nav.agenda": "المواعيد", "nav.avis": "الآراء",
    "header.contact": "اتصل بنا", "header.register": "سجّل الآن", "header.book": "احجز مكانك", "header.book_short": "احجز",
    "aria.open_menu": "افتح القائمة", "aria.close_menu": "أغلق القائمة", "aria.choose_lang": "اختر اللغة",
    "footer.cta_eyebrow": "نبدأ متى شئت",
    "footer.cta_title": "هل أنت مستعد <span class=\"hl\">لحماية فرقك</span>؟",
    "footer.cta_text": "احجز جلسة أو اطلب عرض سعر مخصص — رد سريع، دون أي التزام.",
    "footer.cta_btn": "سجّل في دورة تدريبية",
    "footer.loc": "أندرلخت · بلجيكا", "footer.tagline": "السلامة وشهادات VCA",
    "footer.pitch": "تبدأ سلامة فرقك من <span class=\"hl\">التدريب الصحيح.</span>",
    "footer.col_services": "خدماتنا", "footer.label_phone": "الهاتف", "footer.label_email": "البريد الإلكتروني",
    "footer.label_address": "العنوان", "footer.col_hours": "ساعات العمل",
    "footer.mon": "الإثنين", "footer.tue": "الثلاثاء", "footer.wed": "الأربعاء", "footer.thu": "الخميس",
    "footer.fri": "الجمعة", "footer.sat": "السبت", "footer.sun": "الأحد", "footer.closed": "مغلق",
    "footer.status_open": "مفتوح الآن", "footer.status_closed": "مغلق الآن",
    "footer.legal_mentions": "الإشعارات القانونية", "footer.legal_privacy": "سياسة الخصوصية",
    "footer.legal_terms": "الشروط والأحكام", "footer.rights": "جميع الحقوق محفوظة.",
    "dd.vca_base_full": "دورة VCA الأساسي",
    "dd.vca_base_summary": "أتقن قواعد السلامة الأساسية في العمل واستعدّ لامتحان VCA الأساسي حضورياً في أندرلخت (بروكسل)، والامتحان مشمول.",
    "dd.vca_entreprise_desc": "مرافقة شركتكم نحو شهادة VCA",
    "dd.vca_entreprise_full": "VCA للشركات — مرافقة شركتكم نحو شهادة VCA",
    "dd.vca_entreprise_summary": "ترافق Wisy Safety شركتكم في مسار الحصول على شهادة VCA بمستوى \u2066VCA*\u2069 أو \u2066VCA**\u2069 أو \u2066VCA-P\u2069: وتصدر الشهادة هيئة معترف بها لمنح الشهادات بعد التدقيق.",
    "dd.vca_base_dur": "يوم واحد",
    "dd.vca_base_fmt": "حضوري",
    "dd.vca_base_exam": "الامتحان مشمول"
  });

  /* ---------------- БЪЛГАРСКИ ---------------- */
  m("bg", {
    "a11y.skip": "Към съдържанието",
    "util.badge": "Обучения · Андерлехт · Брюксел и Валония",
    "nav.formations": "Обучения",
    "nav.all_formations": "Вижте всички обучения", "nav.all_formations_desc": "Пълният каталог",
    "dd.vca_base": "VCA основи", "dd.vca_base_desc": "Основите на безопасността на обекта",
    "dd.vca_hier": "VCA за ръководители", "dd.vca_hier_desc": "За ръководния персонал",
    "dd.nacelle": "Автовишка", "dd.nacelle_desc": "Безопасно управление на подвижни платформи",
    "dd.nacelle_full": "Обучение за автовишки", "dd.nacelle_dur": "1 ден", "dd.nacelle_fmt": "Теория + практика",
    "dd.nacelle_langs": "Френски · Нидерландски · Английски",
    "dd.nacelle_summary": "Развийте уменията, необходими за безопасно, ефективно и отговорно използване на автовишки в професионална среда.",
    "dd.fibre": "Оптични влакна", "dd.fibre_desc": "Монтаж и свързване",
    "dd.beps": "BEPS — Първа помощ", "dd.beps_desc": "Действията, които спасяват живот",
    "dd.beps_full": "Европейско удостоверение за първа помощ", "dd.beps_dur": "15 часа", "dd.beps_fmt": "Предимно практическо обучение",
    "dd.beps_langs": "Френски · Нидерландски · Английски",
    "dd.beps_summary": "Научете за 15 часа как да защитите, да подадете сигнал на 112 и да помогнете на пострадал в очакване на професионална помощ: кардио-белодробна реанимация, дефибрилация, стабилно странично положение, кръвоизливи, задавяне, неразположения и изгаряния.",
    "dd.diiso": "Диизоцианати и опасни вещества", "dd.diiso_desc": "Работа в съответствие с нормативите",
    "nav.vca_entreprise": "VCA за фирми", "nav.peb": "PEB Валония и Брюксел",
    "nav.coordination": "Координация", "nav.certificat": "Сертификат", "nav.agenda": "График", "nav.avis": "Отзиви",
    "header.contact": "Контакт", "header.register": "Записване", "header.book": "Запазете място", "header.book_short": "Запазете",
    "aria.open_menu": "Отвори менюто", "aria.close_menu": "Затвори менюто", "aria.choose_lang": "Изберете език",
    "footer.cta_eyebrow": "Започваме, когато пожелаете",
    "footer.cta_title": "Готови ли сте да <span class=\"hl\">осигурите безопасността на екипите си</span>?",
    "footer.cta_text": "Резервирайте сесия или поискайте персонална оферта — бърз отговор, без ангажимент.",
    "footer.cta_btn": "Запишете се за обучение",
    "footer.loc": "Андерлехт · Белгия", "footer.tagline": "Безопасност и VCA сертификати",
    "footer.pitch": "Безопасността на екипите ви започва с <span class=\"hl\">правилното обучение.</span>",
    "footer.col_services": "Нашите услуги", "footer.label_phone": "Телефон", "footer.label_email": "Имейл",
    "footer.label_address": "Адрес", "footer.col_hours": "Работно време",
    "footer.mon": "Понеделник", "footer.tue": "Вторник", "footer.wed": "Сряда", "footer.thu": "Четвъртък",
    "footer.fri": "Петък", "footer.sat": "Събота", "footer.sun": "Неделя", "footer.closed": "Затворено",
    "footer.status_open": "В МОМЕНТА ОТВОРЕНО", "footer.status_closed": "В МОМЕНТА ЗАТВОРЕНО",
    "footer.legal_mentions": "Правна информация", "footer.legal_privacy": "Политика за поверителност",
    "footer.legal_terms": "Общи условия", "footer.rights": "Всички права запазени.",
    "dd.vca_base_full": "Обучение VCA основи",
    "dd.vca_base_summary": "Овладейте основните правила за безопасност на работното място и се подгответе за изпита VCA основи, присъствено в Андерлехт (Брюксел), изпитът е включен.",
    "dd.vca_entreprise_desc": "Съдействие за VCA сертифицирането на вашата фирма",
    "dd.vca_entreprise_full": "VCA за фирми — съдействие за VCA сертифицирането на вашата фирма",
    "dd.vca_entreprise_summary": "Wisy Safety съдейства на вашата фирма в процеса на VCA сертифициране на ниво VCA*, VCA** или VCA-P: сертификатът се издава от признат сертифициращ орган след одит.",
    "dd.vca_base_dur": "1 ден",
    "dd.vca_base_fmt": "Присъствено",
    "dd.vca_base_exam": "Включен изпит"
  });

  /* ---------------- DEUTSCH ---------------- */
  m("de", {
    "a11y.skip": "Zum Inhalt",
    "util.badge": "Sicherheitsschulungen · Anderlecht · Brüssel & Wallonien",
    "nav.formations": "Schulungen",
    "nav.all_formations": "Alle Schulungen ansehen", "nav.all_formations_desc": "Der vollständige Katalog",
    "dd.vca_base": "VCA Grundlagen", "dd.vca_base_desc": "Die Grundlagen der Baustellensicherheit",
    "dd.vca_hier": "VCA für Führungskräfte", "dd.vca_hier_desc": "Für Führungs- und Aufsichtspersonen",
    "dd.nacelle": "Hubarbeitsbühne", "dd.nacelle_desc": "Sicheres Bedienen von Hubarbeitsbühnen",
    "dd.nacelle_full": "Schulung Hubarbeitsbühnen", "dd.nacelle_dur": "1 Tag", "dd.nacelle_fmt": "Theorie + Praxis",
    "dd.nacelle_langs": "Französisch · Niederländisch · Englisch",
    "dd.nacelle_summary": "Entwickeln Sie die Kompetenzen, um Hubarbeitsbühnen sicher, effizient und verantwortungsvoll im beruflichen Umfeld einzusetzen.",
    "dd.fibre": "Glasfaser", "dd.fibre_desc": "Installation und Anschluss",
    "dd.beps": "BEPS — Erste Hilfe", "dd.beps_desc": "Handgriffe, die Leben retten",
    "dd.beps_full": "Europäisches Erste-Hilfe-Zertifikat", "dd.beps_dur": "15 Stunden", "dd.beps_fmt": "Überwiegend praxisorientiert",
    "dd.beps_langs": "Französisch · Niederländisch · Englisch",
    "dd.beps_summary": "Lernen Sie in 15 Stunden, wie Sie schützen, den Notruf 112 absetzen und einem Verletzten helfen, bis professionelle Hilfe eintrifft: Wiederbelebung, Defibrillation, stabile Seitenlage, Blutungen, Ersticken, plötzliche Erkrankungen und Verbrennungen.",
    "dd.diiso": "Diisocyanate & Gefahrstoffe", "dd.diiso_desc": "Handhabung gemäß den Vorschriften",
    "nav.vca_entreprise": "VCA für Unternehmen", "nav.peb": "PEB Wallonien & Brüssel",
    "nav.coordination": "Koordination", "nav.certificat": "Zertifikat", "nav.agenda": "Termine", "nav.avis": "Bewertungen",
    "header.contact": "Kontakt", "header.register": "Anmelden", "header.book": "Platz reservieren", "header.book_short": "Reservieren",
    "aria.open_menu": "Menü öffnen", "aria.close_menu": "Menü schließen", "aria.choose_lang": "Sprache wählen",
    "footer.cta_eyebrow": "Wir beginnen, wann Sie wollen",
    "footer.cta_title": "Bereit, <span class=\"hl\">Ihre Teams abzusichern</span>?",
    "footer.cta_text": "Buchen Sie eine Session oder fordern Sie ein individuelles Angebot an — schnelle Antwort, unverbindlich.",
    "footer.cta_btn": "Für eine Schulung anmelden",
    "footer.loc": "Anderlecht · Belgien", "footer.tagline": "Sicherheit & VCA-Zertifizierungen",
    "footer.pitch": "Die Sicherheit Ihrer Teams beginnt mit der <span class=\"hl\">richtigen Schulung.</span>",
    "footer.col_services": "Unsere Leistungen", "footer.label_phone": "Telefon", "footer.label_email": "E-Mail",
    "footer.label_address": "Adresse", "footer.col_hours": "Öffnungszeiten",
    "footer.mon": "Montag", "footer.tue": "Dienstag", "footer.wed": "Mittwoch", "footer.thu": "Donnerstag",
    "footer.fri": "Freitag", "footer.sat": "Samstag", "footer.sun": "Sonntag", "footer.closed": "Geschlossen",
    "footer.status_open": "JETZT GEÖFFNET", "footer.status_closed": "JETZT GESCHLOSSEN",
    "footer.legal_mentions": "Impressum", "footer.legal_privacy": "Datenschutzerklärung",
    "footer.legal_terms": "AGB", "footer.rights": "Alle Rechte vorbehalten.",
    "dd.vca_base_full": "Schulung VCA Grundlagen",
    "dd.vca_base_summary": "Beherrschen Sie die grundlegenden Regeln der Arbeitssicherheit und bereiten Sie sich auf Ihre Prüfung VCA Grundlagen vor – in Präsenz in Anderlecht (Brüssel), Prüfung inklusive.",
    "dd.vca_entreprise_desc": "Begleitung zur VCA-Zertifizierung Ihres Unternehmens",
    "dd.vca_entreprise_full": "VCA für Unternehmen — Begleitung zur VCA-Zertifizierung Ihres Unternehmens",
    "dd.vca_entreprise_summary": "Wisy Safety begleitet Ihr Unternehmen bei der VCA-Zertifizierung auf Stufe VCA*, VCA** oder VCA-P: Das Zertifikat wird nach einem Audit von einer anerkannten Zertifizierungsstelle ausgestellt.",
    "dd.vca_base_dur": "1 Tag",
    "dd.vca_base_fmt": "In Präsenz",
    "dd.vca_base_exam": "Prüfung inklusive"
  });

  /* ---------------- ROMÂNĂ ---------------- */
  m("ro", {
    "a11y.skip": "Salt la conținut",
    "util.badge": "Formare în securitate · Anderlecht · Bruxelles și Valonia",
    "nav.formations": "Cursuri",
    "nav.all_formations": "Vedeți toate cursurile", "nav.all_formations_desc": "Catalogul complet",
    "dd.vca_base": "VCA de bază", "dd.vca_base_desc": "Fundamentele securității pe șantier",
    "dd.vca_hier": "VCA pentru personalul de conducere", "dd.vca_hier_desc": "Pentru conducere și responsabili",
    "dd.nacelle": "Nacelă elevatoare", "dd.nacelle_desc": "Operarea în siguranță a PLE",
    "dd.nacelle_full": "Formare nacele elevatoare", "dd.nacelle_dur": "1 zi", "dd.nacelle_fmt": "Teorie + practică",
    "dd.nacelle_langs": "Franceză · Neerlandeză · Engleză",
    "dd.nacelle_summary": "Dezvoltați competențele necesare pentru a utiliza nacelele elevatoare în siguranță, eficient și responsabil într-un mediu profesional.",
    "dd.fibre": "Fibră optică", "dd.fibre_desc": "Instalare și racordare",
    "dd.beps": "BEPS — Prim ajutor", "dd.beps_desc": "Gesturile care salvează vieți",
    "dd.beps_full": "Brevetul European de Prim Ajutor", "dd.beps_dur": "15 ore", "dd.beps_fmt": "În principal practică",
    "dd.beps_langs": "Franceză · Neerlandeză · Engleză",
    "dd.beps_summary": "Învățați, în 15 ore, să protejați, să alertați 112 și să ajutați o victimă până la sosirea profesioniștilor: resuscitare, defibrilare, poziția laterală de siguranță, hemoragii, sufocare, stări de rău și arsuri.",
    "dd.diiso": "Diizocianați & substanțe periculoase", "dd.diiso_desc": "Manipulare conform reglementărilor",
    "nav.vca_entreprise": "VCA pentru companii", "nav.peb": "PEB Valonia & Bruxelles",
    "nav.coordination": "Coordonare", "nav.certificat": "Certificat", "nav.agenda": "Program", "nav.avis": "Recenzii",
    "header.contact": "Contact", "header.register": "Înscriere", "header.book": "Rezervați un loc", "header.book_short": "Rezervați",
    "aria.open_menu": "Deschideți meniul", "aria.close_menu": "Închideți meniul", "aria.choose_lang": "Alegeți limba",
    "footer.cta_eyebrow": "Începem când doriți",
    "footer.cta_title": "Gata să <span class=\"hl\">vă protejați echipele</span>?",
    "footer.cta_text": "Rezervați o sesiune sau cereți o ofertă personalizată — răspuns rapid, fără angajament.",
    "footer.cta_btn": "Înscrieți-vă la un curs",
    "footer.loc": "Anderlecht · Belgia", "footer.tagline": "Securitate & certificări VCA",
    "footer.pitch": "Siguranța echipelor dvs. începe cu <span class=\"hl\">formarea potrivită.</span>",
    "footer.col_services": "Serviciile noastre", "footer.label_phone": "Telefon", "footer.label_email": "E-mail",
    "footer.label_address": "Adresă", "footer.col_hours": "Program de lucru",
    "footer.mon": "Luni", "footer.tue": "Marți", "footer.wed": "Miercuri", "footer.thu": "Joi",
    "footer.fri": "Vineri", "footer.sat": "Sâmbătă", "footer.sun": "Duminică", "footer.closed": "Închis",
    "footer.status_open": "DESCHIS ACUM", "footer.status_closed": "ÎNCHIS ACUM",
    "footer.legal_mentions": "Mențiuni legale", "footer.legal_privacy": "Politica de confidențialitate",
    "footer.legal_terms": "Termeni și condiții", "footer.rights": "Toate drepturile rezervate.",
    "dd.vca_base_full": "Curs VCA de bază",
    "dd.vca_base_summary": "Stăpâniți regulile fundamentale de siguranță la locul de muncă și pregătiți-vă pentru examenul VCA de bază, cu prezență fizică la Anderlecht (Bruxelles), examen inclus.",
    "dd.vca_entreprise_desc": "Sprijin pentru certificarea VCA a companiei dumneavoastră",
    "dd.vca_entreprise_full": "VCA pentru companii — sprijin pentru certificarea VCA a companiei dumneavoastră",
    "dd.vca_entreprise_summary": "Wisy Safety sprijină compania dumneavoastră în procesul de certificare VCA la nivelul VCA*, VCA** sau VCA-P: certificatul este eliberat de un organism de certificare recunoscut, după un audit.",
    "dd.vca_base_dur": "1 zi",
    "dd.vca_base_fmt": "Față în față",
    "dd.vca_base_exam": "Examen inclus"
  });

  /* ---------------- ITALIANO ---------------- */
  m("it", {
    "a11y.skip": "Vai al contenuto",
    "util.badge": "Formazione sicurezza · Anderlecht · Bruxelles e Vallonia",
    "nav.formations": "Corsi",
    "nav.all_formations": "Vedi tutti i corsi", "nav.all_formations_desc": "Il catalogo completo",
    "dd.vca_base": "VCA base", "dd.vca_base_desc": "I fondamentali della sicurezza in cantiere",
    "dd.vca_hier": "VCA per responsabili", "dd.vca_hier_desc": "Per dirigenti e responsabili",
    "dd.nacelle": "Piattaforma elevatrice", "dd.nacelle_desc": "Guida in sicurezza delle PLE",
    "dd.nacelle_full": "Formazione piattaforme elevatrici", "dd.nacelle_dur": "1 giorno", "dd.nacelle_fmt": "Teoria + pratica",
    "dd.nacelle_langs": "Francese · Olandese · Inglese",
    "dd.nacelle_summary": "Sviluppa le competenze necessarie per utilizzare le piattaforme elevatrici in modo sicuro, efficace e responsabile in un ambiente professionale.",
    "dd.fibre": "Fibra ottica", "dd.fibre_desc": "Installazione e giunzione",
    "dd.beps": "BEPS — Primo soccorso", "dd.beps_desc": "I gesti che salvano la vita",
    "dd.beps_full": "Brevetto Europeo di Primo Soccorso", "dd.beps_dur": "15 ore", "dd.beps_fmt": "Prevalentemente pratico",
    "dd.beps_langs": "Francese · Olandese · Inglese",
    "dd.beps_summary": "Impara, in 15 ore, a proteggere, allertare il 112 e soccorrere una vittima in attesa dei professionisti: rianimazione, defibrillazione, posizione laterale di sicurezza, emorragie, soffocamento, malori e ustioni.",
    "dd.diiso": "Diisocianati & sostanze pericolose", "dd.diiso_desc": "Manipolazione conforme alle normative",
    "nav.vca_entreprise": "VCA aziende", "nav.peb": "PEB Vallonia & Bruxelles",
    "nav.coordination": "Coordinamento", "nav.certificat": "Certificato", "nav.agenda": "Calendario", "nav.avis": "Recensioni",
    "header.contact": "Contatti", "header.register": "Iscriviti", "header.book": "Prenota un posto", "header.book_short": "Prenota",
    "aria.open_menu": "Apri il menu", "aria.close_menu": "Chiudi il menu", "aria.choose_lang": "Scegli la lingua",
    "footer.cta_eyebrow": "Si comincia quando vuoi",
    "footer.cta_title": "Pronto a <span class=\"hl\">proteggere i tuoi team</span>?",
    "footer.cta_text": "Prenota una sessione o richiedi un preventivo su misura — risposta rapida, senza impegno.",
    "footer.cta_btn": "Iscriviti a un corso",
    "footer.loc": "Anderlecht · Belgio", "footer.tagline": "Sicurezza & certificazioni VCA",
    "footer.pitch": "La sicurezza dei tuoi team parte dalla <span class=\"hl\">formazione giusta.</span>",
    "footer.col_services": "I nostri servizi", "footer.label_phone": "Telefono", "footer.label_email": "E-mail",
    "footer.label_address": "Indirizzo", "footer.col_hours": "Orari di apertura",
    "footer.mon": "Lunedì", "footer.tue": "Martedì", "footer.wed": "Mercoledì", "footer.thu": "Giovedì",
    "footer.fri": "Venerdì", "footer.sat": "Sabato", "footer.sun": "Domenica", "footer.closed": "Chiuso",
    "footer.status_open": "ATTUALMENTE APERTO", "footer.status_closed": "ATTUALMENTE CHIUSO",
    "footer.legal_mentions": "Note legali", "footer.legal_privacy": "Informativa sulla privacy",
    "footer.legal_terms": "Termini e condizioni", "footer.rights": "Tutti i diritti riservati.",
    "dd.vca_base_full": "Corso VCA base",
    "dd.vca_base_summary": "Padroneggia le regole fondamentali di sicurezza sul lavoro e preparati all'esame VCA base, in presenza ad Anderlecht (Bruxelles), esame incluso.",
    "dd.vca_entreprise_desc": "Supporto per la certificazione VCA della vostra azienda",
    "dd.vca_entreprise_full": "VCA aziende — supporto per la certificazione VCA della vostra azienda",
    "dd.vca_entreprise_summary": "Wisy Safety accompagna la vostra azienda nel percorso di certificazione VCA ai livelli VCA*, VCA** o VCA-P: il certificato è rilasciato da un organismo di certificazione riconosciuto, dopo un audit.",
    "dd.vca_base_dur": "1 giorno",
    "dd.vca_base_fmt": "In presenza",
    "dd.vca_base_exam": "Esame incluso"
  });

  /* ---------------- SLOVENŠČINA ---------------- */
  m("sl", {
    "a11y.skip": "Na vsebino",
    "util.badge": "Varnostno usposabljanje · Anderlecht · Bruselj in Valonija",
    "nav.formations": "Usposabljanja",
    "nav.all_formations": "Oglejte si vsa usposabljanja", "nav.all_formations_desc": "Celoten katalog",
    "dd.vca_base": "VCA osnovni", "dd.vca_base_desc": "Osnove varnosti na gradbišču",
    "dd.vca_hier": "VCA za vodstvo", "dd.vca_hier_desc": "Za vodstvo in odgovorne osebe",
    "dd.nacelle": "Dvižna ploščad", "dd.nacelle_desc": "Varno upravljanje dvižnih ploščadi",
    "dd.nacelle_full": "Usposabljanje za dvižne ploščadi", "dd.nacelle_dur": "1 dan", "dd.nacelle_fmt": "Teorija + praksa",
    "dd.nacelle_langs": "Francoščina · Nizozemščina · Angleščina",
    "dd.nacelle_summary": "Razvijajte veščine, potrebne za varno, učinkovito in odgovorno uporabo dvižnih ploščadi v poklicnem okolju.",
    "dd.fibre": "Optična vlakna", "dd.fibre_desc": "Namestitev in priključitev",
    "dd.beps": "BEPS — Prva pomoč", "dd.beps_desc": "Ukrepi, ki rešujejo življenja",
    "dd.beps_full": "Evropsko spričevalo prve pomoči", "dd.beps_dur": "15 ur", "dd.beps_fmt": "Pretežno praktično",
    "dd.beps_langs": "Francoščina · Nizozemščina · Angleščina",
    "dd.beps_summary": "V 15 urah se naučite zaščititi, poklicati 112 in oskrbeti ponesrečenca do prihoda strokovnjakov: oživljanje, defibrilacijo, stabilni bočni položaj, krvavitve, zadušitev, slabosti in opekline.",
    "dd.diiso": "Diizocianati in nevarne snovi", "dd.diiso_desc": "Ravnanje v skladu s predpisi",
    "nav.vca_entreprise": "VCA za podjetja", "nav.peb": "PEB Valonija in Bruselj",
    "nav.coordination": "Koordinacija", "nav.certificat": "Certifikat", "nav.agenda": "Urnik", "nav.avis": "Mnenja",
    "header.contact": "Kontakt", "header.register": "Prijava", "header.book": "Rezervirajte mesto", "header.book_short": "Rezervirajte",
    "aria.open_menu": "Odpri meni", "aria.close_menu": "Zapri meni", "aria.choose_lang": "Izberite jezik",
    "footer.cta_eyebrow": "Začnemo, kadar želite",
    "footer.cta_title": "Ste pripravljeni <span class=\"hl\">poskrbeti za varnost ekip</span>?",
    "footer.cta_text": "Rezervirajte termin ali zahtevajte prilagojeno ponudbo — hiter odgovor, brez obveznosti.",
    "footer.cta_btn": "Prijavite se na usposabljanje",
    "footer.loc": "Anderlecht · Belgija", "footer.tagline": "Varnost in certifikati VCA",
    "footer.pitch": "Varnost vaših ekip se začne s <span class=\"hl\">pravim usposabljanjem.</span>",
    "footer.col_services": "Naše storitve", "footer.label_phone": "Telefon", "footer.label_email": "E-pošta",
    "footer.label_address": "Naslov", "footer.col_hours": "Delovni čas",
    "footer.mon": "Ponedeljek", "footer.tue": "Torek", "footer.wed": "Sreda", "footer.thu": "Četrtek",
    "footer.fri": "Petek", "footer.sat": "Sobota", "footer.sun": "Nedelja", "footer.closed": "Zaprto",
    "footer.status_open": "TRENUTNO ODPRTO", "footer.status_closed": "TRENUTNO ZAPRTO",
    "footer.legal_mentions": "Pravno obvestilo", "footer.legal_privacy": "Politika zasebnosti",
    "footer.legal_terms": "Splošni pogoji", "footer.rights": "Vse pravice pridržane.",
    "dd.vca_base_full": "Usposabljanje VCA osnovni",
    "dd.vca_base_summary": "Osvojite temeljna pravila varnosti pri delu in se pripravite na izpit VCA osnovni, v živo v Anderlechtu (Bruselj), izpit vključen.",
    "dd.vca_entreprise_desc": "Podpora pri certificiranju VCA vašega podjetja",
    "dd.vca_entreprise_full": "VCA za podjetja — podpora pri certificiranju VCA vašega podjetja",
    "dd.vca_entreprise_summary": "Wisy Safety podpira vaše podjetje pri certifikaciji VCA na ravni VCA*, VCA** ali VCA-P: certifikat izda priznani certifikacijski organ po presoji.",
    "dd.vca_base_dur": "1 dan",
    "dd.vca_base_fmt": "V živo",
    "dd.vca_base_exam": "Izpit vključen"
  });

  /* Centre d'aide (FAQ) — libellé du lien vers faq.html (pied de page + menu mobile). */
  m("fr", { "footer.faq": "Centre d'aide" });
  m("en", { "footer.faq": "Help centre" });
  m("nl", { "footer.faq": "Helpcentrum" });
  m("af", { "footer.faq": "Hulpsentrum" });
  m("ar", { "footer.faq": "مركز المساعدة" });
  m("bg", { "footer.faq": "Помощен център" });
  m("de", { "footer.faq": "Hilfe-Center" });
  m("ro", { "footer.faq": "Centru de ajutor" });
  m("it", { "footer.faq": "Centro assistenza" });
  m("sl", { "footer.faq": "Center za pomoč" });

  /* Libellés d'accessibilité communs (logo, navigation, menu mobile, liens légaux) et libellé « TVA » du pied de page.
     Le numéro de TVA lui-même (BE0XXX.XXX.XXX) n'est pas un texte : il reste tel quel dans le HTML. */
  m("fr", { "aria.home": "Wisy Safety — accueil", "aria.main_nav": "Navigation principale", "aria.mobile_menu": "Menu mobile", "aria.legal_nav": "Liens légaux", "footer.vat": "TVA" });
  m("en", { "aria.home": "Wisy Safety — home", "aria.main_nav": "Main navigation", "aria.mobile_menu": "Mobile menu", "aria.legal_nav": "Legal information", "footer.vat": "VAT" });
  m("nl", { "aria.home": "Wisy Safety — startpagina", "aria.main_nav": "Hoofdnavigatie", "aria.mobile_menu": "Mobiel menu", "aria.legal_nav": "Juridische informatie", "footer.vat": "BTW" });
  m("af", { "aria.home": "Wisy Safety — tuisblad", "aria.main_nav": "Hoofnavigasie", "aria.mobile_menu": "Mobiele kieslys", "aria.legal_nav": "Regsinligting", "footer.vat": "BTW" });
  m("ar", { "aria.home": "Wisy Safety — الصفحة الرئيسية", "aria.main_nav": "التنقل الرئيسي", "aria.mobile_menu": "قائمة الجوال", "aria.legal_nav": "المعلومات القانونية", "footer.vat": "ضريبة القيمة المضافة" });
  m("bg", { "aria.home": "Wisy Safety — начало", "aria.main_nav": "Основна навигация", "aria.mobile_menu": "Мобилно меню", "aria.legal_nav": "Правна информация", "footer.vat": "ДДС" });
  m("de", { "aria.home": "Wisy Safety — Startseite", "aria.main_nav": "Hauptnavigation", "aria.mobile_menu": "Mobiles Menü", "aria.legal_nav": "Rechtliche Informationen", "footer.vat": "MwSt." });
  m("ro", { "aria.home": "Wisy Safety — pagina principală", "aria.main_nav": "Navigare principală", "aria.mobile_menu": "Meniu mobil", "aria.legal_nav": "Informații juridice", "footer.vat": "TVA" });
  m("it", { "aria.home": "Wisy Safety — home", "aria.main_nav": "Navigazione principale", "aria.mobile_menu": "Menu mobile", "aria.legal_nav": "Informazioni legali", "footer.vat": "IVA" });
  m("sl", { "aria.home": "Wisy Safety — domača stran", "aria.main_nav": "Glavna navigacija", "aria.mobile_menu": "Mobilni meni", "aria.legal_nav": "Pravne informacije", "footer.vat": "DDV" });

  /* Formulaires : champ piège anti-spam (invisible) et messages d'envoi communs (js/forms.js : contact, coordination, test PEB). */
  m("fr", {
    "form.hp_label": "Ne remplissez pas ce champ",
    "form.ref": "Référence : {ref}.",
    "form.invalid": "Certains champs sont incomplets ou invalides : vérifiez-les puis réessayez.",
    "form.rate": "Trop de demandes envoyées depuis cette adresse e-mail. Réessayez dans une heure ou appelez-nous au +32 2 318 86 59.",
    "form.busy": "Beaucoup de demandes en même temps : réessayez dans quelques secondes.",
    "form.retry": "Réessayer",
    "form.by_mail": "Envoyer par e-mail",
    "form.by_phone": "Appeler le +32 2 318 86 59",
    "form.kept": "Vos informations restent dans le formulaire."
  });
  m("en", {
    "form.hp_label": "Do not fill in this field",
    "form.ref": "Reference: {ref}.",
    "form.invalid": "Some fields are incomplete or invalid: please check them and try again.",
    "form.rate": "Too many requests have been sent from this email address. Please try again in an hour or call us on +32 2 318 86 59.",
    "form.busy": "Many requests at the same time: please try again in a few seconds.",
    "form.retry": "Try again",
    "form.by_mail": "Send by email",
    "form.by_phone": "Call +32 2 318 86 59",
    "form.kept": "Your information is still in the form."
  });
  m("nl", {
    "form.hp_label": "Vul dit veld niet in",
    "form.ref": "Referentie: {ref}.",
    "form.invalid": "Sommige velden zijn onvolledig of ongeldig: controleer ze en probeer opnieuw.",
    "form.rate": "Er zijn te veel aanvragen verstuurd vanaf dit e-mailadres. Probeer het over een uur opnieuw of bel ons op +32 2 318 86 59.",
    "form.busy": "Veel aanvragen tegelijk: probeer het over enkele seconden opnieuw.",
    "form.retry": "Opnieuw proberen",
    "form.by_mail": "Per e-mail versturen",
    "form.by_phone": "Bel +32 2 318 86 59",
    "form.kept": "Uw gegevens blijven in het formulier staan."
  });
  m("af", {
    "form.hp_label": "Moenie hierdie veld invul nie",
    "form.ref": "Verwysing: {ref}.",
    "form.invalid": "Sommige velde is onvolledig of ongeldig: kontroleer dit en probeer weer.",
    "form.rate": "Te veel versoeke is vanaf hierdie e-posadres gestuur. Probeer oor 'n uur weer of bel ons by +32 2 318 86 59.",
    "form.busy": "Baie versoeke gelyktydig: probeer oor 'n paar sekondes weer.",
    "form.retry": "Probeer weer",
    "form.by_mail": "Stuur per e-pos",
    "form.by_phone": "Bel +32 2 318 86 59",
    "form.kept": "U inligting bly in die vorm."
  });
  m("ar", {
    "form.hp_label": "لا تملأ هذا الحقل",
    "form.ref": "المرجع: {ref}.",
    "form.invalid": "بعض الحقول غير مكتملة أو غير صالحة: يرجى التحقق منها ثم إعادة المحاولة.",
    "form.rate": "تم إرسال عدد كبير جدًا من الطلبات من عنوان البريد الإلكتروني هذا. أعيدوا المحاولة بعد ساعة أو اتصلوا بنا على +32 2 318 86 59.",
    "form.busy": "عدد كبير من الطلبات في الوقت نفسه: أعيدوا المحاولة بعد بضع ثوانٍ.",
    "form.retry": "إعادة المحاولة",
    "form.by_mail": "الإرسال بالبريد الإلكتروني",
    "form.by_phone": "الاتصال على +32 2 318 86 59",
    "form.kept": "تبقى معلوماتكم في النموذج."
  });
  m("bg", {
    "form.hp_label": "Не попълвайте това поле",
    "form.ref": "Номер: {ref}.",
    "form.invalid": "Някои полета са непълни или невалидни: проверете ги и опитайте отново.",
    "form.rate": "От този имейл адрес са изпратени твърде много заявки. Опитайте отново след час или ни се обадете на +32 2 318 86 59.",
    "form.busy": "Много заявки едновременно: опитайте отново след няколко секунди.",
    "form.retry": "Опитайте отново",
    "form.by_mail": "Изпратете по имейл",
    "form.by_phone": "Обадете се на +32 2 318 86 59",
    "form.kept": "Данните ви остават във формуляра."
  });
  m("de", {
    "form.hp_label": "Dieses Feld bitte nicht ausfüllen",
    "form.ref": "Referenz: {ref}.",
    "form.invalid": "Einige Felder sind unvollständig oder ungültig: Bitte prüfen Sie sie und versuchen Sie es erneut.",
    "form.rate": "Von dieser E-Mail-Adresse wurden zu viele Anfragen gesendet. Versuchen Sie es in einer Stunde erneut oder rufen Sie uns unter +32 2 318 86 59 an.",
    "form.busy": "Viele Anfragen gleichzeitig: Bitte versuchen Sie es in einigen Sekunden erneut.",
    "form.retry": "Erneut versuchen",
    "form.by_mail": "Per E-Mail senden",
    "form.by_phone": "+32 2 318 86 59 anrufen",
    "form.kept": "Ihre Angaben bleiben im Formular erhalten."
  });
  m("ro", {
    "form.hp_label": "Nu completați acest câmp",
    "form.ref": "Referință: {ref}.",
    "form.invalid": "Unele câmpuri sunt incomplete sau nevalide: verificați-le și încercați din nou.",
    "form.rate": "Prea multe cereri trimise de la această adresă de e-mail. Încercați din nou peste o oră sau sunați-ne la +32 2 318 86 59.",
    "form.busy": "Multe cereri în același timp: încercați din nou peste câteva secunde.",
    "form.retry": "Încercați din nou",
    "form.by_mail": "Trimiteți prin e-mail",
    "form.by_phone": "Sunați la +32 2 318 86 59",
    "form.kept": "Informațiile dumneavoastră rămân în formular."
  });
  m("it", {
    "form.hp_label": "Non compilare questo campo",
    "form.ref": "Riferimento: {ref}.",
    "form.invalid": "Alcuni campi sono incompleti o non validi: controllali e riprova.",
    "form.rate": "Troppe richieste inviate da questo indirizzo e-mail. Riprova tra un'ora o chiamaci al +32 2 318 86 59.",
    "form.busy": "Molte richieste contemporaneamente: riprova tra qualche secondo.",
    "form.retry": "Riprova",
    "form.by_mail": "Invia per e-mail",
    "form.by_phone": "Chiama il +32 2 318 86 59",
    "form.kept": "Le tue informazioni restano nel modulo."
  });
  m("sl", {
    "form.hp_label": "Tega polja ne izpolnjujte",
    "form.ref": "Referenca: {ref}.",
    "form.invalid": "Nekatera polja so nepopolna ali neveljavna: preverite jih in poskusite znova.",
    "form.rate": "S tega e-poštnega naslova je bilo poslanih preveč zahtev. Poskusite znova čez eno uro ali nas pokličite na +32 2 318 86 59.",
    "form.busy": "Hkrati je veliko zahtev: poskusite znova čez nekaj sekund.",
    "form.retry": "Poskusi znova",
    "form.by_mail": "Pošlji po e-pošti",
    "form.by_phone": "Pokliči +32 2 318 86 59",
    "form.kept": "Vaši podatki ostanejo v obrazcu."
  });

  /* ---------------- Consentement aux cookies (bandeau, centre de préférences, encart carte) ----------------
     Lus par js/cookie-consent.js et par l'encart « contenu soumis à autorisation » de index.html. */
  m("fr", {
    "cookies.banner_aria": "Consentement aux cookies",
    "cookies.banner_title": "Votre vie privée, votre choix",
    "cookies.banner_text": "Nous utilisons des cookies nécessaires au bon fonctionnement de Wisy Safety. Avec votre accord, nous pouvons également utiliser des cookies de mesure d’audience et d’autres technologies afin d’améliorer votre expérience.",
    "cookies.privacy_link": "En savoir plus sur notre politique de confidentialité",
    "cookies.reject": "Tout refuser",
    "cookies.customize": "Personnaliser",
    "cookies.accept": "Tout accepter",
    "cookies.modal_title": "Préférences de confidentialité",
    "cookies.close": "Fermer",
    "cookies.modal_intro": "Choisissez les catégories de cookies que vous souhaitez autoriser. Les cookies strictement nécessaires au fonctionnement du site restent toujours actifs.",
    "cookies.save": "Enregistrer mes choix",
    "cookies.always_on": "Toujours actif",
    "cookies.cat_necessary_title": "Cookies nécessaires",
    "cookies.cat_necessary_desc": "Indispensables au fonctionnement, à la sécurité et aux fonctionnalités essentielles du site.",
    "cookies.cat_analytics_title": "Mesure d'audience",
    "cookies.cat_analytics_desc": "Nous aide à comprendre comment le site est utilisé afin d'améliorer ses performances et son contenu.",
    "cookies.cat_functional_title": "Fonctionnalités",
    "cookies.cat_functional_desc": "Permet d'activer certaines fonctionnalités supplémentaires et de mémoriser vos préférences.",
    "cookies.cat_marketing_title": "Marketing",
    "cookies.cat_marketing_desc": "Permet de mesurer l'efficacité de nos campagnes et, le cas échéant, de personnaliser certaines communications.",
    "cookies.footer_link": "Préférences cookies",
    "cookies.gate_text": "Ce contenu nécessite votre autorisation.",
    "cookies.gate_btn": "Modifier mes préférences"
  });
  m("en", {
    "cookies.banner_aria": "Cookie consent",
    "cookies.banner_title": "Your privacy, your choice",
    "cookies.banner_text": "We use cookies that are necessary for Wisy Safety to work properly. With your consent, we may also use audience-measurement cookies and other technologies to improve your experience.",
    "cookies.privacy_link": "Learn more about our privacy policy",
    "cookies.reject": "Reject all",
    "cookies.customize": "Customise",
    "cookies.accept": "Accept all",
    "cookies.modal_title": "Privacy preferences",
    "cookies.close": "Close",
    "cookies.modal_intro": "Choose which categories of cookies you want to allow. Cookies that are strictly necessary for the site to work always remain active.",
    "cookies.save": "Save my choices",
    "cookies.always_on": "Always active",
    "cookies.cat_necessary_title": "Necessary cookies",
    "cookies.cat_necessary_desc": "Essential for the site’s operation, security and core features.",
    "cookies.cat_analytics_title": "Audience measurement",
    "cookies.cat_analytics_desc": "Helps us understand how the site is used so that we can improve its performance and content.",
    "cookies.cat_functional_title": "Features",
    "cookies.cat_functional_desc": "Lets us enable certain additional features and remember your preferences.",
    "cookies.cat_marketing_title": "Marketing",
    "cookies.cat_marketing_desc": "Lets us measure the effectiveness of our campaigns and, where applicable, personalise certain communications.",
    "cookies.footer_link": "Cookie preferences",
    "cookies.gate_text": "This content requires your permission.",
    "cookies.gate_btn": "Change my preferences"
  });
  m("nl", {
    "cookies.banner_aria": "Toestemming voor cookies",
    "cookies.banner_title": "Uw privacy, uw keuze",
    "cookies.banner_text": "Wij gebruiken cookies die nodig zijn voor de goede werking van Wisy Safety. Met uw toestemming kunnen wij ook analytische cookies en andere technologieën gebruiken om uw ervaring te verbeteren.",
    "cookies.privacy_link": "Meer informatie over ons privacybeleid",
    "cookies.reject": "Alles weigeren",
    "cookies.customize": "Aanpassen",
    "cookies.accept": "Alles accepteren",
    "cookies.modal_title": "Privacyvoorkeuren",
    "cookies.close": "Sluiten",
    "cookies.modal_intro": "Kies welke categorieën cookies u wilt toestaan. Cookies die strikt noodzakelijk zijn voor de werking van de site blijven altijd actief.",
    "cookies.save": "Mijn keuzes opslaan",
    "cookies.always_on": "Altijd actief",
    "cookies.cat_necessary_title": "Noodzakelijke cookies",
    "cookies.cat_necessary_desc": "Onmisbaar voor de werking, de beveiliging en de essentiële functies van de site.",
    "cookies.cat_analytics_title": "Bezoekersmeting",
    "cookies.cat_analytics_desc": "Helpt ons te begrijpen hoe de site wordt gebruikt, zodat we de prestaties en de inhoud ervan kunnen verbeteren.",
    "cookies.cat_functional_title": "Functionaliteiten",
    "cookies.cat_functional_desc": "Maakt het mogelijk bepaalde extra functies te activeren en uw voorkeuren te onthouden.",
    "cookies.cat_marketing_title": "Marketing",
    "cookies.cat_marketing_desc": "Maakt het mogelijk de doeltreffendheid van onze campagnes te meten en, in voorkomend geval, bepaalde communicatie te personaliseren.",
    "cookies.footer_link": "Cookievoorkeuren",
    "cookies.gate_text": "Voor deze inhoud is uw toestemming vereist.",
    "cookies.gate_btn": "Mijn voorkeuren wijzigen"
  });
  m("af", {
    "cookies.banner_aria": "Koekietoestemming",
    "cookies.banner_title": "U privaatheid, u keuse",
    "cookies.banner_text": "Ons gebruik koekies wat nodig is vir die behoorlike werking van Wisy Safety. Met u toestemming kan ons ook analitiese koekies en ander tegnologieë gebruik om u ervaring te verbeter.",
    "cookies.privacy_link": "Lees meer oor ons privaatheidsbeleid",
    "cookies.reject": "Weier alles",
    "cookies.customize": "Pasmaak",
    "cookies.accept": "Aanvaar alles",
    "cookies.modal_title": "Privaatheidsvoorkeure",
    "cookies.close": "Maak toe",
    "cookies.modal_intro": "Kies watter kategorieë koekies u wil toelaat. Koekies wat streng noodsaaklik is vir die werking van die webwerf bly altyd aktief.",
    "cookies.save": "Stoor my keuses",
    "cookies.always_on": "Altyd aktief",
    "cookies.cat_necessary_title": "Noodsaaklike koekies",
    "cookies.cat_necessary_desc": "Onontbeerlik vir die werking, die veiligheid en die noodsaaklike funksies van die webwerf.",
    "cookies.cat_analytics_title": "Besoekermeting",
    "cookies.cat_analytics_desc": "Help ons verstaan hoe die webwerf gebruik word, sodat ons die werkverrigting en inhoud daarvan kan verbeter.",
    "cookies.cat_functional_title": "Funksionaliteite",
    "cookies.cat_functional_desc": "Maak dit moontlik om sekere ekstra funksies te aktiveer en u voorkeure te onthou.",
    "cookies.cat_marketing_title": "Bemarking",
    "cookies.cat_marketing_desc": "Maak dit moontlik om die doeltreffendheid van ons veldtogte te meet en, waar van toepassing, sekere kommunikasie te verpersoonlik.",
    "cookies.footer_link": "Koekievoorkeure",
    "cookies.gate_text": "Hierdie inhoud vereis u toestemming.",
    "cookies.gate_btn": "Verander my voorkeure"
  });
  m("ar", {
    "cookies.banner_aria": "الموافقة على ملفات تعريف الارتباط",
    "cookies.banner_title": "خصوصيتك، اختيارك",
    "cookies.banner_text": "نستخدم ملفات تعريف الارتباط اللازمة لحسن عمل Wisy Safety. وبموافقتك، يمكننا أيضًا استخدام ملفات تعريف الارتباط التحليلية وتقنيات أخرى لتحسين تجربتك.",
    "cookies.privacy_link": "اعرف المزيد عن سياسة الخصوصية لدينا",
    "cookies.reject": "رفض الكل",
    "cookies.customize": "تخصيص",
    "cookies.accept": "قبول الكل",
    "cookies.modal_title": "تفضيلات الخصوصية",
    "cookies.close": "إغلاق",
    "cookies.modal_intro": "اختر فئات ملفات تعريف الارتباط التي تريد السماح بها. تبقى ملفات تعريف الارتباط الضرورية تمامًا لتشغيل الموقع نشطة دائمًا.",
    "cookies.save": "حفظ اختياراتي",
    "cookies.always_on": "نشطة دائمًا",
    "cookies.cat_necessary_title": "ملفات تعريف الارتباط الضرورية",
    "cookies.cat_necessary_desc": "لا غنى عنها لتشغيل الموقع وأمنه ووظائفه الأساسية.",
    "cookies.cat_analytics_title": "قياس الزيارات",
    "cookies.cat_analytics_desc": "تساعدنا على فهم كيفية استخدام الموقع لتحسين أدائه ومحتواه.",
    "cookies.cat_functional_title": "الوظائف",
    "cookies.cat_functional_desc": "تتيح تفعيل بعض الوظائف الإضافية وتذكّر تفضيلاتك.",
    "cookies.cat_marketing_title": "التسويق",
    "cookies.cat_marketing_desc": "تتيح قياس فعالية حملاتنا، وعند الاقتضاء، تخصيص بعض الرسائل.",
    "cookies.footer_link": "تفضيلات ملفات تعريف الارتباط",
    "cookies.gate_text": "يتطلب هذا المحتوى موافقتك.",
    "cookies.gate_btn": "تعديل تفضيلاتي"
  });
  m("bg", {
    "cookies.banner_aria": "Съгласие за бисквитки",
    "cookies.banner_title": "Вашата поверителност, вашият избор",
    "cookies.banner_text": "Използваме бисквитки, необходими за правилното функциониране на Wisy Safety. С вашето съгласие можем да използваме и бисквитки за измерване на аудиторията и други технологии, за да подобрим вашето изживяване.",
    "cookies.privacy_link": "Научете повече за нашата политика за поверителност",
    "cookies.reject": "Отказ на всички",
    "cookies.customize": "Персонализиране",
    "cookies.accept": "Приемане на всички",
    "cookies.modal_title": "Предпочитания за поверителност",
    "cookies.close": "Затваряне",
    "cookies.modal_intro": "Изберете категориите бисквитки, които искате да разрешите. Строго необходимите за работата на сайта бисквитки остават винаги активни.",
    "cookies.save": "Запазване на избора ми",
    "cookies.always_on": "Винаги активни",
    "cookies.cat_necessary_title": "Необходими бисквитки",
    "cookies.cat_necessary_desc": "Незаменими за работата, сигурността и основните функции на сайта.",
    "cookies.cat_analytics_title": "Измерване на аудиторията",
    "cookies.cat_analytics_desc": "Помага ни да разберем как се използва сайтът, за да подобрим неговата ефективност и съдържание.",
    "cookies.cat_functional_title": "Функционалности",
    "cookies.cat_functional_desc": "Позволява активирането на определени допълнителни функции и запомнянето на вашите предпочитания.",
    "cookies.cat_marketing_title": "Маркетинг",
    "cookies.cat_marketing_desc": "Позволява да измерваме ефективността на нашите кампании и при необходимост да персонализираме някои съобщения.",
    "cookies.footer_link": "Предпочитания за бисквитки",
    "cookies.gate_text": "Това съдържание изисква вашето разрешение.",
    "cookies.gate_btn": "Промяна на предпочитанията ми"
  });
  m("de", {
    "cookies.banner_aria": "Cookie-Einwilligung",
    "cookies.banner_title": "Ihre Privatsphäre, Ihre Entscheidung",
    "cookies.banner_text": "Wir verwenden Cookies, die für den einwandfreien Betrieb von Wisy Safety erforderlich sind. Mit Ihrer Einwilligung können wir außerdem Cookies zur Reichweitenmessung und andere Technologien einsetzen, um Ihr Erlebnis zu verbessern.",
    "cookies.privacy_link": "Mehr zu unserer Datenschutzerklärung",
    "cookies.reject": "Alle ablehnen",
    "cookies.customize": "Anpassen",
    "cookies.accept": "Alle akzeptieren",
    "cookies.modal_title": "Datenschutzeinstellungen",
    "cookies.close": "Schließen",
    "cookies.modal_intro": "Wählen Sie die Cookie-Kategorien aus, die Sie zulassen möchten. Für den Betrieb der Website unbedingt erforderliche Cookies bleiben immer aktiv.",
    "cookies.save": "Meine Auswahl speichern",
    "cookies.always_on": "Immer aktiv",
    "cookies.cat_necessary_title": "Notwendige Cookies",
    "cookies.cat_necessary_desc": "Unverzichtbar für den Betrieb, die Sicherheit und die wesentlichen Funktionen der Website.",
    "cookies.cat_analytics_title": "Reichweitenmessung",
    "cookies.cat_analytics_desc": "Hilft uns zu verstehen, wie die Website genutzt wird, damit wir Leistung und Inhalte verbessern können.",
    "cookies.cat_functional_title": "Funktionen",
    "cookies.cat_functional_desc": "Ermöglicht es, bestimmte zusätzliche Funktionen zu aktivieren und Ihre Einstellungen zu speichern.",
    "cookies.cat_marketing_title": "Marketing",
    "cookies.cat_marketing_desc": "Ermöglicht es, die Wirksamkeit unserer Kampagnen zu messen und gegebenenfalls bestimmte Mitteilungen zu personalisieren.",
    "cookies.footer_link": "Cookie-Einstellungen",
    "cookies.gate_text": "Für diesen Inhalt ist Ihre Zustimmung erforderlich.",
    "cookies.gate_btn": "Meine Einstellungen ändern"
  });
  m("ro", {
    "cookies.banner_aria": "Consimțământ pentru cookie-uri",
    "cookies.banner_title": "Confidențialitatea dvs., alegerea dvs.",
    "cookies.banner_text": "Folosim cookie-uri necesare pentru buna funcționare a Wisy Safety. Cu acordul dvs., putem folosi și cookie-uri de măsurare a audienței și alte tehnologii pentru a vă îmbunătăți experiența.",
    "cookies.privacy_link": "Aflați mai multe despre politica noastră de confidențialitate",
    "cookies.reject": "Refuzați tot",
    "cookies.customize": "Personalizați",
    "cookies.accept": "Acceptați tot",
    "cookies.modal_title": "Preferințe de confidențialitate",
    "cookies.close": "Închideți",
    "cookies.modal_intro": "Alegeți categoriile de cookie-uri pe care doriți să le permiteți. Cookie-urile strict necesare funcționării site-ului rămân întotdeauna active.",
    "cookies.save": "Salvați alegerile mele",
    "cookies.always_on": "Întotdeauna active",
    "cookies.cat_necessary_title": "Cookie-uri necesare",
    "cookies.cat_necessary_desc": "Indispensabile pentru funcționarea, securitatea și funcțiile esențiale ale site-ului.",
    "cookies.cat_analytics_title": "Măsurarea audienței",
    "cookies.cat_analytics_desc": "Ne ajută să înțelegem cum este utilizat site-ul pentru a-i îmbunătăți performanța și conținutul.",
    "cookies.cat_functional_title": "Funcționalități",
    "cookies.cat_functional_desc": "Permite activarea unor funcționalități suplimentare și memorarea preferințelor dvs.",
    "cookies.cat_marketing_title": "Marketing",
    "cookies.cat_marketing_desc": "Permite măsurarea eficienței campaniilor noastre și, după caz, personalizarea anumitor comunicări.",
    "cookies.footer_link": "Preferințe cookie-uri",
    "cookies.gate_text": "Acest conținut necesită acordul dvs.",
    "cookies.gate_btn": "Modificați preferințele mele"
  });
  m("it", {
    "cookies.banner_aria": "Consenso ai cookie",
    "cookies.banner_title": "La tua privacy, la tua scelta",
    "cookies.banner_text": "Utilizziamo i cookie necessari al corretto funzionamento di Wisy Safety. Con il tuo consenso, possiamo anche utilizzare cookie di misurazione dell’audience e altre tecnologie per migliorare la tua esperienza.",
    "cookies.privacy_link": "Scopri di più sulla nostra informativa sulla privacy",
    "cookies.reject": "Rifiuta tutti",
    "cookies.customize": "Personalizza",
    "cookies.accept": "Accetta tutti",
    "cookies.modal_title": "Preferenze sulla privacy",
    "cookies.close": "Chiudi",
    "cookies.modal_intro": "Scegli le categorie di cookie che vuoi autorizzare. I cookie strettamente necessari al funzionamento del sito restano sempre attivi.",
    "cookies.save": "Salva le mie scelte",
    "cookies.always_on": "Sempre attivi",
    "cookies.cat_necessary_title": "Cookie necessari",
    "cookies.cat_necessary_desc": "Indispensabili per il funzionamento, la sicurezza e le funzionalità essenziali del sito.",
    "cookies.cat_analytics_title": "Misurazione dell’audience",
    "cookies.cat_analytics_desc": "Ci aiuta a capire come viene utilizzato il sito per migliorarne le prestazioni e i contenuti.",
    "cookies.cat_functional_title": "Funzionalità",
    "cookies.cat_functional_desc": "Consente di attivare alcune funzionalità aggiuntive e di memorizzare le tue preferenze.",
    "cookies.cat_marketing_title": "Marketing",
    "cookies.cat_marketing_desc": "Consente di misurare l’efficacia delle nostre campagne e, se del caso, di personalizzare alcune comunicazioni.",
    "cookies.footer_link": "Preferenze cookie",
    "cookies.gate_text": "Questo contenuto richiede la tua autorizzazione.",
    "cookies.gate_btn": "Modifica le mie preferenze"
  });
  m("sl", {
    "cookies.banner_aria": "Soglasje za piškotke",
    "cookies.banner_title": "Vaša zasebnost, vaša izbira",
    "cookies.banner_text": "Uporabljamo piškotke, ki so potrebni za pravilno delovanje spletnega mesta Wisy Safety. Z vašim soglasjem lahko uporabljamo tudi piškotke za merjenje obiskanosti in druge tehnologije, da izboljšamo vašo izkušnjo.",
    "cookies.privacy_link": "Več o naši politiki zasebnosti",
    "cookies.reject": "Zavrni vse",
    "cookies.customize": "Prilagodi",
    "cookies.accept": "Sprejmi vse",
    "cookies.modal_title": "Nastavitve zasebnosti",
    "cookies.close": "Zapri",
    "cookies.modal_intro": "Izberite kategorije piškotkov, ki jih želite dovoliti. Piškotki, ki so nujno potrebni za delovanje spletnega mesta, so vedno aktivni.",
    "cookies.save": "Shrani mojo izbiro",
    "cookies.always_on": "Vedno aktivno",
    "cookies.cat_necessary_title": "Nujni piškotki",
    "cookies.cat_necessary_desc": "Nepogrešljivi za delovanje, varnost in osnovne funkcije spletnega mesta.",
    "cookies.cat_analytics_title": "Merjenje obiskanosti",
    "cookies.cat_analytics_desc": "Pomagajo nam razumeti, kako se spletno mesto uporablja, da lahko izboljšamo njegovo delovanje in vsebino.",
    "cookies.cat_functional_title": "Funkcionalnosti",
    "cookies.cat_functional_desc": "Omogočajo vklop nekaterih dodatnih funkcij in shranjevanje vaših nastavitev.",
    "cookies.cat_marketing_title": "Trženje",
    "cookies.cat_marketing_desc": "Omogočajo merjenje učinkovitosti naših kampanj in po potrebi prilagajanje nekaterih sporočil.",
    "cookies.footer_link": "Nastavitve piškotkov",
    "cookies.gate_text": "Ta vsebina zahteva vaše dovoljenje.",
    "cookies.gate_btn": "Spremeni moje nastavitve"
  });

  /* Fiches formation 2026-10-01 (VCA Ligne hiérarchique, Diisocyanates, Fibre optique) : titre complet, résumé, faits clés de la recherche — aucun prix ni durée (non confirmés). */
  m("fr", {"dd.vca_hier_full": "Formation VCA Ligne hiérarchique (VOL-VCA)", "dd.vca_hier_summary": "Pour les chefs d'équipe et les encadrants : préparation à l'examen officiel VOL-VCA.", "dd.vca_hier_f1": "Diplôme VOL-VCA valable 10 ans", "dd.vca_hier_f2": "14 thèmes officiels", "dd.diiso_full": "Formation diisocyanates et substances dangereuses", "dd.diiso_summary": "Exigée depuis le 24 août 2023 pour l'usage industriel ou professionnel de produits à 0,1 % ou plus de diisocyanates.", "dd.diiso_f1": "Exigée depuis le 24 août 2023", "dd.diiso_f2": "Règlement (UE) 2020/1149", "dd.fibre_full": "Formation fibre optique", "dd.fibre_summary": "Raccordement, épissure par fusion et mesures OTDR, en trois niveaux et six modules.", "dd.fibre_f1": "3 niveaux · 6 modules", "dd.fibre_f2": "4 formats au choix"});
  m("en", {"dd.vca_hier_full": "VCA for Supervisors course (VOL-VCA)", "dd.vca_hier_summary": "For team leaders and supervisors: preparation for the official VOL-VCA exam.", "dd.vca_hier_f1": "VOL-VCA diploma valid for 10 years", "dd.vca_hier_f2": "14 official topics", "dd.diiso_full": "Diisocyanates and hazardous substances course", "dd.diiso_summary": "Required since 24 August 2023 for industrial or professional use of products containing 0.1% or more diisocyanates.", "dd.diiso_f1": "Required since 24 August 2023", "dd.diiso_f2": "Regulation (EU) 2020/1149", "dd.fibre_full": "Optical fibre course", "dd.fibre_summary": "Splicing, fusion splicing and OTDR testing, across three levels and six modules.", "dd.fibre_f1": "3 levels · 6 modules", "dd.fibre_f2": "4 formats to choose from"});
  m("nl", {"dd.vca_hier_full": "Opleiding VCA voor Leidinggevenden (VOL-VCA)", "dd.vca_hier_summary": "Voor ploegbazen en leidinggevenden: voorbereiding op het officiële VOL-VCA-examen.", "dd.vca_hier_f1": "VOL-VCA-diploma, 10 jaar geldig", "dd.vca_hier_f2": "14 officiële thema's", "dd.diiso_full": "Opleiding di-isocyanaten en gevaarlijke stoffen", "dd.diiso_summary": "Vereist sinds 24 augustus 2023 voor industrieel of beroepsmatig gebruik van producten met 0,1 % of meer di-isocyanaten.", "dd.diiso_f1": "Vereist sinds 24 augustus 2023", "dd.diiso_f2": "Verordening (EU) 2020/1149", "dd.fibre_full": "Opleiding glasvezel", "dd.fibre_summary": "Aansluiten, lassen door fusie en OTDR-metingen, in drie niveaus en zes modules.", "dd.fibre_f1": "3 niveaus · 6 modules", "dd.fibre_f2": "4 formats naar keuze"});
  m("af", {"dd.vca_hier_full": "Opleiding VCA vir Toesighouers (VOL-VCA)", "dd.vca_hier_summary": "Vir spanleiers en toesighouers: voorbereiding vir die amptelike VOL-VCA-eksamen.", "dd.vca_hier_f1": "VOL-VCA-diploma, 10 jaar geldig", "dd.vca_hier_f2": "14 amptelike temas", "dd.diiso_full": "Opleiding di-isosianate en gevaarlike stowwe", "dd.diiso_summary": "Vereis sedert 24 Augustus 2023 vir industriële of professionele gebruik van produkte met 0,1 % of meer di-isosianate.", "dd.diiso_f1": "Vereis sedert 24 Augustus 2023", "dd.diiso_f2": "Regulasie (EU) 2020/1149", "dd.fibre_full": "Opleiding optiese vesel", "dd.fibre_summary": "Aansluiting, samesmeltingslas en OTDR-metings, oor drie vlakke en ses modules.", "dd.fibre_f1": "3 vlakke · 6 modules", "dd.fibre_f2": "4 formate om van te kies"});
  m("ar", {"dd.vca_hier_full": "دورة VCA للمشرفين (VOL-VCA)", "dd.vca_hier_summary": "لرؤساء الفرق والمشرفين: التحضير للامتحان الرسمي VOL-VCA.", "dd.vca_hier_f1": "شهادة VOL-VCA صالحة لمدة 10 سنوات", "dd.vca_hier_f2": "14 موضوعًا رسميًا", "dd.diiso_full": "دورة ثنائي الأيزوسيانات والمواد الخطرة", "dd.diiso_summary": "مطلوبة منذ 24 أغسطس 2023 للاستخدام الصناعي أو المهني لمنتجات تحتوي على 0,1 % أو أكثر من ثنائي الأيزوسيانات.", "dd.diiso_f1": "مطلوب منذ 24 أغسطس 2023", "dd.diiso_f2": "اللائحة (الاتحاد الأوروبي) 2020/1149", "dd.fibre_full": "دورة الألياف الضوئية", "dd.fibre_summary": "التوصيل واللحام بالانصهار والقياس بجهاز OTDR، عبر ثلاثة مستويات وستّ وحدات.", "dd.fibre_f1": "3 مستويات · 6 وحدات", "dd.fibre_f2": "4 صيغ للاختيار"});
  m("bg", {"dd.vca_hier_full": "Обучение VCA за ръководители (VOL-VCA)", "dd.vca_hier_summary": "За бригадири и ръководители: подготовка за официалния изпит VOL-VCA.", "dd.vca_hier_f1": "Диплома VOL-VCA, валидна 10 години", "dd.vca_hier_f2": "14 официални теми", "dd.diiso_full": "Обучение по диизоцианати и опасни вещества", "dd.diiso_summary": "Изисква се от 24 август 2023 г. за промишлена или професионална употреба на продукти с 0,1 % или повече диизоцианати.", "dd.diiso_f1": "Изисква се от 24 август 2023 г.", "dd.diiso_f2": "Регламент (ЕС) 2020/1149", "dd.fibre_full": "Обучение по оптични влакна", "dd.fibre_summary": "Свързване, сплайсване чрез заваряване и измервания с OTDR — в три нива и шест модула.", "dd.fibre_f1": "3 нива · 6 модула", "dd.fibre_f2": "4 формата по избор"});
  m("de", {"dd.vca_hier_full": "Schulung VCA für Führungskräfte (VOL-VCA)", "dd.vca_hier_summary": "Für Vorarbeiter und Führungskräfte: Vorbereitung auf die offizielle VOL-VCA-Prüfung.", "dd.vca_hier_f1": "VOL-VCA-Diplom, 10 Jahre gültig", "dd.vca_hier_f2": "14 offizielle Themen", "dd.diiso_full": "Schulung Diisocyanate und Gefahrstoffe", "dd.diiso_summary": "Seit dem 24. August 2023 vorgeschrieben für die industrielle oder gewerbliche Verwendung von Produkten mit 0,1 % oder mehr Diisocyanaten.", "dd.diiso_f1": "Vorgeschrieben seit dem 24. August 2023", "dd.diiso_f2": "Verordnung (EU) 2020/1149", "dd.fibre_full": "Schulung Glasfaser", "dd.fibre_summary": "Anschließen, Fusionsspleißen und OTDR-Messungen, in drei Stufen und sechs Modulen.", "dd.fibre_f1": "3 Stufen · 6 Module", "dd.fibre_f2": "4 Formate zur Wahl"});
  m("ro", {"dd.vca_hier_full": "Curs VCA pentru personalul de conducere (VOL-VCA)", "dd.vca_hier_summary": "Pentru șefii de echipă și cadrele de conducere: pregătire pentru examenul oficial VOL-VCA.", "dd.vca_hier_f1": "Diplomă VOL-VCA valabilă 10 ani", "dd.vca_hier_f2": "14 teme oficiale", "dd.diiso_full": "Curs diizocianați și substanțe periculoase", "dd.diiso_summary": "Necesar din 24 august 2023 pentru utilizarea industrială sau profesională a produselor cu 0,1 % sau mai mult diizocianați.", "dd.diiso_f1": "Necesar din 24 august 2023", "dd.diiso_f2": "Regulamentul (UE) 2020/1149", "dd.fibre_full": "Curs fibră optică", "dd.fibre_summary": "Racordare, sudare prin fuziune și măsurători OTDR, pe trei niveluri și șase module.", "dd.fibre_f1": "3 niveluri · 6 module", "dd.fibre_f2": "4 formate la alegere"});
  m("it", {"dd.vca_hier_full": "Corso VCA per responsabili (VOL-VCA)", "dd.vca_hier_summary": "Per capisquadra e responsabili: preparazione all'esame ufficiale VOL-VCA.", "dd.vca_hier_f1": "Diploma VOL-VCA valido 10 anni", "dd.vca_hier_f2": "14 temi ufficiali", "dd.diiso_full": "Corso diisocianati e sostanze pericolose", "dd.diiso_summary": "Richiesta dal 24 agosto 2023 per l'uso industriale o professionale di prodotti con lo 0,1 % o più di diisocianati.", "dd.diiso_f1": "Richiesta dal 24 agosto 2023", "dd.diiso_f2": "Regolamento (UE) 2020/1149", "dd.fibre_full": "Corso fibra ottica", "dd.fibre_summary": "Giunzione, fusione e misure OTDR, in tre livelli e sei moduli.", "dd.fibre_f1": "3 livelli · 6 moduli", "dd.fibre_f2": "4 formati a scelta"});
  m("sl", {"dd.vca_hier_full": "Usposabljanje VCA za vodstvo (VOL-VCA)", "dd.vca_hier_summary": "Za vodje skupin in nadzornike: priprava na uradni izpit VOL-VCA.", "dd.vca_hier_f1": "Diploma VOL-VCA, veljavna 10 let", "dd.vca_hier_f2": "14 uradnih tem", "dd.diiso_full": "Usposabljanje o diizocianatih in nevarnih snoveh", "dd.diiso_summary": "Zahtevano od 24. avgusta 2023 za industrijsko ali poklicno uporabo izdelkov z 0,1 % ali več diizocianatov.", "dd.diiso_f1": "Zahtevano od 24. avgusta 2023", "dd.diiso_f2": "Uredba (EU) 2020/1149", "dd.fibre_full": "Usposabljanje za optična vlakna", "dd.fibre_summary": "Priključevanje, fuzijsko spajanje in meritve OTDR, v treh ravneh in šestih modulih.", "dd.fibre_f1": "3 ravni · 6 modulov", "dd.fibre_f2": "4 oblike po izbiri"});

  /* Fiche Conseiller en prévention niveau III (2026-11-19) : menus, catalogue, recherche — aucun prix ni durée exacte (non confirmés). */
  m("fr", {"dd.cp3": "Conseiller en prévention niveau III", "dd.cp3_desc": "Cours de base du bien-être au travail", "dd.cp3_full": "Formation conseiller en prévention niveau III (cours de base)", "dd.cp3_summary": "Le cours de base exigé du conseiller en prévention : analyse des risques, coordination, premiers secours. 40 heures minimum.", "dd.cp3_f1": "40 heures minimum", "dd.cp3_f2": "Code du bien-être au travail, art. II.1-20"});
  m("en", {"dd.cp3": "Prevention adviser level III", "dd.cp3_desc": "Basic course in well-being at work", "dd.cp3_full": "Prevention adviser level III course (basic course)", "dd.cp3_summary": "The basic course required of prevention advisers: risk analysis, coordination, first aid. At least 40 hours.", "dd.cp3_f1": "At least 40 hours", "dd.cp3_f2": "Code on well-being at work, art. II.1-20"});
  m("nl", {"dd.cp3": "Preventieadviseur niveau III", "dd.cp3_desc": "Basiscursus welzijn op het werk", "dd.cp3_full": "Opleiding preventieadviseur niveau III (basiscursus)", "dd.cp3_summary": "De basiscursus die van de preventieadviseur wordt vereist: risicoanalyse, coördinatie, eerste hulp. Minstens 40 uur.", "dd.cp3_f1": "Minstens 40 uur", "dd.cp3_f2": "Codex over het welzijn op het werk, art. II.1-20"});
  m("af", {"dd.cp3": "Voorkomingsadviseur vlak III", "dd.cp3_desc": "Basiese kursus in welstand by die werk", "dd.cp3_full": "Opleiding voorkomingsadviseur vlak III (basiese kursus)", "dd.cp3_summary": "Die basiese kursus wat van die voorkomingsadviseur vereis word: risiko-ontleding, koördinering, noodhulp. Minstens 40 uur.", "dd.cp3_f1": "Minstens 40 uur", "dd.cp3_f2": "Kode oor welstand by die werk, art. II.1-20"});
  m("ar", {"dd.cp3": "مستشار الوقاية المستوى III", "dd.cp3_desc": "الدورة الأساسية للرفاه في العمل", "dd.cp3_full": "دورة مستشار الوقاية المستوى III (الدورة الأساسية)", "dd.cp3_summary": "الدورة الأساسية المطلوبة من مستشار الوقاية: تحليل المخاطر، التنسيق، الإسعافات الأولية. 40 ساعة على الأقل.", "dd.cp3_f1": "40 ساعة على الأقل", "dd.cp3_f2": "قانون الرفاه في العمل، المادة II.1-20"});
  m("bg", {"dd.cp3": "Консултант по превенция ниво III", "dd.cp3_desc": "Основен курс по благосъстояние при работа", "dd.cp3_full": "Обучение за консултант по превенция ниво III (основен курс)", "dd.cp3_summary": "Основният курс, изискван от консултанта по превенция: анализ на риска, координация, първа помощ. Минимум 40 часа.", "dd.cp3_f1": "Минимум 40 часа", "dd.cp3_f2": "Кодекс за благосъстоянието при работа, чл. II.1-20"});
  m("de", {"dd.cp3": "Gefahrenverhütungsberater Stufe III", "dd.cp3_desc": "Grundkurs Wohlbefinden bei der Arbeit", "dd.cp3_full": "Ausbildung Gefahrenverhütungsberater Stufe III (Grundkurs)", "dd.cp3_summary": "Der Grundkurs, den der Gefahrenverhütungsberater benötigt: Risikoanalyse, Koordination, Erste Hilfe. Mindestens 40 Stunden.", "dd.cp3_f1": "Mindestens 40 Stunden", "dd.cp3_f2": "Gesetzbuch über das Wohlbefinden bei der Arbeit, Art. II.1-20"});
  m("ro", {"dd.cp3": "Consilier în prevenire nivel III", "dd.cp3_desc": "Curs de bază privind bunăstarea la locul de muncă", "dd.cp3_full": "Curs consilier în prevenire nivel III (curs de bază)", "dd.cp3_summary": "Cursul de bază cerut consilierului în prevenire: analiza riscurilor, coordonare, prim ajutor. Minimum 40 de ore.", "dd.cp3_f1": "Minimum 40 de ore", "dd.cp3_f2": "Codul privind bunăstarea la locul de muncă, art. II.1-20"});
  m("it", {"dd.cp3": "Consulente in prevenzione livello III", "dd.cp3_desc": "Corso di base sul benessere al lavoro", "dd.cp3_full": "Corso consulente in prevenzione livello III (corso di base)", "dd.cp3_summary": "Il corso di base richiesto al consulente in prevenzione: analisi dei rischi, coordinamento, primo soccorso. Almeno 40 ore.", "dd.cp3_f1": "Almeno 40 ore", "dd.cp3_f2": "Codice del benessere al lavoro, art. II.1-20"});
  m("sl", {"dd.cp3": "Svetovalec za preventivo, raven III", "dd.cp3_desc": "Osnovni tečaj o dobrem počutju pri delu", "dd.cp3_full": "Usposabljanje svetovalec za preventivo, raven III (osnovni tečaj)", "dd.cp3_summary": "Osnovni tečaj, ki ga potrebuje svetovalec za preventivo: analiza tveganj, usklajevanje, prva pomoč. Najmanj 40 ur.", "dd.cp3_f1": "Najmanj 40 ur", "dd.cp3_f2": "Zakonik o dobrem počutju pri delu, čl. II.1-20"});

  /* Tarifs retirés du site : « En cours de préparation » à la place du prix (parcours d'inscription, recherche, VCA Entreprise, BEPS…).
     price.vat_incl : mention TVA traduite d'un tarif confirmé — « TVAC » en français. Décision du 10/12/2026 : tous les prix sont TVA
     comprise et AUCUN montant hors TVA n'est affiché (plus de clé « hors TVA »). */
  m("fr", { "price.pending": "En cours de préparation", "price.vat_incl": "TVAC" });
  m("en", { "price.pending": "In preparation", "price.vat_incl": "incl. VAT" });
  m("nl", { "price.pending": "In voorbereiding", "price.vat_incl": "incl. btw" });
  m("af", { "price.pending": "In voorbereiding", "price.vat_incl": "insl. BTW" });
  m("ar", { "price.pending": "قيد الإعداد", "price.vat_incl": "شاملة الضريبة" });
  m("bg", { "price.pending": "В процес на подготовка", "price.vat_incl": "с ДДС" });
  m("de", { "price.pending": "In Vorbereitung", "price.vat_incl": "inkl. MwSt." });
  m("ro", { "price.pending": "În curs de pregătire", "price.vat_incl": "cu TVA inclus" });
  m("it", { "price.pending": "In preparazione", "price.vat_incl": "IVA inclusa" });
  m("sl", { "price.pending": "V pripravi", "price.vat_incl": "z DDV" });

  /* Grille de tarifs du 09/12/2026 : libellés des prix affichés par js/prices.js (montants lus dans js/trainings-data.js, jamais écrits ici),
     bloc « Prix par personne » des fiches, ligne « Groupe de 6 personnes ou plus », lien « Tarifs » du pied de page. */
  m("fr", {"price.per_person": "Prix par personne", "price.vat_included": "TVA comprise", "price.quote": "Sur devis", "price.unit_day": "/ jour de formation", "price.from": "Formations à partir de {price}", "price.exam": "Examen inclus", "price.per_type": "Par type de nacelle", "price.pay_onsite": "Paiement sur place, le jour de la formation", "price.admin_fees": "Frais administratifs régionaux en plus", "price.days_vary": "Nombre de jours selon le parcours choisi", "price.group": "Groupe de 6 personnes ou plus, ou formation dans vos locaux : <a href=\"contact.html\">demandez un devis</a>", "price.see_all": "Voir tous les tarifs", "footer.tarifs": "Tarifs"});
  m("en", {"price.per_person": "Price per person", "price.vat_included": "VAT included", "price.quote": "On quotation", "price.unit_day": "/ training day", "price.from": "Courses from {price}", "price.exam": "Exam included", "price.per_type": "Per type of platform", "price.pay_onsite": "Payment on site, on the day of the course", "price.admin_fees": "Regional administrative fees extra", "price.days_vary": "Number of days depends on the chosen path", "price.group": "Group of 6 people or more, or training at your premises: <a href=\"contact.html\">ask for a quote</a>", "price.see_all": "See all prices", "footer.tarifs": "Prices"});
  m("nl", {"price.per_person": "Prijs per persoon", "price.vat_included": "Btw inbegrepen", "price.quote": "Op offerte", "price.unit_day": "/ opleidingsdag", "price.from": "Opleidingen vanaf {price}", "price.exam": "Examen inbegrepen", "price.per_type": "Per type hoogwerker", "price.pay_onsite": "Betaling ter plaatse, op de dag van de opleiding", "price.admin_fees": "Plus gewestelijke administratieve kosten", "price.days_vary": "Aantal dagen volgens het gekozen traject", "price.group": "Groep van 6 personen of meer, of opleiding in uw lokalen: <a href=\"contact.html\">vraag een offerte aan</a>", "price.see_all": "Alle tarieven bekijken", "footer.tarifs": "Tarieven"});
  m("af", {"price.per_person": "Prys per persoon", "price.vat_included": "BTW ingesluit", "price.quote": "Op kwotasie", "price.unit_day": "/ opleidingsdag", "price.from": "Kursusse vanaf {price}", "price.exam": "Eksamen ingesluit", "price.per_type": "Per tipe hoogwerker", "price.pay_onsite": "Betaling ter plaatse, op die dag van die kursus", "price.admin_fees": "Plus streeks- administratiewe fooie", "price.days_vary": "Aantal dae hang af van die gekose roete", "price.group": "Groep van 6 of meer persone, of opleiding by u perseel: <a href=\"contact.html\">vra 'n kwotasie</a>", "price.see_all": "Sien alle pryse", "footer.tarifs": "Pryse"});
  m("ar", {"price.per_person": "السعر للشخص الواحد", "price.vat_included": "شاملة الضريبة على القيمة المضافة", "price.quote": "حسب عرض السعر", "price.unit_day": "/ يوم تدريب", "price.from": "دورات تبدأ من {price}", "price.exam": "الامتحان مشمول", "price.per_type": "لكل نوع من المنصات", "price.pay_onsite": "الدفع في الموقع، يوم الدورة", "price.admin_fees": "الرسوم الإدارية الإقليمية غير مشمولة", "price.days_vary": "يتوقف عدد الأيام على المسار المختار", "price.group": "مجموعة من 6 أشخاص أو أكثر، أو تدريب في مقرّكم: <a href=\"contact.html\">اطلبوا عرض سعر</a>", "price.see_all": "عرض جميع الأسعار", "footer.tarifs": "الأسعار"});
  m("bg", {"price.per_person": "Цена на човек", "price.vat_included": "С включен ДДС", "price.quote": "По оферта", "price.unit_day": "/ ден обучение", "price.from": "Обучения от {price}", "price.exam": "Включен изпит", "price.per_type": "За всеки вид платформа", "price.pay_onsite": "Плащане на място, в деня на обучението", "price.admin_fees": "Регионалните административни такси се заплащат отделно", "price.days_vary": "Броят дни зависи от избрания път", "price.group": "Група от 6 или повече души или обучение във вашите помещения: <a href=\"contact.html\">поискайте оферта</a>", "price.see_all": "Вижте всички цени", "footer.tarifs": "Цени"});
  m("de", {"price.per_person": "Preis pro Person", "price.vat_included": "Inkl. MwSt.", "price.quote": "Nach Angebot", "price.unit_day": "/ Schulungstag", "price.from": "Schulungen ab {price}", "price.exam": "Prüfung inklusive", "price.per_type": "Pro Typ von Hubarbeitsbühne", "price.pay_onsite": "Zahlung vor Ort, am Schulungstag", "price.admin_fees": "Zuzüglich regionaler Verwaltungsgebühren", "price.days_vary": "Anzahl der Tage je nach gewähltem Weg", "price.group": "Gruppe ab 6 Personen oder Schulung in Ihren Räumen: <a href=\"contact.html\">Angebot anfordern</a>", "price.see_all": "Alle Preise ansehen", "footer.tarifs": "Preise"});
  m("ro", {"price.per_person": "Preț pe persoană", "price.vat_included": "TVA inclus", "price.quote": "Pe bază de ofertă", "price.unit_day": "/ zi de formare", "price.from": "Cursuri de la {price}", "price.exam": "Examen inclus", "price.per_type": "Pe tip de nacelă", "price.pay_onsite": "Plata la fața locului, în ziua cursului", "price.admin_fees": "Taxele administrative regionale se adaugă", "price.days_vary": "Numărul de zile depinde de parcursul ales", "price.group": "Grup de 6 persoane sau mai mult ori curs la sediul dumneavoastră: <a href=\"contact.html\">cereți o ofertă</a>", "price.see_all": "Vedeți toate prețurile", "footer.tarifs": "Prețuri"});
  m("it", {"price.per_person": "Prezzo a persona", "price.vat_included": "IVA inclusa", "price.quote": "Su preventivo", "price.unit_day": "/ giorno di formazione", "price.from": "Corsi a partire da {price}", "price.exam": "Esame incluso", "price.per_type": "Per tipo di piattaforma", "price.pay_onsite": "Pagamento in sede, il giorno del corso", "price.admin_fees": "Spese amministrative regionali escluse", "price.days_vary": "Numero di giorni secondo il percorso scelto", "price.group": "Gruppo di 6 persone o più, o corso nella tua sede: <a href=\"contact.html\">chiedi un preventivo</a>", "price.see_all": "Vedi tutti i prezzi", "footer.tarifs": "Prezzi"});
  m("sl", {"price.per_person": "Cena na osebo", "price.vat_included": "Z DDV", "price.quote": "Po ponudbi", "price.unit_day": "/ dan usposabljanja", "price.from": "Usposabljanja že od {price}", "price.exam": "Izpit vključen", "price.per_type": "Za vsako vrsto dvižne ploščadi", "price.pay_onsite": "Plačilo na kraju samem, na dan usposabljanja", "price.admin_fees": "Regionalne upravne pristojbine niso vključene", "price.days_vary": "Število dni je odvisno od izbrane poti", "price.group": "Skupina 6 ali več oseb ali usposabljanje v vaših prostorih: <a href=\"contact.html\">zahtevajte ponudbo</a>", "price.see_all": "Oglejte si vse cene", "footer.tarifs": "Cene"});

  /* BA4 : formation ouverte à l'inscription sans page dédiée (27/11/2026, js/site-content.js INSCRIPTION_ONLY) — nom de ses sessions
     (agenda, calendrier, recherche). BA4 = « personne avertie » au sens du RGIE (AREI en néerlandais). */
  m("fr", { "dd.ba4": "BA4 — Personne avertie", "dd.ba4_full": "Formation BA4 — personne avertie (risque électrique)" });
  m("en", { "dd.ba4": "BA4 — Instructed person", "dd.ba4_full": "BA4 training — instructed person (electrical risk)" });
  m("nl", { "dd.ba4": "BA4 — Gewaarschuwde persoon", "dd.ba4_full": "Opleiding BA4 — gewaarschuwde persoon (elektrisch risico)" });
  m("af", { "dd.ba4": "BA4 — Gewaarskude persoon", "dd.ba4_full": "BA4-opleiding — gewaarskude persoon (elektriese risiko)" });
  m("ar", { "dd.ba4": "BA4 — شخص مُطَّلِع", "dd.ba4_full": "تدريب BA4 — شخص مُطَّلِع (المخاطر الكهربائية)" });
  m("bg", { "dd.ba4": "BA4 — Инструктирано лице", "dd.ba4_full": "Обучение BA4 — инструктирано лице (електрически риск)" });
  m("de", { "dd.ba4": "BA4 — Unterwiesene Person", "dd.ba4_full": "Schulung BA4 — unterwiesene Person (elektrische Gefährdung)" });
  m("ro", { "dd.ba4": "BA4 — Persoană instruită", "dd.ba4_full": "Formare BA4 — persoană instruită (risc electric)" });
  m("it", { "dd.ba4": "BA4 — Persona avvertita", "dd.ba4_full": "Formazione BA4 — persona avvertita (rischio elettrico)" });
  m("sl", { "dd.ba4": "BA4 — Poučena oseba", "dd.ba4_full": "Usposabljanje BA4 — poučena oseba (električno tveganje)" });

  /* ---------------- MENU DU SITE (scripts/build-menu.js, css/site-menu.css) ---------------- */
  m("fr", {"menu.companies": "Entreprises", "menu.g_vca": "Sécurité VCA", "menu.g_field": "Technique & bâtiment", "menu.g_prev": "Prévention & secours", "menu.compare": "Lequel choisir ?", "menu.compare_desc": "VCA de base ou ligne hiérarchique", "menu.peb_desc": "Se former au métier de certificateur PEB", "menu.see_dates": "Voir les dates", "menu.prices": "Nos tarifs", "menu.next_sessions": "Prochaines sessions", "menu.advice": "Besoin d'un conseil ?", "menu.co_title": "Former et accompagner vos équipes", "menu.co_text": "Groupe de 6 personnes ou plus, ou formation dans vos locaux : décrivez-nous votre besoin.", "menu.quote": "Demander un devis", "menu.co_services": "Pour votre entreprise", "menu.coord_desc": "Sécurité-santé sur vos chantiers", "menu.check_cert": "Vérifier un certificat", "menu.check_cert_desc": "Contrôler en ligne le certificat d'un intervenant", "menu.hours": "Du lundi au jeudi, 10:00 – 16:00"});
  m("en", {"menu.companies": "Companies", "menu.g_vca": "VCA safety", "menu.g_field": "Technical & building", "menu.g_prev": "Prevention & first aid", "menu.compare": "Which one to choose?", "menu.compare_desc": "VCA Basic or VCA for Supervisors", "menu.peb_desc": "Train for the profession of PEB certifier", "menu.see_dates": "See the dates", "menu.prices": "Our prices", "menu.next_sessions": "Upcoming sessions", "menu.advice": "Need some advice?", "menu.co_title": "Train and support your teams", "menu.co_text": "Group of 6 or more, or training on your premises: tell us what you need.", "menu.quote": "Request a quote", "menu.co_services": "For your company", "menu.coord_desc": "Health and safety on your sites", "menu.check_cert": "Check a certificate", "menu.check_cert_desc": "Verify a worker's certificate online", "menu.hours": "Monday to Thursday, 10:00 – 16:00"});
  m("nl", {"menu.companies": "Bedrijven", "menu.g_vca": "VCA-veiligheid", "menu.g_field": "Techniek & gebouwen", "menu.g_prev": "Preventie & eerste hulp", "menu.compare": "Welke kiezen?", "menu.compare_desc": "VCA Basis of VCA voor Leidinggevenden", "menu.peb_desc": "Opleiding tot PEB-certificeerder", "menu.see_dates": "Data bekijken", "menu.prices": "Onze prijzen", "menu.next_sessions": "Volgende sessies", "menu.advice": "Advies nodig?", "menu.co_title": "Uw teams opleiden en begeleiden", "menu.co_text": "Groep van 6 personen of meer, of een opleiding bij u ter plaatse: beschrijf ons uw behoefte.", "menu.quote": "Offerte aanvragen", "menu.co_services": "Voor uw bedrijf", "menu.coord_desc": "Veiligheid en gezondheid op uw werven", "menu.check_cert": "Een certificaat controleren", "menu.check_cert_desc": "Controleer online het certificaat van een medewerker", "menu.hours": "Maandag tot donderdag, 10:00 – 16:00"});
  m("af", {"menu.companies": "Maatskappye", "menu.g_vca": "VCA-veiligheid", "menu.g_field": "Tegniek & geboue", "menu.g_prev": "Voorkoming & noodhulp", "menu.compare": "Watter een kies u?", "menu.compare_desc": "VCA Basis of VCA vir Toesighouers", "menu.peb_desc": "Opleiding vir die beroep van PEB-sertifiseerder", "menu.see_dates": "Sien die datums", "menu.prices": "Ons pryse", "menu.next_sessions": "Volgende sessies", "menu.advice": "Raad nodig?", "menu.co_title": "Lei u spanne op en ondersteun hulle", "menu.co_text": "Groep van 6 of meer, of opleiding op u perseel: vertel ons wat u nodig het.", "menu.quote": "Vra 'n kwotasie aan", "menu.co_services": "Vir u maatskappy", "menu.coord_desc": "Veiligheid en gesondheid op u terreine", "menu.check_cert": "Kontroleer 'n sertifikaat", "menu.check_cert_desc": "Kontroleer 'n werker se sertifikaat aanlyn", "menu.hours": "Maandag tot Donderdag, 10:00 – 16:00"});
  m("ar", {"menu.companies": "الشركات", "menu.g_vca": "سلامة VCA", "menu.g_field": "التقنية والمباني", "menu.g_prev": "الوقاية والإسعاف", "menu.compare": "أيهما تختار؟", "menu.compare_desc": "VCA الأساسي أو VCA للمشرفين", "menu.peb_desc": "التدرّب على مهنة مُصدِر شهادات PEB", "menu.see_dates": "عرض التواريخ", "menu.prices": "أسعارنا", "menu.next_sessions": "الدورات القادمة", "menu.advice": "هل تحتاج إلى نصيحة؟", "menu.co_title": "تدريب فرقكم ومرافقتها", "menu.co_text": "مجموعة من 6 أشخاص أو أكثر، أو تدريب في مقركم: صِفوا لنا احتياجكم.", "menu.quote": "طلب عرض سعر", "menu.co_services": "لشركتكم", "menu.coord_desc": "السلامة والصحة في مواقعكم", "menu.check_cert": "التحقق من شهادة", "menu.check_cert_desc": "تحقّقوا عبر الإنترنت من شهادة أحد العاملين", "menu.hours": "من الاثنين إلى الخميس، 10:00 – 16:00"});
  m("bg", {"menu.companies": "Фирми", "menu.g_vca": "Безопасност VCA", "menu.g_field": "Техника и сгради", "menu.g_prev": "Превенция и първа помощ", "menu.compare": "Кое да изберете?", "menu.compare_desc": "VCA основи или VCA за ръководители", "menu.peb_desc": "Обучение за професията PEB сертификатор", "menu.see_dates": "Вижте датите", "menu.prices": "Нашите цени", "menu.next_sessions": "Предстоящи сесии", "menu.advice": "Нужен ви е съвет?", "menu.co_title": "Обучете и подкрепете екипите си", "menu.co_text": "Група от 6 или повече души или обучение на място при вас: опишете ни нуждите си.", "menu.quote": "Поискайте оферта", "menu.co_services": "За вашата фирма", "menu.coord_desc": "Безопасност и здраве на вашите обекти", "menu.check_cert": "Проверка на сертификат", "menu.check_cert_desc": "Проверете онлайн сертификата на работник", "menu.hours": "От понеделник до четвъртък, 10:00 – 16:00"});
  m("de", {"menu.companies": "Unternehmen", "menu.g_vca": "VCA-Sicherheit", "menu.g_field": "Technik & Gebäude", "menu.g_prev": "Prävention & Erste Hilfe", "menu.compare": "Welche Schulung wählen?", "menu.compare_desc": "VCA Grundlagen oder VCA für Führungskräfte", "menu.peb_desc": "Schulung zum Beruf des PEB-Zertifizierers", "menu.see_dates": "Termine ansehen", "menu.prices": "Unsere Preise", "menu.next_sessions": "Nächste Termine", "menu.advice": "Beratung gewünscht?", "menu.co_title": "Ihre Teams schulen und begleiten", "menu.co_text": "Gruppe ab 6 Personen oder Schulung bei Ihnen vor Ort: Beschreiben Sie uns Ihren Bedarf.", "menu.quote": "Angebot anfordern", "menu.co_services": "Für Ihr Unternehmen", "menu.coord_desc": "Sicherheit und Gesundheit auf Ihren Baustellen", "menu.check_cert": "Zertifikat prüfen", "menu.check_cert_desc": "Das Zertifikat eines Mitarbeiters online prüfen", "menu.hours": "Montag bis Donnerstag, 10:00 – 16:00"});
  m("ro", {"menu.companies": "Companii", "menu.g_vca": "Securitate VCA", "menu.g_field": "Tehnic & clădiri", "menu.g_prev": "Prevenire & prim ajutor", "menu.compare": "Pe care să îl alegeți?", "menu.compare_desc": "VCA de bază sau VCA pentru personalul de conducere", "menu.peb_desc": "Formare pentru meseria de certificator PEB", "menu.see_dates": "Vedeți datele", "menu.prices": "Prețurile noastre", "menu.next_sessions": "Sesiunile următoare", "menu.advice": "Aveți nevoie de un sfat?", "menu.co_title": "Formați și sprijiniți echipele dumneavoastră", "menu.co_text": "Grup de 6 persoane sau mai mult, ori curs la sediul dumneavoastră: descrieți-ne nevoia.", "menu.quote": "Cereți o ofertă", "menu.co_services": "Pentru compania dumneavoastră", "menu.coord_desc": "Securitate și sănătate pe șantierele dumneavoastră", "menu.check_cert": "Verificați un certificat", "menu.check_cert_desc": "Verificați online certificatul unui lucrător", "menu.hours": "De luni până joi, 10:00 – 16:00"});
  m("it", {"menu.companies": "Aziende", "menu.g_vca": "Sicurezza VCA", "menu.g_field": "Tecnica ed edifici", "menu.g_prev": "Prevenzione e soccorso", "menu.compare": "Quale scegliere?", "menu.compare_desc": "VCA base o VCA per responsabili", "menu.peb_desc": "Formarsi al mestiere di certificatore PEB", "menu.see_dates": "Vedi le date", "menu.prices": "I nostri prezzi", "menu.next_sessions": "Prossime sessioni", "menu.advice": "Hai bisogno di un consiglio?", "menu.co_title": "Forma e accompagna le tue squadre", "menu.co_text": "Gruppo di 6 persone o più, o formazione nella tua sede: descrivici la tua esigenza.", "menu.quote": "Richiedi un preventivo", "menu.co_services": "Per la tua azienda", "menu.coord_desc": "Sicurezza e salute nei tuoi cantieri", "menu.check_cert": "Verifica un certificato", "menu.check_cert_desc": "Controlla online il certificato di un lavoratore", "menu.hours": "Dal lunedì al giovedì, 10:00 – 16:00"});
  m("sl", {"menu.companies": "Podjetja", "menu.g_vca": "Varnost VCA", "menu.g_field": "Tehnika in stavbe", "menu.g_prev": "Preventiva in prva pomoč", "menu.compare": "Katerega izbrati?", "menu.compare_desc": "VCA osnovni ali VCA za vodstvo", "menu.peb_desc": "Usposabljanje za poklic certifikatorja PEB", "menu.see_dates": "Oglejte si datume", "menu.prices": "Naše cene", "menu.next_sessions": "Naslednji termini", "menu.advice": "Potrebujete nasvet?", "menu.co_title": "Usposobite in podprite svoje ekipe", "menu.co_text": "Skupina 6 ali več oseb ali usposabljanje v vaših prostorih: opišite nam svoje potrebe.", "menu.quote": "Zahtevajte ponudbo", "menu.co_services": "Za vaše podjetje", "menu.coord_desc": "Varnost in zdravje na vaših gradbiščih", "menu.check_cert": "Preverite certifikat", "menu.check_cert_desc": "Na spletu preverite certifikat delavca", "menu.hours": "Od ponedeljka do četrtka, 10:00 – 16:00"});

  /* BA4 et BA5, conseiller en prévention CP1 / CP2 / CP3, accompagnement en sécurité (2026-12-25). */
  m("fr", {"dd.ba45": "BA4 et BA5", "dd.ba45_desc": "Sécurité électrique : averti et qualifié", "dd.ba45_full": "Formations BA4 et BA5 (risque électrique)", "dd.ba45_summary": "Pour travailler près d'une installation électrique (BA4) ou intervenir dessus (BA5). L'employeur délivre ensuite l'attestation.", "dd.ba45_f1": "BA4 : 1 jour", "dd.ba45_f2": "BA5 : sur demande", "dd.cpn": "Conseiller en prévention CP1, CP2, CP3", "dd.cpn_desc": "Quel niveau pour votre entreprise ?", "dd.acc": "Accompagnement en sécurité", "dd.acc_desc": "État des lieux, plan d'action et suivi", "menu.cp_levels": "CP1, CP2 et CP3"});
  m("en", {"dd.ba45": "BA4 and BA5", "dd.ba45_desc": "Electrical safety: instructed and skilled", "dd.ba45_full": "BA4 and BA5 courses (electrical risk)", "dd.ba45_summary": "For working near an electrical installation (BA4) or on it (BA5). The employer then issues the certificate.", "dd.ba45_f1": "BA4: 1 day", "dd.ba45_f2": "BA5: on request", "dd.cpn": "Prevention adviser CP1, CP2, CP3", "dd.cpn_desc": "Which level for your company?", "dd.acc": "Safety support", "dd.acc_desc": "Assessment, action plan and follow-up", "menu.cp_levels": "CP1, CP2 and CP3"});
  m("nl", {"dd.ba45": "BA4 en BA5", "dd.ba45_desc": "Elektrische veiligheid: gewaarschuwd en vakbekwaam", "dd.ba45_full": "Opleidingen BA4 en BA5 (elektrisch risico)", "dd.ba45_summary": "Om in de buurt van een elektrische installatie te werken (BA4) of eraan (BA5). De werkgever reikt daarna het attest uit.", "dd.ba45_f1": "BA4: 1 dag", "dd.ba45_f2": "BA5: op aanvraag", "dd.cpn": "Preventieadviseur CP1, CP2, CP3", "dd.cpn_desc": "Welk niveau voor uw bedrijf?", "dd.acc": "Veiligheidsbegeleiding", "dd.acc_desc": "Doorlichting, actieplan en opvolging", "menu.cp_levels": "CP1, CP2 en CP3"});
  m("af", {"dd.ba45": "BA4 en BA5", "dd.ba45_desc": "Elektriese veiligheid: gewaarsku en vakbekwaam", "dd.ba45_full": "Opleidings BA4 en BA5 (elektriese risiko)", "dd.ba45_summary": "Om naby 'n elektriese installasie te werk (BA4) of daaraan (BA5). Die werkgewer reik daarna die sertifikaat uit.", "dd.ba45_f1": "BA4: 1 dag", "dd.ba45_f2": "BA5: op versoek", "dd.cpn": "Voorkomingsadviseur CP1, CP2, CP3", "dd.cpn_desc": "Watter vlak vir u maatskappy?", "dd.acc": "Veiligheidsbegeleiding", "dd.acc_desc": "Stand van sake, aksieplan en opvolging", "menu.cp_levels": "CP1, CP2 en CP3"});
  m("ar", {"dd.ba45": "BA4 و BA5", "dd.ba45_desc": "السلامة الكهربائية: مُطَّلِع ومؤهَّل", "dd.ba45_full": "دورتا BA4 و BA5 (المخاطر الكهربائية)", "dd.ba45_summary": "للعمل بالقرب من منشأة كهربائية (BA4) أو للتدخل فيها (BA5). ثم يسلّم صاحب العمل الشهادة.", "dd.ba45_f1": "BA4: يوم واحد", "dd.ba45_f2": "BA5: عند الطلب", "dd.cpn": "مستشار الوقاية CP1 و CP2 و CP3", "dd.cpn_desc": "أي مستوى لشركتكم؟", "dd.acc": "المرافقة في مجال السلامة", "dd.acc_desc": "تقييم الوضع وخطة عمل ومتابعة", "menu.cp_levels": "CP1 و CP2 و CP3"});
  m("bg", {"dd.ba45": "BA4 и BA5", "dd.ba45_desc": "Електробезопасност: инструктирани и квалифицирани", "dd.ba45_full": "Обучения BA4 и BA5 (електрически риск)", "dd.ba45_summary": "За работа близо до електрическа инсталация (BA4) или по самата нея (BA5). След това работодателят издава удостоверението.", "dd.ba45_f1": "BA4: 1 ден", "dd.ba45_f2": "BA5: при запитване", "dd.cpn": "Консултант по превенция CP1, CP2, CP3", "dd.cpn_desc": "Кое ниво за вашата фирма?", "dd.acc": "Съдействие по безопасност", "dd.acc_desc": "Преглед, план за действие и проследяване", "menu.cp_levels": "CP1, CP2 и CP3"});
  m("de", {"dd.ba45": "BA4 und BA5", "dd.ba45_desc": "Elektrische Sicherheit: unterwiesen und fachkundig", "dd.ba45_full": "Schulungen BA4 und BA5 (elektrische Gefährdung)", "dd.ba45_summary": "Für Arbeiten in der Nähe einer elektrischen Anlage (BA4) oder an der Anlage (BA5). Die Bescheinigung stellt danach der Arbeitgeber aus.", "dd.ba45_f1": "BA4: 1 Tag", "dd.ba45_f2": "BA5: auf Anfrage", "dd.cpn": "Gefahrenverhütungsberater CP1, CP2, CP3", "dd.cpn_desc": "Welche Stufe für Ihr Unternehmen?", "dd.acc": "Sicherheitsbegleitung", "dd.acc_desc": "Bestandsaufnahme, Aktionsplan und Betreuung", "menu.cp_levels": "CP1, CP2 und CP3"});
  m("ro", {"dd.ba45": "BA4 și BA5", "dd.ba45_desc": "Securitate electrică: instruit și calificat", "dd.ba45_full": "Cursuri BA4 și BA5 (risc electric)", "dd.ba45_summary": "Pentru a lucra lângă o instalație electrică (BA4) sau la aceasta (BA5). Apoi angajatorul eliberează atestatul.", "dd.ba45_f1": "BA4: 1 zi", "dd.ba45_f2": "BA5: la cerere", "dd.cpn": "Consilier în prevenire CP1, CP2, CP3", "dd.cpn_desc": "Ce nivel pentru firma dumneavoastră?", "dd.acc": "Asistență în securitate", "dd.acc_desc": "Evaluare, plan de acțiune și monitorizare", "menu.cp_levels": "CP1, CP2 și CP3"});
  m("it", {"dd.ba45": "BA4 e BA5", "dd.ba45_desc": "Sicurezza elettrica: avvertita e qualificata", "dd.ba45_full": "Corsi BA4 e BA5 (rischio elettrico)", "dd.ba45_summary": "Per lavorare vicino a un impianto elettrico (BA4) o sull'impianto (BA5). L'attestato viene poi rilasciato dal datore di lavoro.", "dd.ba45_f1": "BA4: 1 giorno", "dd.ba45_f2": "BA5: su richiesta", "dd.cpn": "Consulente in prevenzione CP1, CP2, CP3", "dd.cpn_desc": "Quale livello per la vostra azienda?", "dd.acc": "Accompagnamento alla sicurezza", "dd.acc_desc": "Valutazione, piano d'azione e monitoraggio", "menu.cp_levels": "CP1, CP2 e CP3"});
  m("sl", {"dd.ba45": "BA4 in BA5", "dd.ba45_desc": "Električna varnost: poučena in strokovna oseba", "dd.ba45_full": "Usposabljanji BA4 in BA5 (električno tveganje)", "dd.ba45_summary": "Za delo v bližini električne napeljave (BA4) ali na njej (BA5). Potrdilo nato izda delodajalec.", "dd.ba45_f1": "BA4: 1 dan", "dd.ba45_f2": "BA5: na zahtevo", "dd.cpn": "Svetovalec za preventivo CP1, CP2, CP3", "dd.cpn_desc": "Katera raven za vaše podjetje?", "dd.acc": "Spremljanje na področju varnosti", "dd.acc_desc": "Pregled stanja, akcijski načrt in spremljanje", "menu.cp_levels": "CP1, CP2 in CP3"});
})();
