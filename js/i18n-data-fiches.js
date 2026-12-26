/* =========================================================================
   WISY SAFETY — Fiches d'information : textes de l'interface (encart, rangée du catalogue, fenêtre de lecture), 10 langues.
   Le contenu des fiches est ailleurs : content/fiches/<langue>.json (voir docs/README-FICHES.md).
   ========================================================================= */
(function () {
  "use strict";
  var I = window.I18N || (window.I18N = {});
  function add(lang, d) { I[lang] = Object.assign(I[lang] || {}, d); }

  add("fr", {
    "fiche.t_formation": "La formation sur une fiche",
    "fiche.t_service": "Le service sur une fiche",
    "fiche.p_formation": "Le programme, le public, l'organisation et les questions à poser avant de choisir un centre.",
    "fiche.p_service": "Ce que nous faisons, pour qui, et les questions à poser avant de choisir.",
    "fiche.btn": "Lire la fiche",
    "fiche.note": "À lire en ligne, sans téléchargement",
    "fiche.g_t": "Les fiches de nos formations et services",
    "fiche.g_p": "Choisissez une fiche pour lire le programme et l'organisation, sans quitter cette page.",
    "fiche.k_formation": "Formation",
    "fiche.k_service": "Service",
    "fiche.nom_etat": "État des lieux de la sécurité",
    "fiche.close": "Fermer",
    "fiche.label": "Fiche d'information",
    "fiche.loading": "Chargement de la fiche…",
    "fiche.error": "La fiche ne s'affiche pas. Vérifiez votre connexion, puis réessayez.",
    "fiche.blocked": "Cette fiche se lit uniquement en ligne, sur wisysafety.be.",
    "fiche.only_fr": "Cette fiche est affichée en français.",
    "fiche.read": "À lire aussi",
    "fiche.read_fr": "Article en français"
  });

  add("en", {
    "fiche.t_formation": "The course on one sheet",
    "fiche.t_service": "The service on one sheet",
    "fiche.p_formation": "The programme, who it is for, how it is organised and the questions to ask before choosing a centre.",
    "fiche.p_service": "What we do, for whom, and the questions to ask before choosing.",
    "fiche.btn": "Read the sheet",
    "fiche.note": "Read online, no download",
    "fiche.g_t": "Information sheets for our courses and services",
    "fiche.g_p": "Choose a sheet to read the programme and practical details without leaving this page.",
    "fiche.k_formation": "Course",
    "fiche.k_service": "Service",
    "fiche.nom_etat": "Safety review",
    "fiche.close": "Close",
    "fiche.label": "Information sheet",
    "fiche.loading": "Loading the sheet…",
    "fiche.error": "The sheet cannot be displayed. Check your connection and try again.",
    "fiche.blocked": "This sheet can only be read online, on wisysafety.be.",
    "fiche.only_fr": "This sheet is shown in French.",
    "fiche.read": "Read also",
    "fiche.read_fr": "Article in French"
  });

  add("nl", {
    "fiche.t_formation": "De opleiding op één fiche",
    "fiche.t_service": "De dienst op één fiche",
    "fiche.p_formation": "Het programma, de doelgroep, de organisatie en de vragen die u stelt voor u een centrum kiest.",
    "fiche.p_service": "Wat wij doen, voor wie, en de vragen die u stelt voor u kiest.",
    "fiche.btn": "Fiche lezen",
    "fiche.note": "Online te lezen, niet te downloaden",
    "fiche.g_t": "De fiches van onze opleidingen en diensten",
    "fiche.g_p": "Kies een fiche om het programma en de organisatie te lezen, zonder deze pagina te verlaten.",
    "fiche.k_formation": "Opleiding",
    "fiche.k_service": "Dienst",
    "fiche.nom_etat": "Stand van zaken van de veiligheid",
    "fiche.close": "Sluiten",
    "fiche.label": "Informatiefiche",
    "fiche.loading": "De fiche wordt geladen…",
    "fiche.error": "De fiche kan niet worden getoond. Controleer uw verbinding en probeer opnieuw.",
    "fiche.blocked": "Deze fiche kan alleen online worden gelezen, op wisysafety.be.",
    "fiche.only_fr": "Deze fiche wordt in het Frans getoond.",
    "fiche.read": "Lees ook",
    "fiche.read_fr": "Artikel in het Frans"
  });

  add("af", {
    "fiche.t_formation": "Die opleiding op een inligtingsblad",
    "fiche.t_service": "Die diens op een inligtingsblad",
    "fiche.p_formation": "Die program, die teikengroep, die organisasie en die vrae om te vra voordat u 'n sentrum kies.",
    "fiche.p_service": "Wat ons doen, vir wie, en die vrae om te vra voordat u kies.",
    "fiche.btn": "Lees die inligtingsblad",
    "fiche.note": "Lees aanlyn, geen aflaai nie",
    "fiche.g_t": "Die inligtingsblaaie van ons opleidings en dienste",
    "fiche.g_p": "Kies 'n inligtingsblad om die program en die organisasie te lees sonder om hierdie bladsy te verlaat.",
    "fiche.k_formation": "Opleiding",
    "fiche.k_service": "Diens",
    "fiche.nom_etat": "Veiligheidsoorsig",
    "fiche.close": "Maak toe",
    "fiche.label": "Inligtingsblad",
    "fiche.loading": "Die inligtingsblad laai…",
    "fiche.error": "Die inligtingsblad kan nie vertoon word nie. Gaan u verbinding na en probeer weer.",
    "fiche.blocked": "Hierdie inligtingsblad kan slegs aanlyn gelees word, op wisysafety.be.",
    "fiche.only_fr": "Hierdie inligtingsblad word in Frans vertoon.",
    "fiche.read": "Lees ook",
    "fiche.read_fr": "Artikel in Frans"
  });

  add("ar", {
    "fiche.t_formation": "الدورة في بطاقة واحدة",
    "fiche.t_service": "الخدمة في بطاقة واحدة",
    "fiche.p_formation": "البرنامج والفئة المستهدفة والتنظيم والأسئلة التي ينبغي طرحها قبل اختيار مركز.",
    "fiche.p_service": "ما نقوم به ولمن، والأسئلة التي ينبغي طرحها قبل الاختيار.",
    "fiche.btn": "قراءة البطاقة",
    "fiche.note": "للقراءة عبر الإنترنت، دون تنزيل",
    "fiche.g_t": "بطاقات دوراتنا وخدماتنا",
    "fiche.g_p": "اختر بطاقة لقراءة البرنامج والتنظيم دون مغادرة هذه الصفحة.",
    "fiche.k_formation": "دورة",
    "fiche.k_service": "خدمة",
    "fiche.nom_etat": "تقييم وضع السلامة",
    "fiche.close": "إغلاق",
    "fiche.label": "بطاقة معلومات",
    "fiche.loading": "جارٍ تحميل البطاقة…",
    "fiche.error": "تعذّر عرض البطاقة. تحقق من اتصالك ثم أعد المحاولة.",
    "fiche.blocked": "تُقرأ هذه البطاقة عبر الإنترنت فقط، على wisysafety.be.",
    "fiche.only_fr": "هذه البطاقة معروضة بالفرنسية.",
    "fiche.read": "اقرأ أيضًا",
    "fiche.read_fr": "مقال بالفرنسية"
  });

  add("bg", {
    "fiche.t_formation": "Обучението в един информационен лист",
    "fiche.t_service": "Услугата в един информационен лист",
    "fiche.p_formation": "Програмата, за кого е предназначена, организацията и въпросите, които да зададете, преди да изберете център.",
    "fiche.p_service": "Какво правим, за кого и въпросите, които да зададете, преди да изберете.",
    "fiche.btn": "Прочетете листа",
    "fiche.note": "За четене онлайн, без изтегляне",
    "fiche.g_t": "Информационни листове за нашите обучения и услуги",
    "fiche.g_p": "Изберете лист, за да прочетете програмата и организацията, без да напускате тази страница.",
    "fiche.k_formation": "Обучение",
    "fiche.k_service": "Услуга",
    "fiche.nom_etat": "Преглед на състоянието на безопасността",
    "fiche.close": "Затваряне",
    "fiche.label": "Информационен лист",
    "fiche.loading": "Листът се зарежда…",
    "fiche.error": "Листът не може да се покаже. Проверете връзката си и опитайте отново.",
    "fiche.blocked": "Този лист може да се чете само онлайн, на wisysafety.be.",
    "fiche.only_fr": "Този лист се показва на френски.",
    "fiche.read": "Прочетете също",
    "fiche.read_fr": "Статия на френски"
  });

  add("de", {
    "fiche.t_formation": "Die Schulung auf einem Infoblatt",
    "fiche.t_service": "Die Leistung auf einem Infoblatt",
    "fiche.p_formation": "Das Programm, die Zielgruppe, die Organisation und die Fragen, die Sie vor der Wahl eines Zentrums stellen sollten.",
    "fiche.p_service": "Was wir tun, für wen, und die Fragen, die Sie vor der Wahl stellen sollten.",
    "fiche.btn": "Infoblatt lesen",
    "fiche.note": "Online lesen, kein Download",
    "fiche.g_t": "Die Infoblätter zu unseren Schulungen und Leistungen",
    "fiche.g_p": "Wählen Sie ein Infoblatt, um Programm und Organisation zu lesen, ohne diese Seite zu verlassen.",
    "fiche.k_formation": "Schulung",
    "fiche.k_service": "Leistung",
    "fiche.nom_etat": "Bestandsaufnahme der Sicherheit",
    "fiche.close": "Schließen",
    "fiche.label": "Infoblatt",
    "fiche.loading": "Das Infoblatt wird geladen…",
    "fiche.error": "Das Infoblatt kann nicht angezeigt werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
    "fiche.blocked": "Dieses Infoblatt kann nur online gelesen werden, auf wisysafety.be.",
    "fiche.only_fr": "Dieses Infoblatt wird auf Französisch angezeigt.",
    "fiche.read": "Lesen Sie auch",
    "fiche.read_fr": "Artikel auf Französisch"
  });

  add("ro", {
    "fiche.t_formation": "Cursul pe o singură fișă",
    "fiche.t_service": "Serviciul pe o singură fișă",
    "fiche.p_formation": "Programul, publicul, organizarea și întrebările de pus înainte de a alege un centru.",
    "fiche.p_service": "Ce facem, pentru cine și întrebările de pus înainte de a alege.",
    "fiche.btn": "Citiți fișa",
    "fiche.note": "De citit online, fără descărcare",
    "fiche.g_t": "Fișele cursurilor și serviciilor noastre",
    "fiche.g_p": "Alegeți o fișă pentru a citi programul și organizarea, fără a părăsi această pagină.",
    "fiche.k_formation": "Curs",
    "fiche.k_service": "Serviciu",
    "fiche.nom_etat": "Evaluarea situației în materie de siguranță",
    "fiche.close": "Închideți",
    "fiche.label": "Fișă informativă",
    "fiche.loading": "Fișa se încarcă…",
    "fiche.error": "Fișa nu poate fi afișată. Verificați conexiunea și încercați din nou.",
    "fiche.blocked": "Această fișă poate fi citită doar online, pe wisysafety.be.",
    "fiche.only_fr": "Această fișă este afișată în franceză.",
    "fiche.read": "Citiți și",
    "fiche.read_fr": "Articol în franceză"
  });

  add("it", {
    "fiche.t_formation": "Il corso in una scheda",
    "fiche.t_service": "Il servizio in una scheda",
    "fiche.p_formation": "Il programma, i destinatari, l'organizzazione e le domande da fare prima di scegliere un centro.",
    "fiche.p_service": "Che cosa facciamo, per chi, e le domande da fare prima di scegliere.",
    "fiche.btn": "Leggi la scheda",
    "fiche.note": "Da leggere online, senza download",
    "fiche.g_t": "Le schede dei nostri corsi e servizi",
    "fiche.g_p": "Scegli una scheda per leggere il programma e l'organizzazione, senza lasciare questa pagina.",
    "fiche.k_formation": "Corso",
    "fiche.k_service": "Servizio",
    "fiche.nom_etat": "Valutazione dello stato della sicurezza",
    "fiche.close": "Chiudi",
    "fiche.label": "Scheda informativa",
    "fiche.loading": "Caricamento della scheda…",
    "fiche.error": "La scheda non può essere visualizzata. Controlla la connessione e riprova.",
    "fiche.blocked": "Questa scheda si legge solo online, su wisysafety.be.",
    "fiche.only_fr": "Questa scheda è mostrata in francese.",
    "fiche.read": "Leggi anche",
    "fiche.read_fr": "Articolo in francese"
  });

  add("sl", {
    "fiche.t_formation": "Usposabljanje na enem listu",
    "fiche.t_service": "Storitev na enem listu",
    "fiche.p_formation": "Program, komu je namenjen, organizacija in vprašanja, ki jih zastavite pred izbiro centra.",
    "fiche.p_service": "Kaj delamo, za koga in vprašanja, ki jih zastavite pred izbiro.",
    "fiche.btn": "Preberite list",
    "fiche.note": "Za branje na spletu, brez prenosa",
    "fiche.g_t": "Informativni listi naših usposabljanj in storitev",
    "fiche.g_p": "Izberite list in preberite program in organizacijo, ne da bi zapustili to stran.",
    "fiche.k_formation": "Usposabljanje",
    "fiche.k_service": "Storitev",
    "fiche.nom_etat": "Pregled stanja varnosti",
    "fiche.close": "Zapri",
    "fiche.label": "Informativni list",
    "fiche.loading": "List se nalaga…",
    "fiche.error": "Lista ni mogoče prikazati. Preverite povezavo in poskusite znova.",
    "fiche.blocked": "Ta list je mogoče brati samo na spletu, na wisysafety.be.",
    "fiche.only_fr": "Ta list je prikazan v francoščini.",
    "fiche.read": "Preberite tudi",
    "fiche.read_fr": "Članek v francoščini"
  });
})();
