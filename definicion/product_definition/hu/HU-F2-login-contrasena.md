# HU-F2 · Inicio de sesión con contraseña — ⚫ RETIRADA

> **10/12/2026: retirada del producto.** La contraseña es del login del tercero; Nok Nok no la pide ni la guarda. Se conserva como registro de lo que existe hoy y debe retirarse del API, la web y la app (ver `../analisis_producto.md` §8.2-B).

| Versión | Fecha | Épica | Prioridad | Sustituye |
|---|---|---|---|---|
| 2.0 (borrador) | 09/12/2026 | SDK Nok Nok | Media | — (nueva; existe en el desarrollo pero no en las v1.0) |

## Historias
- **Usuario final:** Como usuario registrado, quiero entrar con mi correo y contraseña, para acceder cuando no tengo mi passkey a la mano.
- **Integrador:** Como tercero, quiero que el login con contraseña conviva con los métodos FIDO, para migrar a mis usuarios de forma gradual.

## Criterios de aceptación
**API**
- API-1: `LoginWeb` / `LoginMobile` validan contraseña y regresan una **sesión firmada** (JWT) con expiración.
- API-2: Límite de intentos fallidos por cuenta e IP; respuesta igual exista o no la cuenta.
- API-3: `Logout` invalida la sesión.

**SDK móvil / web**
- MOV-1 / WEB-1: `loginWithPassword(email, password)` regresa la sesión o un error tipado (credenciales, bloqueo, red).
- MOV-2: La sesión se guarda en Keystore/Keychain; nunca en logs ni en preferencias en claro.
- WEB-2: La sesión vive en cookie `HttpOnly; Secure; SameSite` emitida por el servidor (no en `localStorage`).

**App de referencia**
- REF-1: Correo → si tiene passkey ofrece entrar con passkey; siempre permite "Usar contraseña".
- REF-2: Enlace a "¿Olvidaste tu contraseña?" (HU-C2).

## Estado actual
| Criterio | API | Móvil | Web |
|---|---|---|---|
| Login con contraseña | ✅ | ✅ | ✅ |
| Sesión firmada guardada | ✅ JWT en `LoginMobile` | ❌ el token se descarta | ❌ `localStorage` |
| Límite de intentos | 🟡 (solo OTP tiene límites) | | |
| `GetIdentityIdByEmail` revela si existe la cuenta | ❌ (riesgo abierto) | | |

## Preguntas abiertas
1. ¿F2 vive en el SDK o solo en las apps de referencia (el tercero ya tiene su login)?
