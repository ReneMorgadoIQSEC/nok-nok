const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("/Users/albertomarin/.claude/skills/synced/75d33283-447d-49dc-bf1b-aa91d9d728b8_830d8a9f-cec4-4dbb-af68-21d473980520/pptx/scripts/apply_theme.js");

const OUT = process.argv[2] || "NokNok_Direccion.pptx";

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
  pres.title = "Nok Nok — Presentación a Dirección";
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

  // ---------- 1. Portada ----------
  pres.addSection({ title: "Inicio" });
  let s = pres.addSlide({ masterName: "PORTADA", sectionTitle: "Inicio" });
  s.addText("Nok Nok", { placeholder: "title" });
  s.addText("Acceso sin contraseñas con passkeys y la biometría del móvil", { placeholder: "body" });
  txt(s, "Presentación a Dirección · Noviembre 2026 · Prototipo en desarrollo", { x: 0.8, y: 6.4, w: 8, h: 0.4, fontSize: 14, color: C.accent6 });
  circleIcon(s, I.fpW, 9.9, 2.0, 2.6, C.accent3, "Huella");
  s.addShape(pres.shapes.OVAL, { x: 9.55, y: 1.65, w: 3.3, h: 3.3, fill: { type: "none" }, line: { color: HEX.accent1, width: 2 }, objectName: "Anillo" });
  s.addNotes("Nok Nok es un prototipo de IQsec que demuestra cómo funciona la autenticación sin contraseñas con FIDO, siguiendo el modelo de Nok Nok. Hoy mostramos qué resuelve, sus cuatro funcionalidades, la tecnología que usa y cuánto llevamos. No está terminado: separamos lo listo de lo diseñado y lo pendiente.");

  // ---------- 2. Problema ----------
  pres.addSection({ title: "Por qué" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Por qué" });
  s.addText("Las contraseñas son el punto más débil del acceso digital", { placeholder: "title" });
  const probs = [
    [I.lockOpen, "Se roban y se reutilizan", "Una contraseña filtrada en un sitio abre la puerta a otros servicios del mismo usuario."],
    [I.mask, "Caen en phishing", "Un sitio falso convence al usuario de escribirla; el atacante entra como si fuera él."],
    [I.sms, "El OTP por SMS no basta", "El código se puede interceptar o reenviar con ingeniería social o duplicado de SIM."],
  ];
  probs.forEach(([ic, t, d], i) => {
    const y = 1.55 + i * 1.6;
    circleIcon(s, ic, 0.6, y, 1.0, "FBE3DC", t);
    txt(s, t, { x: 1.9, y: y + 0.02, w: 5.2, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
    txt(s, d, { x: 1.9, y: y + 0.5, w: 5.2, h: 0.8, fontSize: 15 });
  });
  card(s, 7.7, 1.55, 5.0, 4.7, "Respuesta Nok Nok", C.text2);
  circleIcon(s, I.keyW, 8.1, 1.95, 1.0, C.accent3, "Llave");
  txt(s, "La respuesta de Nok Nok", { x: 8.1, y: 3.15, w: 4.2, h: 0.5, fontSize: 20, bold: true, color: C.accent1 });
  txt(s, "Cambia la contraseña por una llave criptográfica (passkey) que vive en el teléfono del usuario y solo se desbloquea con su huella, rostro o PIN.\n\nNo hay nada que robar en el servidor ni nada que escribir en un sitio falso.",
    { x: 8.1, y: 3.7, w: 4.2, h: 2.4, fontSize: 15, color: C.background1 });
  s.addNotes("El problema no es nuevo: las contraseñas se filtran, se reutilizan y se entregan en sitios falsos. Los códigos por SMS ayudan, pero se interceptan. Nok Nok usa el estándar FIDO de passkeys: la llave privada nunca sale del teléfono y está ligada al dominio real, así que un sitio de phishing no la puede usar.");

  // ---------- 3. Qué es ----------
  pres.addSection({ title: "Prototipo" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Prototipo" });
  s.addText("Nok Nok es un prototipo que demuestra el acceso FIDO de punta a punta", { placeholder: "title" });
  const comps = [
    [I.mobile, "App móvil", "Android e iOS con un solo código (Kotlin Multiplatform). Crea la passkey, pide la biometría y escanea el QR.", "Hace las veces del autenticador"],
    [I.server, "Servidor de autenticación", ".NET 8 con el estándar FIDO2 / WebAuthn. Registra identidades y passkeys, valida firmas y emite la sesión.", "Contenedor Docker propio"],
    [I.globe, "Portal web", "Angular. El usuario entra desde la computadora autorizando con su teléfono, sin escribir contraseña.", "Login por QR firmado desde el móvil"],
  ];
  comps.forEach(([ic, t, d, f], i) => {
    const x = 0.6 + i * 4.15;
    card(s, x, 1.55, 3.8, 4.1, t);
    circleIcon(s, ic, x + 0.35, 1.9, 0.95, C.accent3, t);
    txt(s, t, { x: x + 0.35, y: 3.05, w: 3.1, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
    txt(s, d, { x: x + 0.35, y: 3.6, w: 3.1, h: 1.4, fontSize: 14 });
    txt(s, f, { x: x + 0.35, y: 5.05, w: 3.1, h: 0.45, fontSize: 12, italic: true, color: C.accent3 });
  });
  txt(s, "Alcance actual: un prototipo funcional para entender y demostrar el flujo FIDO completo. Por ahora no se planea empaquetarlo como SDK.",
    { x: 0.6, y: 6.0, w: 12.1, h: 0.5, fontSize: 15, color: C.text2 });
  s.addNotes("Tres piezas que juntas muestran el flujo completo: la app móvil actúa como autenticador, el servidor valida y el portal demuestra el login web autorizado desde el teléfono. Es un prototipo para entender y demostrar la tecnología; por ahora no se planea convertirlo en SDK.");

  // ---------- 4. Las 4 funcionalidades ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Prototipo" });
  s.addText("Cuatro funcionalidades cubren todo el ciclo de vida de la cuenta", { placeholder: "title" });
  const hus = [
    [I.userW, "Crear cuenta", "HU-001 / HU-002", "Registro web y móvil con verificación por código y creación de la passkey.", "Implementada en móvil", C.accent1, C.text2],
    [I.fpW, "Iniciar sesión con FIDO", "HU-003", "Entrar con la passkey y la biometría del teléfono, sin contraseña.", "Implementada en móvil", C.accent1, C.text2],
    [I.qrW, "Autorizar la web con QR", "HU-004", "La computadora muestra un QR; el teléfono lo escanea y autoriza con biometría.", "Diseñada, por construir", C.accent2, C.text2],
    [I.redoW, "Recuperar cuenta por OTP", "HU-005", "Si el usuario pierde el acceso, lo recupera con un código enviado a su correo.", "Servidor listo, pantallas pendientes", C.accent2, C.text2],
  ];
  hus.forEach(([ic, t, id, d, st, chipFill, chipText], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * 6.15, y = 1.5 + row * 2.6;
    card(s, x, y, 5.95, 2.35, t);
    circleIcon(s, ic, x + 0.3, y + 0.35, 1.0, C.text2, t);
    txt(s, id, { x: x + 1.6, y: y + 0.3, w: 2.2, h: 0.3, fontSize: 12, bold: true, color: C.accent3 });
    txt(s, t, { x: x + 1.6, y: y + 0.6, w: 4.1, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
    txt(s, d, { x: x + 1.6, y: y + 1.08, w: 4.1, h: 0.75, fontSize: 14 });
    chip(s, st, x + 1.6, y + 1.85, 3.3, chipFill, chipText, `Estado ${t}`);
  });
  s.addNotes("La épica define cuatro funcionalidades. Crear cuenta e iniciar sesión ya funcionan en la app móvil. El login web por QR está diseñado a detalle en diagramas de secuencia y es lo siguiente por construir. La recuperación por OTP tiene los servicios listos en el servidor; faltan sus pantallas.");

  // ---------- 5. HU crear cuenta ----------
  pres.addSection({ title: "Funcionalidades" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Funcionalidades" });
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
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Funcionalidades" });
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
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Funcionalidades" });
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
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Funcionalidades" });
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

  // ---------- 9. Tecnología ----------
  pres.addSection({ title: "Tecnología" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tecnología" });
  s.addText("Tecnología: estándares abiertos y un solo código para Android e iOS", { placeholder: "title" });
  const stack = [
    [I.mobile, "App móvil", ["Kotlin Multiplatform + Compose", "Credential Manager (Android)", "AuthenticationServices (iOS)", "Ktor · CameraX + ML Kit (QR)", "SDK de prueba de vida IQsec"]],
    [I.server, "Servidor", [".NET 8 · librería Fido2", "WebAuthn / FIDO2", "JWT para sesiones", "Dapper + base de datos SQL", "Docker"]],
    [I.globe, "Portal web", ["Angular", "WebAuthn del navegador", "WebSocket para el login por QR", "Dominio verificado para passkeys"]],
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
  txt(s, "WS Fielnet para OTP por SMS y correo · Notificaciones push FCM (Android) y APNs (iOS) · Verificación de app y dominio (assetlinks.json y apple-app-site-association)",
    { x: 1.95, y: 6.0, w: 10.5, h: 0.5, fontSize: 13 });
  s.addNotes("Elegimos estándares abiertos: FIDO2 y WebAuthn son los mismos que usan Apple, Google y Microsoft para passkeys, así que no dependemos de un proveedor. Kotlin Multiplatform nos permite un solo código para Android e iOS y reutiliza la arquitectura del SDK PAN. El servidor es .NET 8 con la librería Fido2 y corre en Docker.");

  // ---------- 10. Seguridad ----------
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Tecnología" });
  s.addText("Seguridad por diseño, no agregada al final", { placeholder: "title" });
  const sec = [
    [I.key, "La llave no sale del teléfono", "El servidor solo guarda la llave pública; una filtración de la base no expone credenciales."],
    [I.fp, "Biometría local", "La huella o el rostro se validan en el dispositivo; Nok Nok nunca los recibe."],
    [I.shield, "Resistente a phishing", "La passkey está ligada al dominio real; un sitio falso no la puede usar."],
    [I.clock, "Desafíos de un solo uso", "Cada QR y cada firma vencen pronto y no se pueden repetir."],
    [I.link, "App y dominio verificados", "Android e iOS confirman que la app y el sitio son de IQsec antes de usar la passkey."],
    [I.face, "Persona real en el alta", "La prueba de vida evita cuentas creadas con fotos o videos."],
  ];
  sec.forEach(([ic, t, d], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * 6.15, y = 1.5 + row * 1.75;
    circleIcon(s, ic, x, y, 0.95, C.background2, t);
    txt(s, t, { x: x + 1.2, y: y + 0.02, w: 4.7, h: 0.42, fontSize: 18, bold: true, color: C.text2 });
    txt(s, d, { x: x + 1.2, y: y + 0.45, w: 4.7, h: 0.9, fontSize: 14 });
  });
  s.addNotes("Estos controles vienen del estándar FIDO y de decisiones de diseño. El punto clave para Dirección: aunque alguien robara la base de datos del servidor, no obtendría nada que le sirva para entrar, porque solo hay llaves públicas.");

  // ---------- 11. Avance ----------
  pres.addSection({ title: "Avance" });
  s = pres.addSlide({ masterName: "CONTENIDO", sectionTitle: "Avance" });
  s.addText("Avance: la base funciona; el login por QR es lo siguiente", { placeholder: "title" });
  const cols = [
    ["Listo", C.accent1, C.text2, [
      "Servidor: registro, passkeys, login web y móvil",
      "Servidor: OTP por SMS y correo",
      "App: crear cuenta con passkey y prueba de vida",
      "App: inicio de sesión y Home",
      "Dominios verificados para passkeys"]],
    ["Diseñado, por construir", C.accent2, C.text2, [
      "Login web por QR (HU-003 / HU-004)",
      "Enlace de dispositivo por QR",
      "Pantallas de recuperación por OTP (HU-005)"]],
    ["Pendiente", C.background2, C.text2, [
      "Notificación push",
      "Usar la ubicación en el servidor",
      "Contratos de respuesta del API",
      "Documentar el prototipo"]],
  ];
  cols.forEach(([t, fill, tc, items], i) => {
    const x = 0.6 + i * 4.15;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.5, w: 3.8, h: 0.65, rectRadius: 0.12, fill: { color: fill }, line: { type: "none" }, objectName: t });
    txt(s, t, { x: x + 0.25, y: 1.5, w: 3.3, h: 0.65, fontSize: 18, bold: true, color: tc, valign: "middle" });
    card(s, x, 2.3, 3.8, 4.25, t + " lista");
    txt(s, items.map((it, j) => ({ text: it, options: { bullet: true, breakLine: j < items.length - 1 } })),
      { x: x + 0.3, y: 2.55, w: 3.3, h: 3.8, fontSize: 15, paraSpaceAfter: 10 });
  });
  s.addNotes("Separamos con honestidad lo que está funcionando de lo que está diseñado y lo pendiente. Lo listo ya permite demostrar el alta con prueba de vida y el login con passkey en el móvil. El login web por QR tiene el diseño cerrado y es lo que convierte esto en una demo completa para clientes.");

  // ---------- 12. Próximos pasos ----------
  s = pres.addSlide({ masterName: "CIERRE", sectionTitle: "Avance" });
  s.addText("Próximos pasos", { placeholder: "title" });
  s.addText("Lo que falta para tener la demo completa y decidir el rumbo", { placeholder: "body" });
  const next = [
    ["1", "Construir el login web por QR", "Cierra las cuatro funcionalidades y da la demo completa."],
    ["2", "Demo de punta a punta", "Alta con prueba de vida, login en el móvil y login web por QR."],
    ["3", "Decidir el rumbo", "Mantenerlo como prototipo de referencia o llevarlo a un caso real."],
    ["4", "Nombre, si sale del laboratorio", "\"Nok Nok\" es marca registrada de terceros (hoy parte de OneSpan)."],
  ];
  next.forEach(([n, t, d], i) => {
    const y = 2.7 + Math.floor(i / 2) * 2.0, x = 0.8 + (i % 2) * 6.1;
    card(s, x - 0.2, y - 0.25, 5.85, 1.65, `Paso ${n}`, "1F2E52");
    txt(s, n, { x: x + 0.1, y, w: 0.6, h: 0.9, fontSize: 40, bold: true, color: C.accent1 });
    txt(s, t, { x: x + 0.85, y: y + 0.05, w: 4.6, h: 0.4, fontSize: 18, bold: true, color: C.background1 });
    txt(s, d, { x: x + 0.85, y: y + 0.5, w: 4.6, h: 0.7, fontSize: 14, color: C.accent4 });
  });
  s.addNotes("Primero terminamos el login web por QR para tener las cuatro funcionalidades y una demo de punta a punta. Con eso, Dirección decide si el prototipo se queda como referencia interna o se lleva a un caso real. Si sale del laboratorio, hay que cambiar el nombre: Nok Nok es marca registrada de Nok Nok Labs, que ahora pertenece a OneSpan.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch(e => { console.error(e); process.exit(1); });
