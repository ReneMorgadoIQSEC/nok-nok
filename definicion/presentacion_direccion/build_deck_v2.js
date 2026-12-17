const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("/Users/albertomarin/.claude/skills/synced/75d33283-447d-49dc-bf1b-aa91d9d728b8_830d8a9f-cec4-4dbb-af68-21d473980520/pptx/scripts/apply_theme.js");

const OUT = process.argv[2] || "NokNok_Direccion_v2.pptx";

const THEME = {
  name: "Nok Nok IQsec",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B2333", lt1: "FFFFFF", dk2: "14213D", lt2: "EEF2F7",
    accent1: "2EC4B6", accent2: "FCA311", accent3: "3D5A80",
    accent4: "98C1D9", accent5: "E76F51", accent6: "6B7A90",
    hlink: "3D5A80", folHlink: "6B7A90",
  },
};
const HEX = THEME.colors;

async function icon(name, color, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(fa[name], { color: "#" + color, size })
  );
  const buf = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = "Nok Nok — Ficha del prototipo (v2)";
  pres.author = "IQsec";
  pres.company = "IQsec";
  const C = pres.SchemeColor;
  const W = 13.333;

  // ---------- Layouts ----------
  pres.defineSlideMaster({
    title: "PORTADA",
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.2, w: 8.5, h: 1.3, fontSize: 60, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 3.6, w: 8.0, h: 1.2, fontSize: 22, color: C.accent4, valign: "top", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "CIERRE",
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 0.6, w: 11.7, h: 0.9, fontSize: 36, bold: true, color: C.background1, valign: "middle", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 1.5, w: 11.7, h: 0.6, fontSize: 20, color: C.accent4, valign: "top", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "CONTENIDO",
    background: { color: C.background1 },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.9, fontSize: 32, bold: true, color: C.text2, valign: "middle", margin: 0 }, text: "" } },
      { text: { text: "IQsec · Nok Nok · Uso interno", options: { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
    ],
    slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: "right" },
  });

  const I = {
    key: await icon("FaKey", HEX.accent1), fp: await icon("FaFingerprint", HEX.accent1),
    qr: await icon("FaQrcode", HEX.accent1), user: await icon("FaUserPlus", HEX.accent1),
    mail: await icon("FaEnvelopeOpenText", HEX.accent1), mobile: await icon("FaMobileAlt", HEX.lt1),
    server: await icon("FaServer", HEX.lt1), globe: await icon("FaGlobe", HEX.lt1),
    shield: await icon("FaShieldAlt", HEX.accent1), mask: await icon("FaUserSecret", HEX.accent5),
    sms: await icon("FaSms", HEX.accent5), lockOpen: await icon("FaUnlockAlt", HEX.accent5),
    clock: await icon("FaHourglassHalf", HEX.accent1), link: await icon("FaLink", HEX.accent1),
    face: await icon("FaUserCheck", HEX.accent1), cube: await icon("FaCubes", HEX.lt1),
    keyW: await icon("FaKey", HEX.lt1), fpW: await icon("FaFingerprint", HEX.lt1),
    qrW: await icon("FaQrcode", HEX.lt1), userW: await icon("FaUserPlus", HEX.lt1),
    redoW: await icon("FaRedoAlt", HEX.lt1),
  };

  // helpers
  const card = (s, x, y, w, h, name, fill = C.background2) =>
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { type: "none" }, objectName: name });
  const circleIcon = (s, data, x, y, d, fill, name) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: name + " círculo" });
    const p = d * 0.26;
    s.addImage({ data, x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, objectName: name + " ícono", altText: name });
  };
  const txt = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, color: C.text1, fontSize: 16, valign: "top" }, o));
  const chip = (s, label, x, y, w, fill, color, name) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.36, rectRadius: 0.18, fill: { color: fill }, line: { type: "none" }, objectName: name });
    txt(s, label, { x, y, w, h: 0.36, fontSize: 12, bold: true, color, align: "center", valign: "middle" });
  };
  const flow = (s, steps, y, opts = {}) => {
    const n = steps.length, gap = 0.35, x0 = 0.6, total = 12.1;
    const w = (total - gap * (n - 1)) / n, h = opts.h || 2.0;
    steps.forEach((st, i) => {
      const x = x0 + i * (w + gap);
      card(s, x, y, w, h, `Paso ${i + 1}`, st.hl ? C.text2 : C.background2);
      txt(s, String(i + 1), { x: x + 0.25, y: y + 0.22, w: 0.6, h: 0.5, fontSize: 26, bold: true, color: st.hl ? C.accent1 : C.accent3 });
      txt(s, st.t, { x: x + 0.25, y: y + 0.75, w: w - 0.5, h: 0.45, fontSize: 16, bold: true, color: st.hl ? C.background1 : C.text2 });
      txt(s, st.d, { x: x + 0.25, y: y + 1.2, w: w - 0.5, h: h - 1.3, fontSize: 13, color: st.hl ? C.accent4 : C.text1 });
      if (i < n - 1) s.addShape(pres.shapes.RIGHT_TRIANGLE ? pres.shapes.ISOSCELES_TRIANGLE : pres.shapes.ISOSCELES_TRIANGLE,
        { x: x + w + 0.08, y: y + h / 2 - 0.1, w: 0.2, h: 0.2, rotate: 90, fill: { color: HEX.accent4 }, line: { type: "none" }, objectName: `Flecha ${i + 1}` });
    });
  };

  Object.assign(I, {
    bank: await icon("FaUniversity", HEX.accent1), gov: await icon("FaLandmark", HEX.accent1),
    users: await icon("FaUsers", HEX.accent1), building: await icon("FaBuilding", HEX.accent1),
    warn: await icon("FaExclamationTriangle", HEX.accent5), cost: await icon("FaHeadset", HEX.accent5),
    lock: await icon("FaLock", HEX.accent5), keyboard: await icon("FaKeyboard", HEX.accent3),
    db: await icon("FaDatabase", HEX.accent3), sms2: await icon("FaSms", HEX.accent3),
    ok: await icon("FaSignInAlt", HEX.accent3),
  });
  const STATUS = {
    hoy: ["Funciona hoy", C.accent1],
    dis: ["Diseñado", C.accent2],
  };

  // ---------- 1. Portada ----------
  pres.addSection({ title: "Inicio" });
  let s = pres.addSlide({ masterName: "PORTADA", sectionTitle: "Inicio" });
  s.addText("Nok Nok", { placeholder: "title" });
  s.addText("Acceso sin contraseñas con passkeys y la biometría del móvil", { placeholder: "body" });
  txt(s, "Ficha del prototipo · Dirección · Noviembre 2026\nNok Nok es nombre de trabajo", { x: 0.8, y: 6.1, w: 8, h: 0.7, fontSize: 14, color: C.accent6 });
  circleIcon(s, I.fpW, 9.9, 2.0, 2.6, C.accent3, "Huella");
  s.addShape(pres.shapes.OVAL, { x: 9.55, y: 1.65, w: 3.3, h: 3.3, fill: { type: "none" }, line: { color: HEX.accent1, width: 2 }, objectName: "Anillo" });
  s.addNotes("Esta es la ficha del prototipo Nok Nok: qué problema ataca, cómo se resuelve hoy, cómo lo resuelve Nok Nok, sus características, cómo funciona y en qué estado está. Es un prototipo de IQsec que demuestra la autenticación sin contraseñas con FIDO siguiendo el modelo de Nok Nok; no es un producto terminado ni un SDK. Nok Nok es un nombre de trabajo: es marca registrada de Nok Nok Labs, hoy parte de OneSpan, así que si el proyecto sale del laboratorio habría que renombrarlo.");

  // ---------- 2. Problema ----------
  pres.addSection({ title: "Problema" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Problema" });
  s.addText("El problema: las contraseñas son el punto más débil del acceso", { placeholder: "title" });
  const probs = [
    [I.lockOpen, "Se roban y se reutilizan", "Una contraseña filtrada en un sitio abre la puerta a otros servicios del mismo usuario."],
    [I.mask, "Caen en phishing", "Un sitio falso convence al usuario de escribirla y el atacante entra como si fuera él."],
    [I.sms, "El OTP por SMS no basta", "El código se intercepta o se obtiene con ingeniería social o duplicado de SIM."],
  ];
  probs.forEach(([ic, t, d], i) => {
    const y = 1.55 + i * 1.6;
    circleIcon(s, ic, 0.6, y, 1.0, "FBE3DC", t);
    txt(s, t, { x: 1.9, y: y + 0.02, w: 5.2, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
    txt(s, d, { x: 1.9, y: y + 0.5, w: 5.2, h: 0.8, fontSize: 15 });
  });
  card(s, 7.7, 1.55, 5.0, 4.7, "Impacto", C.background2);
  txt(s, "Lo que provoca", { x: 8.1, y: 1.85, w: 4.2, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
  const imp = [
    [I.warn, "Fraude por toma de cuenta", "El atacante opera con la identidad del usuario."],
    [I.cost, "Costo de soporte", "Restablecer contraseñas y desbloquear cuentas."],
    [I.lock, "Fricción y abandono", "Contraseñas largas, códigos que no llegan."],
  ];
  imp.forEach(([ic, t, d], i) => {
    const y = 2.5 + i * 1.2;
    s.addImage({ data: ic, x: 8.1, y: y + 0.05, w: 0.45, h: 0.45, objectName: t + " ícono", altText: t });
    txt(s, t, { x: 8.75, y, w: 3.7, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
    txt(s, d, { x: 8.75, y: y + 0.4, w: 3.7, h: 0.6, fontSize: 14 });
  });
  s.addNotes("El problema no es nuevo: las contraseñas se filtran, se reutilizan y se entregan en sitios falsos. Los códigos por SMS ayudan, pero se interceptan o se obtienen con ingeniería social. El resultado es fraude por toma de cuenta, costo de soporte por restablecimientos y usuarios frustrados.");

  // ---------- 3. Hoy ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Problema" });
  s.addText("Hoy: contraseña más código por SMS, y cada paso se puede atacar", { placeholder: "title" });
  const today = [
    [I.keyboard, "El usuario escribe su contraseña", "La puede capturar un sitio falso o un malware."],
    [I.db, "El servidor la compara", "La base guarda secretos: si se filtra, se atacan todas las cuentas."],
    [I.sms2, "Llega un código por SMS", "Se intercepta, se pide por teléfono o se desvía con duplicado de SIM."],
    [I.ok, "Acceso concedido", "El servidor no sabe si quien escribió todo era el usuario real."],
  ];
  const tw = (12.1 - 0.35 * 3) / 4;
  today.forEach(([ic, t, d], i) => {
    const x = 0.6 + i * (tw + 0.35);
    card(s, x, 1.6, tw, 2.3, t);
    circleIcon(s, ic, x + 0.3, 1.85, 0.8, C.background1, t);
    txt(s, t, { x: x + 0.3, y: 2.8, w: tw - 0.6, h: 0.9, fontSize: 17, bold: true, color: C.text2 });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.05, w: tw, h: 1.5, rectRadius: 0.12, fill: { color: "FBE3DC" }, line: { type: "none" }, objectName: `Riesgo ${i + 1}` });
    s.addImage({ data: I.warn, x: x + 0.3, y: 4.25, w: 0.35, h: 0.35, objectName: `Riesgo ${i + 1} ícono`, altText: "Riesgo" });
    txt(s, d, { x: x + 0.8, y: 4.2, w: tw - 1.0, h: 1.2, fontSize: 14 });
    if (i < 3) s.addShape(pres.shapes.ISOSCELES_TRIANGLE, { x: x + tw + 0.08, y: 2.65, w: 0.2, h: 0.2, rotate: 90, fill: { color: HEX.accent4 }, line: { type: "none" }, objectName: `Flecha ${i + 1}` });
  });
  txt(s, "Todo el modelo depende de secretos que el usuario conoce o recibe, y que por eso se pueden robar.",
    { x: 0.6, y: 5.9, w: 12.1, h: 0.5, fontSize: 18, bold: true, color: C.accent3 });
  s.addNotes("Así se autentica hoy la mayoría de servicios: contraseña más código por SMS. Cada paso tiene un punto de ataque: la contraseña se captura, la base del servidor guarda secretos que se pueden filtrar y el SMS se intercepta. El fondo del problema es que todo depende de secretos que se pueden robar o entregar.");

  // ---------- 4. Cómo lo resuelve ----------
  pres.addSection({ title: "Solución" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Solución" });
  s.addText("Cómo lo resuelve: una llave en el teléfono en lugar de un secreto", { placeholder: "title" });
  const hdr = (t, fill, color) => ({ text: t, options: { bold: true, fill: { color: fill }, color, fontSize: 16 } });
  const rows = [
    ["Qué hace el usuario", "Escribe contraseña y código", "Pone su huella, rostro o PIN"],
    ["Qué guarda el servidor", "Secretos (hash de contraseñas)", "Solo llaves públicas: no sirven para entrar"],
    ["Ante un sitio falso", "El usuario entrega sus datos", "La llave no funciona fuera del dominio real"],
    ["Ante duplicado de SIM", "El atacante recibe el código", "No hay código que interceptar"],
    ["Quién se registra", "Cualquiera con los datos", "Una persona real, con prueba de vida"],
  ];
  const tbl = [[hdr("", HEX.dk2, HEX.lt1), hdr("Hoy", HEX.dk2, HEX.lt1), hdr("Con Nok Nok", HEX.dk2, HEX.accent1)]]
    .concat(rows.map(([a, b, c], i) => [
      { text: a, options: { bold: true, color: HEX.dk2, fill: { color: i % 2 ? HEX.lt1 : HEX.lt2 } } },
      { text: b, options: { color: HEX.dk1, fill: { color: i % 2 ? HEX.lt1 : HEX.lt2 } } },
      { text: c, options: { bold: true, color: HEX.dk2, fill: { color: i % 2 ? "E6F8F6" : "D5F5F2" } } },
    ]));
  s.addTable(tbl, { x: 0.6, y: 1.55, w: 12.1, colW: [3.1, 4.3, 4.7], fontSize: 15, rowH: 0.62, valign: "middle", margin: [0.06, 0.15, 0.06, 0.15], border: { type: "solid", pt: 1, color: HEX.lt1 }, objectName: "Comparación hoy vs Nok Nok" });
  card(s, 0.6, 5.55, 12.1, 1.0, "Idea clave", C.text2);
  s.addImage({ data: I.keyW, x: 0.9, y: 5.78, w: 0.55, h: 0.55, objectName: "Llave ícono", altText: "Llave" });
  txt(s, "La llave privada nunca sale del teléfono y solo se desbloquea con la biometría del usuario. Es el estándar FIDO2 de passkeys que usan Apple, Google y Microsoft.",
    { x: 1.7, y: 5.55, w: 10.8, h: 1.0, fontSize: 15, color: C.background1, valign: "middle" });
  s.addNotes("Nok Nok cambia el secreto por una llave criptográfica. El teléfono genera un par de llaves: la privada se queda en el dispositivo, protegida por la biometría, y el servidor solo guarda la pública. Al entrar, el servidor manda un desafío y el teléfono lo firma. Como la llave está ligada al dominio real, un sitio falso no la puede usar. Y en el alta, la prueba de vida de IQsec confirma que la cuenta pertenece a una persona real.");

  // ---------- 5. Características ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Solución" });
  s.addText("Características del prototipo", { placeholder: "title" });
  const feats = [
    [I.key, "Passkeys FIDO2", "Sin contraseñas: la llave se crea y vive en el teléfono.", "hoy"],
    [I.fp, "Biometría local", "Huella, rostro o PIN se validan en el dispositivo; nunca llegan al servidor.", "hoy"],
    [I.face, "Prueba de vida en el alta", "El antispoofing de IQsec confirma que es una persona real.", "hoy"],
    [I.shield, "Resistente a phishing", "La llave está ligada al dominio y a la app verificados.", "hoy"],
    [I.qr, "Login web por QR", "La computadora se autoriza escaneando un QR con el teléfono.", "dis"],
    [I.mail, "Recuperación por OTP", "Código por correo o SMS para recuperar el acceso y crear una llave nueva.", "dis"],
  ];
  feats.forEach(([ic, t, d, st], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.6 + col * 4.15, y = 1.5 + row * 2.45;
    card(s, x, y, 3.8, 2.25, t);
    circleIcon(s, ic, x + 0.3, y + 0.3, 0.8, C.background1, t);
    chip(s, STATUS[st][0], x + 2.1, y + 0.32, 1.45, STATUS[st][1], C.text2, `Estado ${t}`);
    txt(s, t, { x: x + 0.3, y: y + 1.2, w: 3.3, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
    txt(s, d, { x: x + 0.3, y: y + 1.6, w: 3.25, h: 0.6, fontSize: 13 });
  });
  txt(s, [
    { text: "Fuera del alcance del prototipo: ", options: { bold: true, color: HEX.dk2 } },
    { text: "motor de riesgo, políticas por ubicación, consola de administración e integración con SAML u OIDC." },
  ], { x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 13, color: C.accent6 });
  s.addNotes("Cuatro características ya funcionan en el prototipo: passkeys, biometría local, prueba de vida en el alta y la resistencia a phishing por dominio verificado. El login web por QR y la recuperación por OTP están diseñados; de la recuperación, los servicios del servidor ya existen. Para no prometer de más: el prototipo no tiene motor de riesgo, consola de administración ni integración con SAML u OIDC. La app captura la ubicación, pero hoy el servidor no la usa.");

  // ---------- 6. Cómo funciona ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Solución" });
  s.addText("Cómo funciona, a grandes rasgos", { placeholder: "title" });
  flow(s, [
    { t: "1 · Alta", d: "Datos, código al correo, creación de la passkey y prueba de vida." },
    { t: "2 · Entrar en la app", d: "El teléfono pide la biometría y firma un desafío del servidor.", hl: true },
    { t: "3 · Entrar en la web", d: "El portal muestra un QR; el teléfono lo escanea y autoriza." },
    { t: "4 · Recuperar", d: "Si pierde el teléfono, un código de un solo uso le permite crear una llave nueva." },
  ], 1.55, { h: 2.3 });
  const parts = [[I.mobile, "App móvil", "Android e iOS · guarda la llave privada"], [I.server, "Servidor", "Valida firmas · guarda solo llaves públicas"], [I.globe, "Portal web", "Login autorizado desde el teléfono"]];
  parts.forEach(([ic, t, d], i) => {
    const x = 0.6 + i * 4.15;
    card(s, x, 4.4, 3.8, 1.5, t, C.text2);
    circleIcon(s, ic, x + 0.25, 4.7, 0.9, C.accent3, t);
    txt(s, t, { x: x + 1.35, y: 4.6, w: 2.3, h: 0.45, fontSize: 18, bold: true, color: C.background1 });
    txt(s, d, { x: x + 1.35, y: 5.05, w: 2.3, h: 0.75, fontSize: 13, color: C.accent4 });
    if (i < 2) s.addShape(pres.shapes.LEFT_RIGHT_ARROW, { x: x + 3.83, y: 5.0, w: 0.3, h: 0.3, fill: { color: HEX.accent1 }, line: { type: "none" }, objectName: `Conexión ${i + 1}` });
  });
  txt(s, "El detalle de cada paso (historias de usuario HU-001 a HU-005) está en el anexo.",
    { x: 0.6, y: 6.2, w: 12.1, h: 0.4, fontSize: 13, italic: true, color: C.accent3 });
  s.addNotes("Cuatro momentos cubren el ciclo de vida de la cuenta. En el alta el usuario da sus datos, confirma su correo, el teléfono crea la passkey y se hace la prueba de vida. Para entrar, el servidor envía un desafío y el teléfono lo firma tras la biometría. Para la web, el portal muestra un QR de corta vida y el teléfono lo autoriza. Si pierde el teléfono, recupera el acceso con un código y crea una llave nueva. Son tres piezas: app móvil, servidor y portal web.");

  // ---------- 7. Dónde podría usarse ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Solución" });
  s.addText("Dónde podría usarse", { placeholder: "title" });
  chip(s, "Hipótesis por validar: aún no hay un caso de uso definido", 0.6, 1.3, 5.6, C.accent2, C.text2, "Aviso hipótesis");
  const uses = [
    [I.bank, "Banca y fintech", "Entrar a la banca web o móvil y autorizar operaciones con la huella, sin OTP por SMS."],
    [I.gov, "Gobierno y trámites", "Cuentas ligadas a una persona real gracias a la prueba de vida en el alta."],
    [I.users, "Apps de clientes de IQsec", "Sumar acceso sin contraseña a clientes que ya confían en la verificación de identidad de IQsec."],
    [I.building, "Acceso interno", "Portales internos de IQsec con login por QR desde el teléfono del colaborador."],
  ];
  uses.forEach(([ic, t, d], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * 6.15, y = 2.0 + row * 2.3;
    card(s, x, y, 5.95, 2.05, t);
    circleIcon(s, ic, x + 0.3, y + 0.5, 1.0, C.background1, t);
    txt(s, t, { x: x + 1.6, y: y + 0.35, w: 4.1, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
    txt(s, d, { x: x + 1.6, y: y + 0.85, w: 4.1, h: 1.0, fontSize: 14 });
  });
  s.addNotes("Estos son escenarios posibles, no compromisos. El rumbo lo decide Dirección. Donde más sentido tiene es en servicios donde el fraude por toma de cuenta cuesta caro y donde la prueba de vida de IQsec aporta: banca, fintech y gobierno.");

  // ---------- 8. Tecnología ----------
  pres.addSection({ title: "Tecnología y estado" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tecnología y estado" });
  s.addText("Tecnología: estándares abiertos y un solo código para Android e iOS", { placeholder: "title" });
  const stack = [
    [I.mobile, "App móvil", ["Kotlin Multiplatform + Compose", "Credential Manager (Android)", "AuthenticationServices (iOS)", "Lectura de QR con CameraX y ML Kit", "Prueba de vida IQsec (antispoofing)"]],
    [I.server, "Servidor", [".NET 8 con la librería Fido2", "Estándar FIDO2 / WebAuthn", "Sesiones con JWT", "Base de datos SQL", "Docker"]],
    [I.globe, "Portal web", ["Angular", "WebAuthn del navegador", "Tiempo real para el login por QR", "Dominio verificado para passkeys"]],
  ];
  stack.forEach(([ic, t, items], i) => {
    const x = 0.6 + i * 4.15;
    card(s, x, 1.5, 3.8, 0.85, t, C.text2);
    s.addImage({ data: ic, x: x + 0.3, y: 1.7, w: 0.45, h: 0.45, objectName: t + " ícono", altText: t });
    txt(s, t, { x: x + 0.95, y: 1.5, w: 2.7, h: 0.85, fontSize: 18, bold: true, color: C.background1, valign: "middle" });
    card(s, x, 2.45, 3.8, 2.85, t + " detalle");
    txt(s, items.map((it, j) => ({ text: it, options: { bullet: true, breakLine: j < items.length - 1 } })),
      { x: x + 0.3, y: 2.65, w: 3.3, h: 2.5, fontSize: 14, paraSpaceAfter: 6 });
  });
  card(s, 0.6, 5.5, 12.1, 1.1, "Servicios", "D5F5F2");
  circleIcon(s, I.cube, 0.85, 5.62, 0.85, C.accent3, "Servicios");
  txt(s, "Servicios de apoyo", { x: 1.95, y: 5.6, w: 3, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
  txt(s, "OTP por SMS y correo vía WS Fielnet · Verificación de app y dominio para Android e iOS",
    { x: 1.95, y: 6.0, w: 10.5, h: 0.5, fontSize: 13 });
  s.addNotes("FIDO2 y WebAuthn son los mismos estándares que usan Apple, Google y Microsoft para passkeys, así que no dependemos de un proveedor. Kotlin Multiplatform permite un solo código para Android e iOS. El servidor es .NET 8 con la librería Fido2 y corre en Docker. Los OTP salen por el WS de Fielnet.");

  // ---------- 9. Estado y próximos pasos ----------
  s = pres.addSlide({ masterName: "CIERRE", sectionTitle: "Tecnología y estado" });
  s.addText("Estado actual y próximos pasos", { placeholder: "title" });
  s.addText("La base funciona; el login web por QR es lo que completa la demo", { placeholder: "body" });
  const stcols = [
    ["Funciona hoy", C.accent1, ["Alta con passkey y prueba de vida", "Login en el móvil con biometría", "Servidor FIDO2 y OTP"]],
    ["Diseñado", C.accent2, ["Login web por QR", "Enlace de dispositivo", "Pantallas de recuperación"]],
  ];
  stcols.forEach(([t, fill, items], i) => {
    const x = 0.8 + i * 3.0;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 2.5, w: 2.8, h: 0.5, rectRadius: 0.12, fill: { color: fill }, line: { type: "none" }, objectName: t });
    txt(s, t, { x: x + 0.2, y: 2.5, w: 2.4, h: 0.5, fontSize: 16, bold: true, color: C.text2, valign: "middle" });
    card(s, x, 3.1, 2.8, 3.3, t + " lista", "1F2E52");
    txt(s, items.map((it, j) => ({ text: it, options: { bullet: true, breakLine: j < items.length - 1 } })),
      { x: x + 0.2, y: 3.3, w: 2.45, h: 3.0, fontSize: 14, color: C.background1, paraSpaceAfter: 10 });
  });
  const next = [
    ["1", "Construir el login web por QR", "Cierra las funcionalidades del prototipo."],
    ["2", "Demo de punta a punta", "Alta, login en el móvil y login en la web."],
    ["3", "Decidir el rumbo", "Prototipo de referencia o un caso real."],
    ["4", "Nombre, si sale del laboratorio", "\"Nok Nok\" es marca de terceros (OneSpan)."],
  ];
  next.forEach(([n, t, d], i) => {
    const y = 2.5 + i * 1.0;
    txt(s, n, { x: 7.0, y, w: 0.5, h: 0.8, fontSize: 32, bold: true, color: C.accent1 });
    txt(s, t, { x: 7.6, y: y + 0.05, w: 5.0, h: 0.4, fontSize: 17, bold: true, color: C.background1 });
    txt(s, d, { x: 7.6, y: y + 0.45, w: 5.0, h: 0.4, fontSize: 13, color: C.accent4 });
  });
  s.addNotes("Hoy ya se puede demostrar el alta con prueba de vida y el login con passkey en el móvil. El login web por QR tiene el diseño cerrado y es lo siguiente. Con la demo completa, Dirección decide si se queda como prototipo de referencia o se lleva a un caso real. Si sale del laboratorio, hay que cambiar el nombre: Nok Nok es marca registrada de Nok Nok Labs, hoy de OneSpan.");

  // ---------- Anexo ----------
  // ---------- 5. HU crear cuenta ----------
  pres.addSection({ title: "Anexo" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Anexo" });
  s.addText("Crear cuenta: identidad verificada desde el primer minuto", { placeholder: "title" });
  chip(s, "HU-001 / HU-002 · Implementada en móvil", 0.6, 1.3, 4.2, C.accent1, C.text2, "Estado");
  flow(s, [
    { t: "Datos", d: "Nombre, correo y teléfono, con validación de campos." },
    { t: "Código", d: "OTP al correo para confirmar que es suyo; reenvío limitado." },
    { t: "Passkey", d: "El teléfono crea la llave y la protege con huella, rostro o PIN." },
    { t: "Prueba de vida", d: "SDK antispoofing de IQsec: confirma que es una persona real.", hl: true },
    { t: "Listo", d: "Cuenta activa; el usuario entra al Home." },
  ], 2.0, { h: 2.3 });
  card(s, 0.6, 4.75, 12.1, 1.6, "Diferenciador", C.background2);
  circleIcon(s, I.face, 0.95, 5.05, 1.0, C.background1, "Prueba de vida");
  txt(s, "Diferenciador IQsec", { x: 2.25, y: 5.0, w: 9.5, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
  txt(s, "La mayoría de soluciones de passkeys solo crean la llave. Nok Nok además verifica a la persona con nuestra prueba de vida, así que la llave queda ligada a alguien real desde el alta.",
    { x: 2.25, y: 5.42, w: 10.1, h: 0.85, fontSize: 15 });
  s.addNotes("El alta es donde más se diferencia Nok Nok: además del código al correo y la passkey, integramos la prueba de vida del SDK antispoofing de IQsec. Si es real, avanza; si detecta un intento falso, repite hasta tres veces. La prueba de vida se puede posponer y hacer después.");

  // ---------- 6. HU login ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Anexo" });
  s.addText("Iniciar sesión: el usuario entra con su huella, no con una contraseña", { placeholder: "title" });
  chip(s, "HU-003 · Implementada en móvil", 0.6, 1.3, 3.4, C.accent1, C.text2, "Estado");
  flow(s, [
    { t: "Correo", d: "El usuario indica su cuenta." },
    { t: "Ubicación", d: "La app registra desde dónde se solicita el acceso." },
    { t: "Biometría", d: "Face ID, Touch ID, huella o PIN del propio teléfono.", hl: true },
    { t: "Firma", d: "La passkey firma un desafío único que el servidor valida." },
    { t: "Acceso", d: "Se crea la sesión y el usuario llega al Home." },
  ], 2.0, { h: 2.3 });
  const facts = [
    ["0", "contraseñas que el usuario\ndebe recordar o escribir"],
    ["1", "llave privada por dispositivo,\nque nunca sale del teléfono"],
    ["1 uso", "por desafío: una firma\ncapturada no se puede repetir"],
  ];
  facts.forEach(([n, l], i) => {
    const x = 0.6 + i * 4.15;
    txt(s, n, { x, y: 4.75, w: 3.8, h: 0.9, fontSize: 48, bold: true, color: C.accent3 });
    txt(s, l, { x, y: 5.65, w: 3.8, h: 0.8, fontSize: 14, color: C.text1 });
  });
  s.addNotes("El login usa el estándar FIDO: el servidor manda un desafío, el teléfono lo firma con la passkey después de pedir la biometría, y el servidor verifica la firma con la llave pública que guardó en el alta. Por transición, hoy la app también acepta contraseña como alternativa.");

  // ---------- 7. HU QR ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Anexo" });
  s.addText("Login web por QR: la computadora se desbloquea desde el teléfono", { placeholder: "title" });
  chip(s, "HU-004 · Diseñada, por construir", 0.6, 1.3, 3.5, C.accent2, C.text2, "Estado");
  // three-lane sequence
  const lanes = [["Portal web", I.globe], ["App móvil", I.mobile], ["Servidor", I.server]];
  lanes.forEach(([t, ic], i) => {
    const x = 0.6 + i * 4.15;
    card(s, x, 1.95, 3.8, 0.75, t, C.text2);
    s.addImage({ data: ic, x: x + 0.25, y: 2.1, w: 0.45, h: 0.45, objectName: t + " ícono", altText: t });
    txt(s, t, { x: x + 0.85, y: 1.95, w: 2.8, h: 0.75, fontSize: 18, bold: true, color: C.background1, valign: "middle" });
  });
  const seq = [
    [0, "1. Muestra un QR dinámico que vence en 3 minutos"],
    [1, "2. Escanea y muestra el origen: navegador, sistema y ubicación"],
    [1, "3. El usuario autoriza con su biometría; la passkey firma"],
    [2, "4. Valida la firma, el dominio y que el QR no se haya usado"],
    [0, "5. Recibe la aprobación por WebSocket y abre la sesión"],
  ];
  seq.forEach(([lane, t], i) => {
    const x = 0.6 + lane * 4.15, y = 2.95 + i * 0.72;
    card(s, x, y, 3.8, 0.6, `Paso QR ${i + 1}`, i === 2 ? "D5F5F2" : C.background2);
    txt(s, t, { x: x + 0.2, y, w: 3.45, h: 0.6, fontSize: 13, valign: "middle", color: C.text2 });
  });
  txt(s, "Si el usuario no reconoce la solicitud, la rechaza y el portal se entera en el momento. Alternativa: notificación push al teléfono.",
    { x: 0.6, y: 6.6, w: 12.1, h: 0.35, fontSize: 13, italic: true, color: C.accent3 });
  s.addNotes("Esta es la funcionalidad más vistosa para una demo. El portal abre un canal en tiempo real y muestra un QR de corta vida. El teléfono, que ya tiene sesión y passkey, lo escanea, le muestra al usuario desde qué navegador y lugar se pide el acceso, y firma con la passkey tras la biometría. El servidor valida y avisa al portal. Ya está diseñada a nivel de diagramas de secuencia, incluidos los casos de error.");

  // ---------- 8. HU OTP ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Anexo" });
  s.addText("Recuperar la cuenta sin depender de una contraseña", { placeholder: "title" });
  chip(s, "HU-005 · Servidor listo, pantallas pendientes", 0.6, 1.3, 4.5, C.accent2, C.text2, "Estado");
  const otp = [
    [I.mail, "1. Correo de la cuenta", "El usuario indica el correo con el que se registró."],
    [I.clock, "2. Código de un solo uso", "Llega un OTP por correo (o SMS). Se puede reenviar si no llega."],
    [I.key, "3. Nueva passkey", "Con el código válido recupera el acceso y registra una llave nueva."],
  ];
  otp.forEach(([ic, t, d], i) => {
    const y = 2.0 + i * 1.45;
    circleIcon(s, ic, 0.6, y, 1.0, C.background2, t);
    txt(s, t, { x: 1.9, y: y + 0.05, w: 5.0, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
    txt(s, d, { x: 1.9, y: y + 0.5, w: 5.0, h: 0.7, fontSize: 15 });
  });
  card(s, 7.6, 2.0, 5.1, 4.1, "Estado OTP", C.background2);
  txt(s, "Lo que ya existe", { x: 7.95, y: 2.3, w: 4.4, h: 0.45, fontSize: 18, bold: true, color: C.text2 });
  txt(s, [
    { text: "Envío y verificación de código por SMS y por correo en el servidor", options: { bullet: true, breakLine: true } },
    { text: "Mismo mecanismo que ya usa el alta de cuenta", options: { bullet: true, breakLine: true } },
    { text: "Pantallas de recuperación en la app: pendientes", options: { bullet: true } },
  ], { x: 7.95, y: 2.85, w: 4.4, h: 3.0, fontSize: 15, paraSpaceAfter: 10 });
  s.addNotes("La recuperación cierra el ciclo: si el usuario cambia o pierde el teléfono, recupera el acceso con un código de un solo uso. Los servicios de OTP por SMS y correo ya están en el servidor y se usan en el alta; faltan las pantallas del flujo de recuperación.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch(e => { console.error(e); process.exit(1); });
