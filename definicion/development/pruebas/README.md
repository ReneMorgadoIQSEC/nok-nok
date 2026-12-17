# Pruebas · Nok Nok

Registro de las pruebas de los SDK y de la integración con el API v1. Un archivo por sesión de pruebas (`AAAA-MM-DD_<tema>.md`), con los casos, cómo se corrieron y el resultado. Los defectos encontrados van a Asana; aquí solo queda la evidencia.

## Entorno
| Pieza | Dónde |
|---|---|
| API v1 (QA) | `http://18.119.255.163:9020` (sin HTTPS); contrato en `../../nok-nok-api/openapi_v1_20261215.yaml` |
| Cliente de prueba | QA-POSTMAN `b1d940cb-…` (modo B, sin atestación, rpId `qa-postman.noknok.mx`) |
| Web de prueba | [`../web_prueba/`](../web_prueba/README.md) (sitio y backend del cliente). Pública en **`https://testf2b.marindevsolutions.com`** (túnel de Cloudflare en la Mac de Alberto; usuario cualquiera y la contraseña de `web_prueba/secrets/web_password`, solo para el equipo). Solo responde mientras la Mac, el túnel y la web estén arriba |
| SDK y app demo Android | `Android/sdk_fido2bank_android`, rama `Dev`, módulos `:sdkfido2bank` y `:app` |

## Cómo correr las pruebas en el celular
1. Web: `cd noknok/development/web_prueba && .venv/bin/python app.py` (escucha en `http://localhost:8080`).
2. Celular, una de dos:
   - por internet: en la demo, "Web de prueba" = `https://testf2b.marindevsolutions.com` y "Clave de la web" = la contraseña;
   - por USB: `adb reverse tcp:8080 tcp:8080` y "Web de prueba" = `http://localhost:8080` (sin contraseña).
3. App: `./gradlew :app:installDebug` en el repo del SDK, abrir **Nok Nok Demo** y pulsar **Inicializar**.
4. Seguir los casos del archivo de la sesión; el log de la app y el de la web muestran cada paso.

## Guía
[`guia_pruebas.md`](guia_pruebas.md): cómo probar cada funcionalidad con la web y la app demo, y qué resultado esperar.

## Pruebas pendientes
| # | Prueba | Qué hay que hacer | Depende de |
|---|---|---|---|
| 1 | Release firmada y minificada | Compilar la demo en release firmada (llave de debug), instalar y repetir los casos principales: detecta fallas de R8 en ejecución | Nadie |
| 2 | Sin conexión | Modo avión a mitad de una aprobación → `NN-NETWORK` con mensaje claro | Nadie |
| 3 | Modo A (app authenticator) | Cliente QA en `AUTHENTICATOR` con origen `testf2b`, misma llave `k1`, `mx.com.iqsec.testfido2bank` registrada como authenticator y canal de push Nok Nok con journey-comercial; la web de prueba con selector de cliente | Eduardo |
| 4 | Llave física | NFC en el S23 y USB-C, en la app y en el navegador | Compra de llaves |
| 5 | Android 9, 10 u 11 | Equipo físico: Credential Manager, llave sin StrongBox, huella sin PIN (9 y 10). El emulador no sirve para la atestación | Conseguir equipo |
| 6 | Administrador de contraseñas de Google | Habilitar y entrar con ese gestor (probados: Samsung Pass y Bitwarden) | Nadie |
| 7 | Pruebas unitarias de la capa del API | Respuestas simuladas: errores, firma de peticiones, `NN-TIME`, `NN-DEVICE-UNKNOWN` | Nadie |
| 8 | iOS | SDK de Luis Vega contra el mismo servidor y web | Luis |

## Sesiones
| Fecha | Archivo | Resultado |
|---|---|---|
| 15/12/2026 | [`2026-12-15_fase2_android.md`](2026-12-15_fase2_android.md) | **Todos los casos OK**, incluidos vencidos y cancelados (17:51) y revocado tras baja (17:26, con `NN-DEVICE-UNKNOWN`); falta llave física (sin llave). **De punta a punta OK** (14:40–14:50, cliente en `testf2b.marindevsolutions.com`): habilitar y entrar con passkey, vincular el celular, aprobar por QR con las pantallas del SDK, aprobar y rechazar por push con número. Antes:  Unitarias 13/13; web contra QA OK; en el S23 Ultra (Android 17) pasan los 4 casos sin cuenta de la fase 2 y los 3 de la fase 1 que no necesitan llave (login con passkey y con llave hasta la hoja del sistema). Con la llave: listar y baja OK; vincular y habilitar passkey bloqueados por el servidor (`NN-ATTESTATION`, `NN-FIDO`: la demo no está registrada en el cliente); bug de `encodeDefaults` corregido |
