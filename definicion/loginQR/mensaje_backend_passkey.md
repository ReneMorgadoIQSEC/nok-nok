# Mensaje para backend · Passkey (FIDO2) en Android e iOS

> **Confirmado en el código (`NokNokQA`, 09/12):** `ConfigPassKey.ResolveRpId` regresa `PassKey:Domain` para Android/iOS (sin `origin`). Con `Domain = localhost` el celular recibe `rp.id = localhost`. **Solo hay que cambiar `Domain` a `investigacion.iqsec.com.mx`**; la app no necesita mandar `origin`.

> Borrador 02/12/2026. Evidencia: pruebas en OnePlus DN2103 (Android 13) y iPhone 12 (iOS 27.2) contra QA `https://investigacion.iqsec.com.mx:8013`.

---

> **Actualización 02/12 17:30 (script `diagnostico_fido2.py`):** los orígenes ya están bien (iOS y Android pasan). **Lo único que falta es `PassKey:Domain` = `investigacion.iqsec.com.mx`.** Comprobado: con rpId `localhost`, las credenciales con origen de **iOS** (`https://investigacion.iqsec.com.mx`) y de **Android** (`android:apk-key-hash:…`) pasan origen y rpId y solo se detienen en la bandera UP (la que el script apaga a propósito). Con `Domain` correcto, el teléfono registra la passkey.

Eduardo, en QA el registro de passkey falla en `POST /Authentication/RegisterPassKey` (HTTP 500) en las dos plataformas. En ambos casos el teléfono **sí crea la passkey** (huella / Face ID); lo que falla es la validación en el servidor por **configuración de FIDO2**. El origen de Android que agregaron ya pasa, gracias.

## Qué hay que cambiar en la configuración de FIDO2 del API (sección `PassKey` del appsettings)

| Parámetro | Valor actual | Valor correcto | Por qué |
|---|---|---|---|
| **`PassKey:Domain`** (rpId) | `localhost` | **`investigacion.iqsec.com.mx`** (sin `https://` ni puerto) | Android e iOS solo crean passkeys para el dominio de `assetlinks.json` / `apple-app-site-association`. El teléfono firma el hash de `investigacion.iqsec.com.mx` y el servidor compara contra el de `localhost` |
| **`PassKey:Origins`** | ✅ Ya aplicado (17:30): incluye `https://investigacion.iqsec.com.mx` y el hash de Android | Nada | Es el origen que manda iOS (Associated Domains usa el dominio sin puerto). Para WebAuthn `…mx` y `…mx:8013` son orígenes distintos |

**Ojo, la configuración del archivo no es la que corre:** a las 17:02 el servidor reportó como orígenes `https://localhost:3443, android:apk-key-hash:…, https://investigacion.iqsec.com.mx:8013`. Esa lista no trae `nok-nok.up.railway.app` ni `https://investigacion.iqsec.com.mx`, que sí están en el archivo, y trae `…:8013`, que en el archivo solo aparece en `PassKey:Origin`. O falta reiniciar, o QA carga otro `appsettings.{Environment}.json` / variables de entorno que lo sobrescriben.

Con el rpId corregido, `OptionsPassKey` también debe regresar `rp.id = "investigacion.iqsec.com.mx"` (hoy regresa `"localhost"` y las apps lo tienen que reemplazar).

## Evidencia

**`POST /Challenge/OptionsPassKey` → 200**
```json
"rp": { "id": "localhost", "name": "PassKey Iqsec Corp" }
```

**Android → `RegisterPassKey` → 500**
```
"RPID hash does not match"
```
- Cuenta `Jose.marin@live.com` · identityId `fe76ef7a-89b5-4e6d-8ee4-7ea7de55ba1b`
- 02/12 17:04:59 (credentialId `mte-c76YbZhNTs_KewWAGA`) y 17:07:42 (credentialId `bHJ7o80FiBTFYozMQbKvvg`)
- clientDataJSON / request: _(pendiente de captura, ver abajo)_

**iOS → `RegisterPassKey` → 500**
```
"Fully qualified origin https://investigacion.iqsec.com.mx of https://investigacion.iqsec.com.mx not equal to
 fully qualified original origin https://localhost:3443, android:apk-key-hash:oi2nTyuIgDIjH9HGHuGh-30EcNUlsaeRKAtRjN0gWTA,
 https://investigacion.iqsec.com.mx:8013 (3)"
```
- identityId `9eb1d3de-063e-4f2e-97ed-56f638f49b4e` · 02/12 17:02:05 (credentialId `G_uua8gze7Gu4OwUTuQ45fJ7lrI`)
- Cuando se agregue el origen, iOS dará el mismo "RPID hash does not match" si no se corrige también el rpId.

## Para verificar
Hay un script que revisa esto desde la consola, sin teléfono: `diagnostico/diagnostico_fido2.py --email <cuenta de prueba>`. Muestra el `rp.id` y prueba los orígenes de iOS y Android contra `RegisterPassKey` sin registrar nada.

## Extra (no bloquea)
- **Las cuentas de prueba de hoy desaparecieron** (`GetIdentityIdByEmail` ya no las encuentra y `OptionsPassKey` con su identityId da `fk_challenges_identities`): ¿QA cambió de base de datos?
- Los 500 regresan detalles internos de PostgreSQL (tabla, constraint, código 23503). Conviene manejar esas excepciones y no exponerlas al cliente.
- Con un solo rpId (`investigacion.iqsec.com.mx`), la web en `https://localhost:3443` y en `https://nok-nok.up.railway.app` **no podrá crear passkeys** (WebAuthn exige que el rpId sea el dominio de la página o uno padre). En el diseño acordado las passkeys solo se crean en el móvil y la web entra por QR, así que no afecta; si se quisieran passkeys en la web, debería servirse bajo `investigacion.iqsec.com.mx`.
- `PassKey:Origin` (singular, `…:8013`): aclarar para qué se usa; no es el origen de las apps.
- `AllowedHosts: "*"`: por seguridad, limitarlo a `investigacion.iqsec.com.mx` (y `localhost` en desarrollo).
- Estos errores de validación FIDO2 llegan como **500**; convendría regresarlos como **400** con el mensaje, para distinguirlos de una caída del servidor.
- Si en algún momento se firma la app con la llave de release o Play App Signing, hay que agregar su `android:apk-key-hash:…` a `Origins` y su SHA-256 a `assetlinks.json`.
