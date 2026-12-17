# Empaquetado de los SDK · cómo los integra un cliente

> 15/12/2026 · Solo revisión: **no se publicó nada**. Base: cómo se hace en SDK PAN y Journey (Android), lo que hay en los repos web y lo que ya corre en `sdk_fido2bank_android`.

## 1. Qué recibe el cliente
| Pieza | Qué recibe | Qué pone él |
|---|---|---|
| **SDK Android** | Una dependencia Maven (`implementation("<groupId>:sdkfido2bank:<versión>")`) desde el repositorio de IQSEC | `NokNok.init(context, clientId, apiUrl)`, su backend que firma el `userToken` y valida el resultado con el JWKS, su `assetlinks.json` en el dominio (`rpId`) y, si usa push, su Firebase |
| **SDK web** (René) | Un paquete npm (`npm i @iqsec/noknok-web`) o un `<script>` de un solo archivo | `NokNok.init({ clientId, apiUrl })` en su sitio, el mismo backend |
| **Panel / Nok Nok** | Su `clientId`, el `rpId`, sus orígenes web y Android, sus apps registradas y su llave pública del `userToken` | — |

La web de prueba (`web_prueba/`) hace hoy el papel del sitio y del backend del cliente; cuando exista el SDK web, un cliente real reemplaza `web_prueba` por su sitio con ese SDK.

## 2. SDK Android
### Cómo lo hacen PAN y Journey (referencia)
- `maven-publish` en un script Groovy aparte (`sdkPan/DeployModule.gradle`, `ModuleJourney/publishJourneyModule.gradle`), hacia **Azure Artifacts** (`pkgs.dev.azure.com`).
- Coordenadas, versión y credenciales en `local-env.properties` (no se versiona). Sufijo por ambiente con `SDK_Type_Deployment`: 1 `-SNAPSHOT`, 2 `-dev`, 3 `-qa`, 4 sin sufijo (prod).
- Pasos: cambiar versión → `assembleDebug` → `publish` → probar la versión en el TOML de la demo.
- La demo de PAN consume la coordenada Maven; la de Journey, el módulo (`project(...)`), y se cambia a mano.

**Lo que no hay que copiar:**
| Problema en PAN/Journey | En Nok Nok |
|---|---|
| Publican el **AAR de debug** | Publicar `release` |
| El POM se arma a mano con `pom.withXml` | Usar el componente `release` de AGP: genera el POM con todas las dependencias solo |
| PAN asigna `username` dos veces y **nunca la contraseña** | Credenciales bien puestas |
| `consumer-rules.pro` vacío (PAN) | Ya tiene reglas (`NokNok`, `api.**`, DTOs) |

### Cómo quedaría en `sdk_fido2bank_android` (cuando se decida publicar)
```kotlin
// sdkfido2bank/build.gradle.kts
plugins { `maven-publish` }
android { publishing { singleVariant("release") { withSourcesJar() } } }
afterEvaluate {
    publishing {
        publications.create<MavenPublication>("release") {
            from(components["release"])                 // AAR de release + POM con dependencias
            groupId = env("SDK_groupId")                // p. ej. mx.com.iqsec.noknok
            artifactId = "sdkfido2bank"
            version = env("SDK_VERSION") + suffix(env("SDK_Type_Deployment"))   // -dev / -qa / prod
        }
        repositories.maven {
            name = "iqsec"; url = uri(env("REPO_URL"))   // Azure Artifacts como PAN, o GitLab
            credentials { username = env("REPO_USER"); password = env("REPO_TOKEN") }
        }
    }
}
// env(...) lee local-env.properties (no se versiona), igual que PAN
```

### Probarlo como cliente sin subir nada
1. `./gradlew :sdkfido2bank:publishReleasePublicationToMavenLocal` (escribe en `~/.m2`, no sale de la Mac).
2. En la demo: `mavenLocal()` en `settings.gradle.kts` y `implementation("mx.com.iqsec.noknok:sdkfido2bank:<versión>")` en lugar de `project(":sdkfido2bank")`.
3. `./gradlew :app:assembleRelease` firmado con la llave de debug, instalar y correr los casos de `pruebas/`. Esto prueba el POM (que bajen Ktor, Compose, Credential Manager…) y las reglas de R8 en la app del cliente.

### Ya comprobado (15/12/2026, local)
| Prueba | Resultado |
|---|---|
| `:sdkfido2bank:assembleRelease` | AAR de **785 KB** (código 479 KB, fuentes Poppins 630 KB). Lo pesado (Compose, Ktor, ML Kit) llega como dependencia vía POM |
| `proguard.txt` dentro del AAR | Trae las reglas de `consumer-rules.pro` |
| `:app:assembleRelease` (demo minificada con R8 + Firebase) | Compila; APK de 40 MB sin firmar. **Falta** instalarlo firmado y correr los flujos (las fallas de R8 en kotlinx.serialization/Ktor aparecen en ejecución) |

### Por decidir antes de publicar
- **Repositorio:** Azure Artifacts (como PAN y Journey) o GitLab (lo que dice `movil/README.md`). Recomendación: Azure, para que el cliente configure un solo feed de IQSEC.
- **`groupId`:** propuesta `mx.com.iqsec.noknok`, artifact `sdkfido2bank`.
- **Peso para el cliente:** quitar `material-icons-extended` y usar `play-services-mlkit-barcode-scanning` (anotado en `movil/avance_sdk_android.md`).
- **Versión de Compose:** el SDK obliga a la app a una versión mínima de Compose; documentarla en la guía de integración.
- **Guía de integración para el cliente:** dependencia, `init`, `assetlinks.json`, contratos de pantallas, push y validación del resultado.
- **Push en la app del cliente (seguridad):** no abrir el "¿Eres tú?" con extras de la Activity de arranque, porque es pública y cualquier app puede llamarla. Recomendado: que Nok Nok mande la push **solo con datos** (sin bloque `notification`), que la app arme la notificación con un `PendingIntent` inmutable hacia una Activity **no exportada** (o con un token aleatorio por notificación), y que acepte solo `requestId`, `deviceId`, `clientId` y `type`. La demo ya filtra esas claves y exige que el `deviceId` sea de una cuenta vinculada (revisión de seguridad del 15/12/2026).

## 3. SDK web
### Lo que hay en los repos
- **No existe todavía `sdk_fido2bank_web`** en la Mac (es de René).
- `Web/fido2bank` es una **app** (Angular + NestJS desplegada con Docker/Railway), no un SDK.
- `Web/sdk_pan` está vacío (solo README).
- El único diseño de SDK web en IQSEC es `Web/sdk_videodeclaration`: paquete npm con salida CJS + ESM (`main`, `module`, `types`, `files: ["dist"]`, rollup, Lerna) y un bundle para `<script>` planeado. Está incompleto (falta la configuración de rollup y los ejemplos).

### Cómo convendría empaquetarlo (propuesta para René)
| Salida | Para quién | Cómo |
|---|---|---|
| Paquete npm ESM + CJS + tipos | Sitios con Angular/React/Vue | `tsup` o Vite en modo librería; `exports`, `types`, `files: ["dist"]` |
| Un archivo IIFE/UMD (`noknok.min.js`) | Sitios sin bundler | La misma build, formato `iife`, global `NokNok`; servido desde un CDN o desde el sitio del cliente |

Uso esperado en el sitio del cliente (HU-F1, C1, M1, F3):
```html
<script src="noknok.min.js"></script>
<script>
  NokNok.init({ clientId: '…', apiUrl: 'https://…' });
  const result = await NokNok.enroll(userToken, 'PASSKEY');   // el userToken lo da su backend
  // el backend valida `result` con /v1/.well-known/jwks.json
</script>
```

### Probarlo como cliente sin subir nada
- `npm pack` genera `iqsec-noknok-web-<versión>.tgz` sin publicar; el sitio de prueba lo instala con `npm i ./iqsec-noknok-web-<versión>.tgz`.
- El bundle IIFE se puede servir desde la propia web de prueba (`static/`) para probarlo en `testf2b.marindevsolutions.com`.

## 4. Siguiente paso sugerido (cuando se retome)
1. Agregar `maven-publish` con el componente `release` y probar con `mavenLocal()` + demo en release firmada.
2. Escribir la guía de integración del cliente Android.
3. Con René: elegir salida del SDK web (npm + IIFE) y probarlo con `npm pack` en la web de prueba.
