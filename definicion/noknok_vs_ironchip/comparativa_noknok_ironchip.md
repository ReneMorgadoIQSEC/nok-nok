# Nok Nok (IQsec) vs Ironchip

Actualizado: 24 nov 2026. Fuentes:
- Sesión del 23 nov (`sesion_ironchip_2026-11-23.md`).
- Sitio y documentación de Ironchip: [ironchip.com](https://www.ironchip.com), [ironchip.com/identidad](https://www.ironchip.com/identidad) y [docs.ironchip.com](https://docs.ironchip.com).
- Repos y requerimientos de Nok Nok.

**Conclusión:** Nok Nok es el producto propio de IQsec, inspirado en Nok Nok Labs; Ironchip no compite en el mismo terreno.

- **Nok Nok** es un **prototipo** de IQsec que demuestra cómo funciona la autenticación con passkeys/FIDO, siguiendo el modelo de Nok Nok Labs. Incluye login web por QR firmado desde el móvil. Por ahora no se planea convertirlo en SDK.
- **Ironchip** es una **plataforma de acceso para empleados**: SSO, Windows y macOS, VPN, PAM e ITDR. Los usuarios se autentican con **la app oficial de Ironchip**.
- **Ironchip no ofrece un SDK** para meter su autenticación en una app propia. Su SDK móvil es del producto de detección de fraude y solo devuelve un nivel de riesgo.

Por eso Ironchip no puede reemplazar a Nok Nok. Donde sí puede servir es como fuente de señales de riesgo y ubicación.

## 1. Lo dicho en la sesión vs lo publicado por Ironchip

| Tema | Dicho en la sesión | Sitio y documentación | Estado |
|---|---|---|---|
| Protocolos | SAML, OIDC, RADIUS | Además: TACACS+, proxy LDAP, API HTTP, SCIM, ADFS | Confirmado (más amplio) |
| Agente de AD on-prem | "D-Connect" | Se llama **AD Connect**. Entra ID se sincroniza por SCIM y también hay Google Cloud Identity | Corregir el nombre |
| Niveles de Safe Zone | Strict = radio + GPS + IP · Standard = GPS + IP · Lite = IP | Strict = localización precisa (por defecto) · **Standard = solo señales electromagnéticas** · **Lenient** = IP | **Contradice** en Standard; el nivel se llama Lenient, no Lite |
| Ubicación | Por ondas de radio | Firma anónima del entorno (wifi, GSM/LTE, Bluetooth, IP, SIM) ligada a la llave del dispositivo; **no guarda coordenadas** | Confirmado |
| Zona personal de unos 30 m | Sí | No encontrado | Sin confirmar |
| OTP dentro de la app | Bóveda de OTP | TOTP (RFC 6238) por QR o URL | Confirmado |
| MagicLink | Sí | Sí, junto con SMS y correo | Confirmado |
| PAM | Licencia aparte | Incluido en el plan **Premium** | **Matiz**: es "aparte" solo si se compra Basic o Enterprise |
| Phishing Shield | Licencia aparte | Incluido en **Premium**, con consola de licencias propia. **Solo navegadores Chromium** | **Matiz**, y una limitación nueva |
| ITDR | Apagado en el tenant nuevo | Solo en **Premium**. Con Basic la consola dice "Your license doesn't provide ITDR" | Explica por qué venía apagado |
| Señales del ITDR | Root, emulación, clonación, malware, VPN, proxy, Tor, tethering, llamada en curso | Root/jailbreak, emulador, depurador, malware, VPN, Tor, proxy, hosting, llamada en curso, **GPS falsificado, distancia entre navegador y teléfono**, dispositivo o ubicación nuevos | Confirmado, salvo **clonación** y **tethering**, que no aparecen |
| Reglas por defecto | Editables | Tor = 100 Deny · VPN/proxy = 10 Deny · llamada = 50 · root = 100 · GPS falso = Deny. Gana el riesgo más alto, no la suma. Recomiendan 2 semanas en modo "solo alerta" | Confirmado; sirve para los casos de prueba |
| Logs al SIEM | Sí | HTTPS/JSON → rsyslog → QRadar, Splunk o Sentinel. Solo planes Enterprise y Premium | Confirmado |
| API keys | No se pueden recuperar | "No se vuelve a mostrar" | Confirmado |
| Office 365 | Pide Entra ID P1 | P1/P2 para la sincronización SCIM y para Entra como MFA externo. La vía por ADFS no lo pide | Confirmado con matiz |
| macOS | Problemas de firma de Apple en Tahoe | Hay logon de macOS con módulo PAM (v1.0.0, mayo 2025) para login, sudo y SSH. Advierten que **mal configurado puede bloquear el equipo**. App de escritorio v1.1.0 | Existe, pero es reciente y delicado |
| Phishing Shield: log cuando el usuario ignora el aviso | "Diría que sí" | No encontrado | **Pendiente** |

**Planes de Ironchip** (licencia por usuario nombrado, sin precios públicos). Cada plan incluye al anterior:

- **Basic:** app con ubicación, SMS, correo, MagicLink, OTP, FIDO2/passkeys, SSO por OIDC/SAML, logon de Windows, macOS y Linux, lista de IP permitidas y marca blanca.
- **Enterprise:** añade reconocimiento facial, USB, RFID, Safe Zones, app de escritorio, RADIUS/LDAP/ADFS, API HTTP, SCIM/AD Connect y envío al SIEM.
- **Premium:** añade ITDR, editor de reglas, Phishing Shield, PAM y soporte 24/7.

Lo que se vio en el tenant (Safe Zones, ITDR) corresponde a Premium. Hay que preguntar qué plan cotizan.

**Certificaciones de Ironchip:** CPSTIC del CCN nivel Alto, ENS Alta, ISO 27001 e ISO 27701. Dicen alinearse con PSD2, DORA y NIS2. **No encontré certificación de la FIDO Alliance.**

**Clientes publicados:** Santander, Ibercaja, Abanca, Gobierno Vasco, entre otros. Ninguno en México o LATAM.

## 2. Nok Nok (IQsec) frente a Ironchip

Estado de Nok Nok según el plan de trabajo (29 oct), la épica EP-001 y el servidor `Web/nok-nok`.

| Capacidad | Nok Nok: hoy | Nok Nok: planeado | Ironchip |
|---|---|---|---|
| Para quién es | Clientes de una app (CIAM) | Prototipo de demostración; no se planea SDK por ahora | Empleados (workforce) |
| Passkeys / FIDO2 | Sí (librería Fido2 de .NET, Credential Manager y AuthenticationServices) | — | Sí (passkeys y llaves FIDO2), sin certificación FIDO publicada |
| Login web desde el móvil | Login con correo y luego passkey o contraseña | **QR dinámico firmado con la passkey** y aviso por WebSocket (diagramas 01 y 02) | Push a la app de Ironchip con aprobación y ubicación |
| Enlace de dispositivo | — | QR firmado por el servidor y challenge cifrado (diagrama 03) | Invitación por correo, QR y la app |
| Insertarlo en la app propia | Es una app propia (prototipo) | No planeado por ahora | **No**: hay que usar la app de Ironchip (o una versión con tu marca, pedida a soporte) |
| Verificar identidad al dar de alta | **Prueba de vida** (antispoofing Fielnet) y OTP por SMS o correo | Recuperación de cuenta por OTP | Reconocimiento facial (Enterprise), sin prueba de vida documentada |
| Ubicación como control | La app la captura, pero **ningún WS la recibe** | No definido | Safe Zones por firma radioeléctrica, el diferenciador principal |
| Riesgo del dispositivo | No | No definido | ITDR: root, emulador, malware, VPN, Tor, llamada en curso, GPS falso |
| Políticas y reglas | No | No | Por dispositivo, zona, contraseña, aprobación y reglas de riesgo |
| Consola de administración | No | No | Sí, con permisos por rol y lista de IP permitidas |
| Directorio | Base de datos propia | — | AD Connect, SCIM (Entra), Google, CSV |
| SSO y protocolos | JWT propio | — | OIDC, SAML, RADIUS, TACACS+, LDAP, API HTTP |
| Logon de Windows, macOS o Linux | No | No | Sí |
| Logs y SIEM | Logs de credenciales en la app | — | Logs, métricas y envío al SIEM |
| Despliegue | Servidor propio (.NET 8 en Docker) | — | Nube, on-prem o híbrido |

## 3. Nok Nok Labs (referencia) vs Nok Nok IQsec vs Ironchip

IQsec está construyendo un producto propio inspirado en Nok Nok Labs. Esta tabla mide qué tan cerca está de esa referencia y qué agrega Ironchip.

Fuentes de Nok Nok Labs:
- Ficha en la FIDO Alliance: [fidoalliance.org/company/noknok](https://fidoalliance.org/company/noknok).
- Página del sucesor en OneSpan: [DigipassONE Authenticate](https://www.onespan.com/cybersecurity/products/digipassone-authenticate).
- Notas de prensa en biometricupdate.com (2019 y 2022).
- noknok.com ya redirige a OneSpan.

| Capacidad | Nok Nok Labs (S3 Suite / DigipassONE) | Nok Nok IQsec | Ironchip |
|---|---|---|---|
| Servidor FIDO | Certificado en UAF, U2F y FIDO2 | FIDO2 con la librería Fido2 de .NET, **sin certificar** | FIDO2/passkeys, sin certificación publicada |
| SDK para apps propias | iOS, Android, web, wearables e IoT | No planeado: prototipo con app propia en KMP | No; solo SDK de señales de fraude |
| Passkeys sincronizadas y ligadas al dispositivo | Ambas | Passkey de la plataforma (Credential Manager y AuthenticationServices) | Sí |
| Login cross-device por QR | Sí (en OneSpan) | Planeado (diagramas 01 y 02) | Push a su app |
| Confirmar o firmar transacciones (PSD2-SCA) | **Sí** | No | No documentado |
| Motor de reglas adaptativo | Sí: ubicación, salud del dispositivo y red | No | Sí (ITDR, en Premium) |
| Detección de anomalías con ML | Smart Sense | No | Rango de riesgo por reglas |
| Root/jailbreak y app shielding | Con OneSpan (RASP) | No | Root, emulador, depurador, malware |
| Analítica y KPIs | Smart Analytics | No | Métricas y logs, envío al SIEM |
| Alta con prueba de vida | No documentado | **Sí** (antispoofing Fielnet), un diferenciador | Reconocimiento facial |
| HSM y bóveda de llaves | Sí | Planeado (Key Vault o HSM para la llave del enlace) | No documentado |
| Integración con IdP | OIDC y federación | JWT propio | OIDC, SAML, RADIUS, LDAP |
| Despliegue | Nube, on-prem e híbrido | Docker propio | Nube, on-prem e híbrido |

**Brechas de Nok Nok IQsec frente a la referencia, en orden de impacto:**
1. **Motor de riesgo y políticas.** Hoy la ubicación ni siquiera llega al servidor.
2. **Firma de transacciones** con la passkey, clave para banca y fintech.
3. **Detección de root, jailbreak o emulador** en la app.
4. **Exponer OIDC** para conectarse con los IdP de los clientes.
5. **Consola y analítica:** credenciales por usuario, revocación y métricas.
6. **Certificación FIDO del servidor**, a largo plazo, si se va a vender como producto.

**Ventaja propia:** la prueba de vida y la validación de identidad en el alta (INE, antispoofing). Ni Nok Nok Labs ni Ironchip la documentan, y es el terreno de IQsec.

## 4. Qué pasó con Nok Nok Labs (OneSpan) y qué implica para el proyecto

Las demos de Nok Nok que usábamos de referencia ya no funcionan: **OneSpan compró Nok Nok Labs** y retiró la marca. La tecnología sigue a la venta con el nombre **Digipass S3**. La marca "NOK NOK" sigue registrada en EE.UU. Revisado el 26 nov 2026.

### Adquisición
- **Fechas:** el cierre fue el 4 jun 2025 y el anuncio el 5 jun 2025 ([comunicado](https://www.onespan.com/node/134226)).
- **Precio provisional: US$18.4M**, de los cuales US$13.9M fueron en efectivo y US$2.7M quedaron retenidos 18 meses ([10-Q 3T2025](https://www.sec.gov/Archives/edgar/data/1044777/000104477725000034/ospn-20250930.htm)). Hay otra cifra de US$19.2M que no verifiqué.
- **Lo que dijo OneSpan:** que integrará FIDO a toda su plataforma "into a unified portfolio". Su [10-K 2025](https://www.sec.gov/Archives/edgar/data/1044777/000104477726000008/ospn-20251231.htm) describe al S3 como "a leading FIDO software product" y conserva la línea de patentes de Nok Nok.

### Qué conserva OneSpan de Nok Nok

| Lo que era de Nok Nok | Situación hoy | Fuente |
|---|---|---|
| Nok Nok S3 Authentication Suite | **Se sigue vendiendo** como *Digipass S3 Authentication Software*: v9.3 (jul 2025), v9.4 (ene 2026) y v9.5 (abr 2026). Soporte hasta abr 2029, sin aviso de fin de venta | [Ciclo de vida](https://www.onespan.com/support/security/product-life-cycle) |
| Nok Nok Authentication Cloud | Ahora es *Digipass S3 Cloud* | [Datasheet S3 v9.5](https://www.onespan.com/sites/default/files/2026-06/OneSpan-Datasheet-S3-Authentication-Software-v95.pdf) |
| Marca "Nok Nok" | **Retirada** del uso comercial; solo aparece entre paréntesis en documentos de soporte y financieros. Sus marcas actuales son OneSpan, Digipass y Cronto | Datasheet, 10-K |
| noknok.com y /developers | Redirigen con un 301 a onespan.com/security | Verificado con curl |
| demo.noknok.com y developers.noknok.com | **Ya no responden** | Verificado |
| SDKs y apps de ejemplo | Sin descargas públicas; probablemente solo por el portal de clientes de OneSpan | Inferencia |
| GitHub [noknoklabs](https://github.com/noknoklabs) | 2 repos sin archivar, inactivos desde feb 2024 (un nodo para ForgeRock y un fork) | API de GitHub |
| Nueva plataforma | **DigipassONE** (lanzada el 22 jul 2026) junta OTP, FIDO2, Digipass y Cronto. El nombre S3 no aparece | [SiliconANGLE](https://siliconangle.com/2026/07/22/onespan-debuts-digipassone-platform-modernize-bank-authentication/) |

*Inferencia sin confirmar:* DigipassONE Authenticate usaría el motor de S3. Tiene las mismas funciones, pero ninguna fuente lo dice.

### Qué ofrece hoy Digipass S3 v9.5 (la nueva referencia funcional)
- **Componentes:** S3 Server, Mobile SDK (Android 5+, iOS 14+, Wear y watchOS) y Web SDK con widgets de inicio de sesión, aprobación de transacción, alta y credenciales.
- **Protocolos:** FIDO UAF, U2F y FIDO2/WebAuthn; passkeys sincronizadas y ligadas al dispositivo; Conditional UI; attestation y MDS.
- **Cross-device y pagos:** QR, push y "app-less"; Secure Payment Confirmation y PSD2-SCA; OTP por SMS y correo.
- **Riesgo:** reglas adaptativas con salud del dispositivo, IP, velocidad, Wi-Fi, llamada en curso y fraude amistoso. Se conecta a motores de riesgo y biometría conductual de terceros.
- **Integraciones:** Keycloak, ForgeRock, Azure AD B2C y PingFederate.
- **Despliegue:** Docker/Kubernetes y multi-tenant, en la nube o on-prem. Hay versión FedRAMP High.
- **Prueba:** [try-passkeys](https://www.onespan.com/cybersecurity/try-passkeys) ofrece **60 días de DigipassONE Authenticate** llenando un formulario (no es una demo abierta). Muestra cómo crear una passkey, iniciar sesión y aprobar un pago con QR desde el móvil. Puede sustituir a las demos de Nok Nok que ya no funcionan.
