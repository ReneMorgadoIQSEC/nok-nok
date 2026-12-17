const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("/Users/albertomarin/.claude/skills/synced/75d33283-447d-49dc-bf1b-aa91d9d728b8_830d8a9f-cec4-4dbb-af68-21d473980520/pptx/scripts/apply_theme.js");

const OUT = process.argv[2] || "NokNok_Direccion_v3.pptx";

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
  pres.title = "Nok Nok — Ficha del prototipo (v3)";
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
  s.addNotes("Esta es la ficha del prototipo Nok Nok: qué problema ataca, cómo se resuelve hoy, cómo lo resuelve Nok Nok y, sobre su arquitectura, cómo funciona cada flujo y en qué estado está. Es un prototipo de IQsec que demuestra la autenticación sin contraseñas con FIDO siguiendo el modelo de Nok Nok; no es un producto terminado ni un SDK. Nok Nok es un nombre de trabajo: es marca registrada de Nok Nok Labs, hoy parte de OneSpan, así que si el proyecto sale del laboratorio habría que renombrarlo.");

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

  // ---------- Arquitectura ----------
  Object.assign(I, {
    mobileT: await icon("FaMobileAlt", HEX.dk2), serverT: await icon("FaServer", HEX.dk2),
    globeT: await icon("FaGlobe", HEX.dk2), cubeT: await icon("FaCubes", HEX.dk2),
  });
  const COMPS = {
    app: { x: 0.6, y: 2.4, w: 2.3, h: 2.7, t: "App móvil", ic: [I.mobile, I.mobileT], sub: ["Android e iOS (KMP)", "Llave privada, protegida con biometría", "Prueba de vida IQsec"] },
    srv: { x: 3.75, y: 2.4, w: 2.3, h: 2.7, t: "Servidor de autenticación", ic: [I.server, I.serverT], sub: [".NET 8 · FIDO2", "Guarda solo llaves públicas", "Emite la sesión (JWT)"] },
    web: { x: 6.9, y: 1.5, w: 2.0, h: 1.75, t: "Portal web", ic: [I.globe, I.globeT], sub: ["Angular, en el navegador"] },
    otp: { x: 6.9, y: 4.25, w: 2.0, h: 1.6, t: "WS Fielnet", ic: [I.cube, I.cubeT], sub: ["OTP por SMS y correo"] },
  };
  const LINKS = {
    api: { x: 2.9, y: 3.75, w: 0.85, h: 0, label: "API", lx: 2.9, ly: 3.4 },
    web: { x: 6.05, y: 2.75, w: 0.85, h: 0, label: "API · tiempo real", lx: 5.95, ly: 2.25, lw: 1.05 },
    otp: { x: 6.05, y: 4.75, w: 0.85, h: 0, label: "OTP", lx: 6.05, ly: 4.4 },
  };
  const OFF = "C9D2DE";
  const arch = (s, cfg) => {
    const on = k => !cfg.active || cfg.active.includes(k);
    Object.entries(COMPS).forEach(([k, c]) => {
      const a = on(k);
      card(s, c.x, c.y, c.w, c.h, c.t, a ? C.text2 : C.background2);
      s.addImage({ data: a ? c.ic[0] : c.ic[1], x: c.x + 0.2, y: c.y + 0.2, w: 0.4, h: 0.4, objectName: c.t + " ícono", altText: c.t });
      txt(s, c.t, { x: c.x + 0.7, y: c.y + 0.15, w: c.w - 0.8, h: 0.55, fontSize: 14, bold: true, color: a ? C.background1 : C.accent6, valign: "middle" });
      txt(s, c.sub.map((it, j) => ({ text: it, options: { bullet: true, breakLine: j < c.sub.length - 1 } })),
        { x: c.x + 0.2, y: c.y + 0.85, w: c.w - 0.35, h: c.h - 1.0, fontSize: 12, color: a ? C.accent4 : C.accent6, paraSpaceAfter: 4 });
    });
    Object.entries(LINKS).forEach(([k, l]) => {
      const a = on(k);
      s.addShape(pres.shapes.LINE, { x: l.x, y: l.y, w: l.w, h: l.h, line: { color: a ? HEX.accent1 : OFF, width: 2.5, beginArrowType: "triangle", endArrowType: "triangle" }, objectName: "Conexión " + l.label });
      txt(s, l.label, { x: l.lx, y: l.ly, w: l.lw || 0.85, h: 0.3, fontSize: 10, bold: true, color: a ? C.accent3 : C.accent6, align: "center" });
    });
    // QR: del portal a la cámara del teléfono
    const qa = on("qr");
    const qc = qa ? HEX.accent2 : OFF;
    s.addShape(pres.shapes.LINE, { x: 1.75, y: 1.85, w: 5.15, h: 0, line: { color: qc, width: 2.5, dashType: "dash" }, objectName: "QR horizontal" });
    s.addShape(pres.shapes.LINE, { x: 1.75, y: 1.85, w: 0, h: 0.55, line: { color: qc, width: 2.5, dashType: "dash", endArrowType: "triangle" }, objectName: "QR vertical" });
    txt(s, "QR en pantalla → cámara del teléfono", { x: 2.0, y: 1.5, w: 4.5, h: 0.3, fontSize: 10, bold: true, color: qa ? C.accent2 : C.accent6, align: "center" });
    (cfg.badges || []).forEach(([n, x, y]) => {
      s.addShape(pres.shapes.OVAL, { x, y, w: 0.42, h: 0.42, fill: { color: C.accent2 }, line: { color: HEX.lt1, width: 1.5 }, objectName: `Paso ${n}` });
      txt(s, String(n), { x, y, w: 0.42, h: 0.42, fontSize: 13, bold: true, color: C.text2, align: "center", valign: "middle" });
    });
  };
  const stepsPanel = (s, status, steps) => {
    card(s, 9.2, 1.5, 3.5, 5.1, "Pasos");
    chip(s, status[0], 9.45, 1.7, 3.0, status[1], C.text2, "Estado");
    steps.forEach((t, i) => {
      const y = 2.3 + i * 0.84;
      s.addShape(pres.shapes.OVAL, { x: 9.45, y: y + 0.02, w: 0.36, h: 0.36, fill: { color: C.accent2 }, line: { type: "none" }, objectName: `Número ${i + 1}` });
      txt(s, String(i + 1), { x: 9.45, y: y + 0.02, w: 0.36, h: 0.36, fontSize: 12, bold: true, color: C.text2, align: "center", valign: "middle" });
      txt(s, t, { x: 9.95, y, w: 2.6, h: 0.8, fontSize: 12.5 });
    });
  };

  pres.addSection({ title: "Arquitectura" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Arquitectura" });
  s.addText("Arquitectura: tres piezas propias y un servicio de apoyo", { placeholder: "title" });
  arch(s, {});
  card(s, 9.2, 1.5, 3.5, 5.1, "Claves");
  txt(s, "Lo importante", { x: 9.45, y: 1.7, w: 3.0, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
  txt(s, [
    { text: "La llave privada nunca sale del teléfono.", options: { bullet: true, breakLine: true } },
    { text: "El servidor solo guarda llaves públicas: robarlas no sirve para entrar.", options: { bullet: true, breakLine: true } },
    { text: "El portal web no maneja contraseñas: lo autoriza el teléfono.", options: { bullet: true, breakLine: true } },
    { text: "La app y el dominio están verificados ante Android e iOS, así que la passkey solo funciona con IQsec.", options: { bullet: true } },
  ], { x: 9.45, y: 2.2, w: 3.05, h: 4.2, fontSize: 13, paraSpaceAfter: 10 });
  s.addNotes("Son tres piezas propias: la app móvil, que actúa como autenticador y guarda la llave privada; el servidor de autenticación, que valida las firmas con el estándar FIDO2; y el portal web. Como apoyo, el WS de Fielnet envía los códigos OTP. La línea punteada es el QR: el portal lo muestra y el teléfono lo lee con la cámara. En las siguientes diapositivas vemos los cuatro flujos sobre este mismo diagrama.");

  const flows = [
    {
      title: "Alta: crear la cuenta y la llave", status: STATUS.hoy, active: ["app", "srv", "otp", "api"],
      badges: [[1, 0.35, 2.15], [2, 7.6, 4.0], [3, 3.1, 3.95], [4, 3.55, 2.15], [5, 0.35, 4.85]],
      steps: ["El usuario captura sus datos en la app", "El servidor envía un código a su correo vía Fielnet", "El usuario confirma el código", "El teléfono crea la passkey y manda solo la llave pública", "Prueba de vida: confirma que es una persona real"],
      notes: "En el alta el usuario da sus datos, el servidor le manda un código al correo por Fielnet y el usuario lo confirma. Después el teléfono crea la passkey: la llave privada se queda en el teléfono y solo la pública viaja al servidor. Al final se hace la prueba de vida con el antispoofing de IQsec. Este flujo ya funciona.",
    },
    {
      title: "Entrar en la app: la huella firma un desafío", status: STATUS.hoy, active: ["app", "srv", "api"],
      badges: [[1, 0.35, 2.15], [2, 3.55, 2.15], [3, 0.35, 4.85], [4, 3.55, 4.85]],
      steps: ["El usuario indica su correo y la app pide un desafío", "El servidor genera un desafío de un solo uso", "El teléfono pide la biometría y firma con la llave privada", "El servidor valida la firma con la llave pública y abre la sesión"],
      notes: "Para entrar, el servidor genera un desafío único. El teléfono pide la huella, el rostro o el PIN y firma el desafío con la llave privada. El servidor verifica la firma con la llave pública guardada en el alta y emite la sesión. Ninguna contraseña viaja por la red. Este flujo ya funciona.",
    },
    {
      title: "Entrar en la web: el teléfono autoriza con un QR", status: STATUS.dis, active: ["app", "srv", "web", "api", "web", "qr"],
      badges: [[1, 6.65, 1.25], [2, 4.2, 1.64], [3, 0.35, 2.15], [4, 0.35, 4.85], [5, 5.8, 2.95]],
      steps: ["El portal pide una sesión y abre un canal en tiempo real", "Muestra un QR que vence en 3 minutos", "La app lo escanea y muestra desde dónde se pide el acceso", "El usuario autoriza con biometría y la app firma", "El servidor valida y avisa al portal: sesión abierta"],
      notes: "Para la web, el portal pide una sesión al servidor y muestra un QR de corta vida. El teléfono, que ya tiene la passkey, lo escanea con la cámara y le muestra al usuario desde qué navegador y lugar se pide el acceso. El usuario autoriza con su biometría y la app firma. El servidor valida y avisa al portal en tiempo real. Este flujo está diseñado y es lo siguiente por construir.",
    },
    {
      title: "Recuperar: un código y una llave nueva", status: ["Diseñado · servidor listo", C.accent2], active: ["app", "srv", "otp", "api"],
      badges: [[1, 0.35, 2.15], [2, 7.6, 4.0], [3, 3.1, 3.95], [4, 0.35, 4.85]],
      steps: ["El usuario indica el correo de su cuenta", "El servidor envía un código de un solo uso vía Fielnet", "El usuario captura el código", "El teléfono crea una passkey nueva y la registra"],
      notes: "Si el usuario cambia o pierde el teléfono, indica su correo, recibe un código de un solo uso por Fielnet y, al validarlo, el teléfono crea una passkey nueva. Los servicios del servidor ya existen; faltan las pantallas en la app.",
    },
  ];
  flows.forEach(f => {
    s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Arquitectura" });
    s.addText(f.title, { placeholder: "title" });
    arch(s, { active: f.active, badges: f.badges });
    stepsPanel(s, f.status, f.steps);
    s.addNotes(f.notes);
  });

  // ---------- Llaves FIDO físicas ----------
  Object.assign(I, {
    usbW: await icon("FaUsb", HEX.lt1), check: await icon("FaCheckCircle", HEX.accent1),
    pend: await icon("FaExclamationCircle", HEX.accent2), lifeT: await icon("FaLifeRing", HEX.accent1),
    adminT: await icon("FaUserShield", HEX.accent1), noPhoneT: await icon("FaBan", HEX.accent1),
  });
  pres.addSection({ title: "Llaves físicas" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Llaves físicas" });
  s.addText("Llaves FIDO físicas: el mismo estándar, otro autenticador", { placeholder: "title" });
  // Qué es
  card(s, 0.6, 1.5, 3.6, 5.1, "Qué es", C.text2);
  circleIcon(s, I.usbW, 0.9, 1.8, 1.0, C.accent3, "Llave USB");
  txt(s, "Qué es", { x: 0.9, y: 3.0, w: 3.0, h: 0.45, fontSize: 20, bold: true, color: C.accent1 });
  txt(s, [
    { text: "Una llave USB o NFC (tipo YubiKey) que hace lo mismo que el teléfono: guarda la llave privada y firma.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "La llave privada vive en un chip seguro, no se puede copiar y se desbloquea con un PIN o huella en la propia llave." },
  ], { x: 0.9, y: 3.5, w: 3.05, h: 3.0, fontSize: 14, color: C.background1 });
  // Para qué
  txt(s, "Para qué serviría en Nok Nok", { x: 4.5, y: 1.5, w: 4.2, h: 0.45, fontSize: 18, bold: true, color: C.text2 });
  const usos = [
    [I.lifeT, "Respaldo del teléfono", "Si el usuario pierde el teléfono, entra con su llave en lugar de depender solo del OTP."],
    [I.adminT, "Usuarios de alto riesgo", "Administradores y operadores críticos: un factor físico que no se puede clonar."],
    [I.noPhoneT, "Donde no hay teléfono", "Áreas donde no se permite el celular o usuarios sin smartphone."],
  ];
  usos.forEach(([ic, t, d], i) => {
    const y = 2.05 + i * 1.5;
    card(s, 4.5, y, 4.2, 1.35, t);
    circleIcon(s, ic, 4.7, y + 0.25, 0.8, C.background1, t);
    txt(s, t, { x: 5.7, y: y + 0.15, w: 2.85, h: 0.4, fontSize: 15, bold: true, color: C.text2 });
    txt(s, d, { x: 5.7, y: y + 0.52, w: 2.85, h: 0.8, fontSize: 12 });
  });
  // Qué tiene hoy
  card(s, 9.0, 1.5, 3.7, 5.1, "Estado en el prototipo");
  txt(s, "En el prototipo hoy", { x: 9.25, y: 1.7, w: 3.2, h: 0.45, fontSize: 18, bold: true, color: C.text2 });
  const est = [
    [I.check, "El servidor usa el estándar FIDO2 y no restringe el tipo de autenticador."],
    [I.check, "Guarda el AAGUID: sabe qué modelo de llave se registró."],
    [I.pend, "La app móvil usa siempre el teléfono; la llave entraría por el portal web."],
    [I.pend, "Falta validar con llaves reales y limitar a modelos aprobados (FIDO MDS)."],
  ];
  est.forEach(([ic, t], i) => {
    const y = 2.3 + i * 1.0;
    s.addImage({ data: ic, x: 9.25, y: y + 0.05, w: 0.35, h: 0.35, objectName: `Estado ${i + 1} ícono`, altText: i < 2 ? "Listo" : "Pendiente" });
    txt(s, t, { x: 9.75, y, w: 2.75, h: 0.9, fontSize: 12.5 });
  });
  txt(s, "Requisito: llaves FIDO2 con PIN (no solo U2F).", { x: 9.25, y: 6.15, w: 3.3, h: 0.35, fontSize: 11, italic: true, color: C.accent3 });
  s.addNotes("Las llaves FIDO físicas usan el mismo estándar que las passkeys del teléfono; solo cambia dónde vive la llave privada. Para Nok Nok tendrían sentido como respaldo si se pierde el teléfono, para usuarios de alto riesgo y donde no se permite el celular. En el prototipo el servidor ya habla FIDO2 sin restringir el tipo de autenticador y guarda el AAGUID, que identifica el modelo de llave. La app móvil fuerza el autenticador del teléfono, así que la llave física entraría por el portal web. No está probado con llaves reales: falta esa validación y, si se quiere limitar a modelos aprobados, verificar la atestación contra el servicio de metadatos de la FIDO Alliance. Las llaves deben ser FIDO2 con PIN, porque el servidor exige clave residente y verificación del usuario.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch(e => { console.error(e); process.exit(1); });
