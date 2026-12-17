# Sesión Ironchip (2a) — 23 nov 2026

Fuente: transcripción de la sesión con Cefiros e Ironchip (75 min, grabada en Fathom).
Contraste con el sitio de Ironchip y con Nok Nok: `comparativa_noknok_ironchip.md`. Correcciones: el agente de AD se llama AD Connect, el nivel Standard usa señales electromagnéticas (no GPS + IP), y PAM y Phishing Shield vienen en el plan Premium.
Objetivo: abrir un tenant de prueba para IQsec y recorrer el panel. La integración de Windows Logon no se hizo porque el equipo usa Mac.

## Participantes

| Lado | Persona | Rol |
|---|---|---|
| IQsec | Sergio Navarro Barrientos | Patrocinador. Cuando terminen las pruebas, retoma la parte de negocio. |
| IQsec | César Sanabria | Consultoría e identidad. Administrador inicial del tenant. |
| IQsec | Noé Espinoza | Cabeza técnica. Evalúa y trata de romper la tecnología. |
| IQsec | Sergio Martínez González | Desarrollo. |
| IQsec | Manuel Moreno | Punto de contacto con Ironchip para la prueba. |
| IQsec | Noemí Gómez | Coordinación. |
| Ironchip | Julen Esteras | Especialista de integración. Dio la demo. |
| Ironchip | Andoni | Dirección de producto (preguntas de negocio). |
| Ironchip | Miguel Martínez | CTO. |
| Cefiros | Daniela Pérez, Víctor Arroyo | Mayorista; Víctor es el director técnico. |

## Tenant de prueba

- 10 licencias. César es el admin y agregó a Manuel Moreno. Si hacen falta más licencias, se piden.
- Enrolamiento: invitación por correo → enlace con QR → se escanea con la app **Ironchip Authenticator** → botón *Sign in* para entrar al panel.
- El ITDR viene **desactivado** en un tenant nuevo; Ironchip tuvo que activarlo durante la sesión.

## Lo que se vio del panel

### Integraciones
- Protocolos: **SAML, OIDC y RADIUS**. RADIUS sirve, por ejemplo, para MFA en un NAC, si el servicio lo soporta.
- Catálogo al crear una app: Windows Logon, RDP, SSH, apps de acceso privilegiado y apps genéricas por OIDC/SAML/RADIUS (Office 365, Google Workspace).
- El nombre de la app es lo que ve el usuario en su dispositivo al autorizar, así que debe ser descriptivo. Se le puede poner logo.
- **El acceso se da a la persona, no a la cuenta.** Una misma persona puede entrar con varias cuentas (admin, nominal o genérica).
- *Configure access* define:
  - **User template:** por defecto el correo; se puede cambiar a usuario de dominio o a una cuenta genérica.
  - **Factores:** por defecto la llave *Ironchip Authenticator* (app móvil o de escritorio). También soporta RFID, USB, llaves FIDO y **MagicLink** (autenticación por correo, pensada para proveedores externos que no aceptan instalar nada).
  - **Safe Zones** como condición adicional. Nunca sustituyen al factor de identidad.
- Office 365 requiere **Entra ID P1** o equivalente.

### Directorio
- **Usuarios:** alta manual, importación por CSV o sincronización con AD.
  - **AD on-prem:** agente **D-Connect**, que se instala en el controlador de dominio o en un servidor unido al dominio. Se eligen las OU a sincronizar.
  - **AD en la nube:** **SCIM**.
- **Grupos:** la opción *auto-invite* invita sola a quien entra al grupo, ya sea del AD o del panel.
- **Dispositivos:** móvil, escritorio, USB y RFID. Se puede dar de baja un dispositivo perdido y reinvitar al usuario.
- **Autenticación delegada:** otra persona autoriza el acceso en nombre del usuario.

### Safe Zones

| Nivel | Señales | Comentario de Ironchip |
|---|---|---|
| Strict (recomendado) | Ondas de radio + GPS + IP | El GPS se falsifica fácil y la IP cambia con una VPN. |
| Standard | GPS + IP | |
| Lite | Solo IP | |

- **Corporativas:** las crea el admin sobre un mapa, con forma de círculo o polígono.
- **Personales:** las crea el usuario desde la app, con un radio de unos 30 m alrededor del dispositivo. Pensadas para teletrabajo (el domicilio) o para limitar servicios críticos, como un servidor de backup, a acceso local.
- La app móvil tiene tres pestañas. La del centro es una **bóveda de códigos OTP** de otros servicios y la tercera sirve para las zonas.

### Políticas
- **Device policies ("llaves"):** las de fábrica son Ironchip Authenticator (móvil y escritorio), solo móvil, solo escritorio, USB y FIDO. Se puede crear una de RFID u otras a la medida, por ejemplo **solo los celulares corporativos**.
- **Políticas de Safe Zones:** cualquier zona, solo personales, solo corporativas o una mezcla a la medida.
- **Password policies:** se puede pedir la contraseña, validada contra AD, como condición extra.
- **Approval policies (PAM):** producto nuevo con **licencia aparte**.

### Seguridad del panel
- **Permisos:** roles por grupo, incluido acceso de solo lectura (por ejemplo, el SOC solo para ver logs). Por defecto se usa el grupo *Ironchip Administrators*.
- **IP Allowed List:** limita a ciertas IP el acceso a la consola de administración.
- **Credenciales (API keys de los agentes):** se tratan como secreto del cliente y **no se pueden recuperar**. Si se pierde una, se genera otra y hay que actualizarla en todos los agentes instalados. Ironchip recomienda guardarla en un gestor de contraseñas.

### Monitoreo
- **Logs:** acciones de admins y usuarios, enrolamientos y accesos. Se pueden reenviar al SIEM.
- **Metrics:** accesos en tiempo real, con servicio, usuario, dispositivo y resultado.

### ITDR
- **Real Time Feed:** un reporte por autenticación con nivel de riesgo, ID de transacción, cuenta, hora y navegador.
- **Señales del dispositivo:** root, emulación, **clonación** y detector de malware.
- **Ubicación:**
  - *Predicted location:* calculada con 3G/4G/5G, Wi-Fi, Bluetooth y antenas cercanas.
  - IP.
  - GPS.

  Ironchip sugirió probar con una app de GPS falso: el GPS cambia, pero la ubicación predicha no debería moverse.
- **Red y contexto:** VPN, Tor, proxy, hosting, tethering y **llamada telefónica en curso**.
- **Rule Set:** reglas por defecto con su nivel de riesgo. Se pueden subir o bajar (por ejemplo, bloquear con VPN), crear reglas propias o pedirle a Ironchip una que no exista.

### Phishing Shield
- Extensión de navegador que se instala por usuario. Avisa del phishing y se puede configurar para bloquear. **Licencia aparte.**
- **Pendiente de confirmar:** Sergio Navarro preguntó si queda registro cuando el usuario ignora la advertencia. Julen respondió que "diría que sí", pero no lo aseguró. El resumen automático lo da por hecho, y la transcripción no lo confirma.

### Plugins y agentes
Hay agente para:
- Windows Logon.
- Apps de escritorio para cada sistema operativo.
- Lectores RFID.
- Proxy LDAP (no se entiende bien en la transcripción).
- NPS de Microsoft para RADIUS.
- Sincronización de directorio (D-Connect).

Ironchip tiene manuales y videos de cada integración.

## Hallazgos para la evaluación

1. **Ubicación incorrecta en el primer reporte.** El ITDR ubicó a César lejos de la oficina. Él entró desde macOS con DuckDuckGo. Andoni explicó que, al entrar desde un navegador, la ubicación sale de lo que da el navegador, casi siempre la IP, y no alcanza la precisión de Strict. Hay que probar si esto cambia con la app de escritorio.
2. **macOS no está listo.** Julen reconoció problemas con las firmas de Apple en las versiones recientes de macOS (Tahoe), que todavía están resolviendo con Apple. Es un riesgo directo porque el equipo de IQsec usa Mac.
3. **Productos con licencia aparte:** PAM y Phishing Shield. No los cubre la licencia base de passwordless.
4. **ITDR apagado por defecto** en un tenant nuevo. Hay que preguntar si se cobra aparte o si solo se activa a petición.
5. **API keys sin recuperación.** Hay que definir dónde se guardan y cómo se rotan si se despliega en un cliente.
6. **Usabilidad:** César dijo que el panel es "súper intuitivo". Además de la funcionalidad, también se va a evaluar la facilidad de administración.

## Qué contrastar con NokNok

| Tema | Ironchip (visto en sesión) | Qué validar del lado NokNok |
|---|---|---|
| Modelo de identidad | Ligada a la persona, que puede usar varias cuentas | Cómo se ligan las passkeys a usuario y cuenta |
| Factores | App móvil o de escritorio, FIDO, USB, RFID y MagicLink | Passkeys FIDO en el móvil (flujos QR de `../diagramas`) y si hay factores sin dispositivo |
| Contexto y ubicación | Safe Zones con radio, GPS e IP | Si hay políticas por ubicación o por red |
| Riesgo | ITDR con root, clonación, malware, VPN, Tor y llamada en curso, más reglas editables | Qué señales de riesgo y reglas trae |
| Directorio | D-Connect (on-prem), SCIM, CSV y auto-invite | Sincronización con AD / Entra |
| Protocolos | SAML, OIDC y RADIUS | Lo mismo, sobre todo RADIUS para VPN y NAC |
| Login de equipos | Agente Windows Logon; macOS con problemas | Soporte de login en Windows y macOS |
| Licenciamiento | Base + PAM + Phishing Shield por separado | Qué incluye la licencia base |
| Operación | RBAC, IP allow list, logs al SIEM | Lo mismo |

## Próximos pasos

- [ ] **César con Noé:** acordar el plan de pruebas y el tiempo que les tomaría, y compartirlo con Julen y Miguel.
- [ ] **IQsec, esta semana:** redactar los casos de prueba iniciales. Noé pidió los scripts de prueba que Ironchip suele usar para complementarlos.
- [ ] **IQsec:** montar un entorno propio con equipos Windows (y quizá Linux) para Windows Logon. Revisar si hay licencia Entra ID P1 para probar Office 365.
- [ ] **Sesión de preparación (semana del 30 nov):** con los requerimientos ya definidos, Ironchip ayuda a instalar y a armar los scripts.
- [ ] **Pruebas autónomas** de IQsec y después un **seguimiento a partir del 10 dic**, cuando Noé tiene disponibilidad.
- [ ] **Al terminar las pruebas:** regresar con Sergio Navarro para la parte de negocio.
- [ ] **Alcance:** el foco es passwordless, aunque Sergio Navarro dijo que también interesan PAM, Phishing Shield e ITDR. Miguel sugirió empezar con un caso de uso y luego ir creciendo.
