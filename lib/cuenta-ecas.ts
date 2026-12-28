/**
 * «Cómo crear y activar tu cuenta ECAS» (23-12-2026): the first guide of the «información gratuita» flow. The owner:
 * «vamos a añadir un nuevo servicio… para el flujo de la información gratuita (video con audio); si ellos lo quieren
 * hacer, bien, pero si quieren le daremos la opción de que lo haga con el personal de ContyGo y le cobramos 25 $».
 *
 * Everything here comes from the owner's brief (Contygo_Guion_Tecnico_Tutorial_ECAS.pdf, 22-12-2026) and was checked
 * against EOIR's own pages and manuals on ECAS_REVIEWED. The film and its narration are built in
 * «Contygo plataforma /tutorial-ecas» (guion.py, armar.mjs): a change to a step is made there too.
 *
 * No PDF to download (the owner, 23-12-2026: «no dejes el PDF para que lo descarguen»): the brief asked for one and it
 * was built (tutorial-ecas/guia), but it is not served anywhere — not on the page, not in /links, not for the bot.
 *
 * What this guide must never do (the brief): ask for a password, an A-Number, an MFA code or the activation QR; look
 * like a government page; promise a result. The paid help is a video call where the client types their own data.
 */
export const ECAS_PATH = "/cuenta-ecas";
export const ECAS_NAME = "Cuenta ECAS";
export const ECAS_TITLE = "Cómo crear y activar tu cuenta ECAS";
export const ECAS_ABOUT = "Aprende cómo registrarte en el portal de la Corte de Inmigración, verificar tu identidad y activar tu cuenta para consultar tu expediente.";
/** The day the steps were compared with EOIR's pages. Shown on the page and in the film. */
export const ECAS_REVIEWED = "23 de diciembre de 2026";

/** The film: 16:9 for a wide screen, 9:16 for a phone. The phone one is also the file that is sent inside a chat. */
export const ECAS_FILM = {
  wide: "/contygo/ecas/cuenta-ecas.mp4",
  tall: "/contygo/ecas/cuenta-ecas-movil.mp4",
  posterWide: "/contygo/ecas/portada.webp",
  posterTall: "/contygo/ecas/portada-movil.webp",
  /** The cover as a small 16:9 picture, for the team's card (/links). */
  thumb: "/contygo/ecas/miniatura.webp",
  seconds: 302.5,
  /** Megabytes of the phone file, as tests/cuenta-ecas.test.cjs weighs it: it must fit inside a chat. */
  chatMegabytes: 15.3,
  /** Its short address, served by next.config.mjs. */
  chatPath: "/video/ecas.mp4",
} as const;

/** EOIR's own pages, as the brief lists them. */
export const ECAS_PORTAL = "https://www.justice.gov/eoir/respondentaccess";
export const ECAS_OFFICIAL = [
  { name: "Portal del compareciente", note: "Aquí te registras y aquí entras", url: ECAS_PORTAL },
  { name: "Formulario de registro", note: "El paso 1, directo", url: "https://ereg.eoir.justice.gov/eregistration" },
  { name: "Manual de registro", note: "PDF de EOIR, en inglés", url: "https://www.justice.gov/eoir/media/1358206/dl" },
  { name: "Manual de activación", note: "PDF de EOIR, en inglés", url: "https://www.justice.gov/eoir/media/1340901/dl" },
  { name: "Manual de Okta Verify", note: "PDF de EOIR, en inglés", url: "https://www.justice.gov/eoir/media/1339321/dl" },
  { name: "Preguntas frecuentes", note: "También en español", url: "https://www.justice.gov/eoir/respondent-access-portal-frequently-asked-questions" },
  { name: "Consulta básica de tu caso", note: "Sin cuenta, en español", url: "https://acis.eoir.justice.gov/es/" },
] as const;
export const ECAS_SUPPORT = { email: "ECAS.techsupport@usdoj.gov", phone: "1-877-388-3842", hours: "Lunes a viernes, de 6 a. m. a 8 p. m. (hora del Este), excepto feriados federales." } as const;

export const ECAS_NEEDS = [
  "Tener 14 años o más y un caso ante la Corte de Inmigración (EOIR) asociado a tu número de extranjero.",
  "Tu número de extranjero (A-Number), tu nombre completo y tu fecha de nacimiento, como figuran en tus documentos.",
  "Un correo personal activo: será tu usuario para entrar.",
  "Una identificación vigente, para la verificación en la corte.",
  "Tu celular, para la aplicación Okta Verify.",
] as const;

/** `en`: the words as the official page shows them (kept in English, as the person will see them). */
export type EcasStep = { title: string; text: string; en?: readonly string[]; note?: string };
export type EcasStage = { id: string; title: string; where: string; steps: readonly EcasStep[] };
export const ECAS_STAGES: readonly EcasStage[] = [
  { id: "registro", title: "Registro en internet", where: "Desde tu celular o tu computadora", steps: [
    { title: "Entra a la página oficial de EOIR", text: "Abre el portal oficial con el botón «Ir al portal oficial» de esta página y elige «Register for an account» (registrar una cuenta).", en: ["Register for an account"] },
    { title: "Acepta el aviso inicial", text: "Lee el aviso y presiona «Agree» (aceptar). Arriba, en esa misma página, puedes cambiar el idioma a Español.", en: ["Agree"] },
    { title: "Elige el tipo de cuenta", text: "Marca «Respondent», que significa compareciente: la persona que tiene el caso. Luego presiona «Next» (siguiente).", en: ["Respondent", "Next"],
      note: "No elijas «Attorney» (abogado) ni «Fully Accredited Representative» (representante acreditado). Si pusiste la página en español, «Respondent» aparece como «Demandado»." },
    { title: "Completa tus datos", text: "Escríbelos tal como figuran en tus documentos. Revisa bien el número de extranjero, la fecha de nacimiento y el correo, y presiona «Next».", en: ["Next"] },
    { title: "Revisa y envía", text: "En «Review Your Application Before Submitting» revisa lo que escribiste. Lee la declaración, que es bajo pena de perjurio, y marca la casilla si es correcta. Confirma que no eres un robot y presiona «Submit» (enviar).", en: ["Review Your Application Before Submitting", "Submit"],
      note: "Guarda el correo de confirmación. Tu cuenta aún no está activada." },
  ] },
  { id: "verificacion", title: "Verificación presencial", where: "Vas tú, en persona", steps: [
    { title: "Ve a una Corte de Inmigración o a la BIA", text: "Tienes 90 días calendario desde tu registro en internet. Se hace en la ventanilla, que en inglés se llama «filing window». Si vence el plazo, tendrás que iniciar otra solicitud.", en: ["filing window"],
      note: "Si tienes dudas sobre acudir a la corte, consulta primero con tu abogado." },
    { title: "Lleva una identificación vigente", text: "Tiene que ser una que EOIR acepte y que no esté vencida. Abajo está la lista completa." },
    { title: "Espera el segundo correo", text: "Cuando aprueben tu solicitud, EOIR te enviará un segundo correo para activar tu cuenta." },
  ] },
  { id: "activacion", title: "Activación e ingreso", where: "Con el segundo correo", steps: [
    { title: "Abre el correo de activación", text: "Busca el mensaje «Welcome to DOJ Login!» y presiona «Activate DOJ Login Account».", en: ["Welcome to DOJ Login!", "Activate DOJ Login Account"],
      note: "El enlace vale 7 días desde que te lo envían." },
    { title: "Crea tu contraseña", text: "En «Password» presiona «Set up». Usa 12 caracteres o más, con mayúsculas, minúsculas, números y símbolos. No puede llevar partes de tu correo ni repetir tus últimas 6 contraseñas.", en: ["Password", "Set up"] },
    { title: "Configura Okta Verify en tu celular", text: "Instala la aplicación «Okta Verify». En la página presiona «Set up» junto a Okta Verify, y con la aplicación escanea el código QR que aparece en tu pantalla. Sigue las indicaciones y presiona «Continue».", en: ["Okta Verify", "Set up", "Continue"] },
    { title: "Entra a tu cuenta", text: "Vuelve a la página oficial y elige «Log in». Escribe tu correo y tu contraseña, y confirma el acceso en Okta Verify. Presiona «Continue» y elige tu caso.", en: ["Log in", "Continue"] },
  ] },
];

/** The fields of the form (step 2 of 3 of the official registration), with what each one means. */
export const ECAS_FIELDS = [
  ["First Name", "Primer nombre"], ["Middle Name", "Segundo nombre, si tienes"], ["Last Name", "Apellido"], ["Date of Birth", "Fecha de nacimiento: mes/día/año"],
  ["Primary Email", "Tu correo. Será tu usuario"], ["Confirm Primary Email", "Repite tu correo"], ["A-Number", "Número de extranjero"],
] as const;

/** The documents EOIR accepts at the window (its registration manual): one of A; or two of B; or one of B and two of C. */
export const ECAS_IDS = [
  { rule: "Uno de estos basta", items: ["Pasaporte extranjero", "Tarjeta de residente permanente", "Identificación militar de Estados Unidos", "Licencia de conducir o identificación emitida por un estado", "Identificación de una agencia de gobierno federal, estatal o local", "Permiso de trabajo (EAD)"] },
  { rule: "Si no tienes ninguno, dos de estos", items: ["Identificación escolar con foto", "Estado de cuenta de un servicio (luz, agua, teléfono)", "Tarjeta de crédito o débito con su estado de cuenta", "Estado de cuenta de un banco"] },
  { rule: "O uno de la lista anterior y dos de estos", items: ["Aviso de audiencia de EOIR", "Aviso de comparecencia (Notice to Appear)", "Formulario I-94 o I-94W", "Cualquier formulario o aviso del gobierno con tu nombre completo"] },
] as const;
export const ECAS_NO_ID = "Si no tienes documentos válidos, puedes confirmar tu identidad ante el juez de inmigración el día de tu audiencia: ese día avisa en la ventanilla que quieres completar tu registro en el portal.";
/** What to say at the window, as the brief gives it. */
export const ECAS_WINDOW = {
  en: "Hello, I would like to verify my identity to complete my registration for the EOIR Respondent Access Portal.",
  es: "Quisiera verificar mi identidad para completar mi registro en el portal de EOIR.",
} as const;

export const ECAS_CARE = [
  "Escribe tus datos solo en las páginas oficiales: terminan en justice.gov u okta-gov.com.",
  "No compartas tu contraseña, tus códigos ni el código QR con nadie.",
  "ContyGo no te pedirá tu contraseña, tu A-Number, tus códigos ni tu QR para esta guía.",
] as const;
export const ECAS_REPRESENTED = "Si tienes abogado o representante acreditado, puedes crear tu cuenta y ver tu caso, pero la presentación de documentos la hace él. Pídele a él que los presente.";

/**
 * The paid way: an advisor of ContyGo does it WITH the client, by video call, for one fixed price (the owner, 23-12-2026:
 * «le cobramos 25 $»). The advisor guides and the client types: ContyGo never receives the password, the codes or the QR,
 * and nobody can do the visit to the court for the client. Until this is a service of the platform (slug `cuenta-ecas`,
 * so the client arrives at the CRM already paid), the button opens ContyGo's WhatsApp.
 */
export const ECAS_HELP = {
  name: "Con un asesor de ContyGo",
  dollars: 25,
  includes: ["Una videollamada con un asesor, en español.", "Te guía pantalla por pantalla mientras tú escribes tus datos.", "Te deja listo para la visita a la corte: qué llevar y qué decir."],
  mind: ["La verificación en la corte la haces tú, en persona: nadie puede hacerla por ti.", "El asesor no te pedirá tu contraseña, tus códigos ni tu código QR."],
  /** The same, as the team's card and the bot read it. */
  staff: "Un asesor lo guía por videollamada mientras el cliente escribe sus datos. Todavía no se contrata en línea: el botón de la página abre el WhatsApp de ContyGo.",
} as const;
export const ECAS_DISCLAIMER = "Contenido educativo. ContyGo, marca de USA LATINO PRIME LLC, no es el gobierno de Estados Unidos ni está afiliada a él, y no es un bufete de abogados. Esta guía no es asesoría legal ni promete un resultado en tu caso. Las reglas que valen son las de EOIR.";
