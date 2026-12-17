# Diagnóstico FIDO2 (passkey) del backend

`diagnostico_fido2.py` revisa desde la consola, **sin teléfono**, que la configuración de passkey del API (sección `PassKey` del appsettings) acepte a Android e iOS. Responde en segundos lo que antes había que averiguar con los dos teléfonos y el log.

## Requisitos
- Python 3.9+ (solo biblioteca estándar; no hay que instalar nada).
- Una **cuenta de prueba que exista** en la base de datos que usa el ambiente (créala desde la app).

## Uso
```bash
cd noknok/loginQR/diagnostico
python3 diagnostico_fido2.py --email cuenta@prueba.com
```

| Opción | Para qué |
|---|---|
| `--email` | Cuenta de prueba (obligatoria) |
| `--identity <uuid>` | identityId directo, si la búsqueda por correo falla |
| `--api` | Otro ambiente (por defecto `https://investigacion.iqsec.com.mx:8013`) |
| `--dominio` | rpId esperado (por defecto `investigacion.iqsec.com.mx`). Si no se da `--origen-ios`, el origen de iOS es `https://<dominio>` |
| `--origen-ios` | Origen de iOS independiente del rpId. Con `--dominio localhost --origen-ios https://investigacion.iqsec.com.mx` se prueban **solo los orígenes** con el rpId que hoy tiene el servidor |
| `--android-hash` | Origen de Android de otra llave de firma (release / Play App Signing) |
| `--origen-extra` | Probar otro origen, p. ej. la web (`--origen-extra https://nok-nok.up.railway.app`) |
| `--solo-lectura` | Solo revisa `OptionsPassKey` (no llama a `RegisterPassKey`) |

Código de salida: `0` si todo está bien, `1` si hay algún problema (sirve para automatizarlo).

## Qué hace
1. **`GET /UserRegistration/GetIdentityIdByEmail/{email}`** → identityId.
2. **`POST /Challenge/OptionsPassKey`** → revisa que `rp.id` sea el dominio esperado (es `PassKey:Domain`).
3. **`POST /Authentication/RegisterPassKey` simulado**, una vez por origen:
   - iOS: `https://investigacion.iqsec.com.mx` (dominio sin puerto, como lo manda Associated Domains)
   - Android: `android:apk-key-hash:oi2nTy…` (llave de debug del equipo)

   Arma una credencial **sintética** con la misma forma que la de un teléfono: `clientDataJSON` con el challenge y el origen, y `attestationObject` formato `none` con el hash del rpId esperado.

### Por qué no registra nada
La credencial va con la bandera **User Present (UP) apagada**. El servidor (Fido2NetLib) valida en este orden: tipo → challenge → **origen** → **hash del rpId** → UP → … → guardar. Si responde *"User Present flag not set"*, el origen y el rpId pasaron y se rechazó justo después, **antes de guardar**. Aun así úsalo con una cuenta de prueba: si alguna vez el servidor contestara 200, el script lo marca como `REGISTRADO?` para revisarlo.

## Cómo leer el resultado
| Estado | Significado | Qué corregir en el backend |
|---|---|---|
| `✓ OK` | Origen y rpId aceptados | Nada |
| `✗ ORIGEN` | *"Fully qualified origin … not equal to …"* | Agregar ese origen a `PassKey:Origins` y reiniciar el sitio |
| `✗ RPID` | *"RPID hash does not match"* | `PassKey:Domain` = `investigacion.iqsec.com.mx` |
| `✗ CHALLENGE` | El servidor no reconoce el challenge | Revisar el almacenamiento de challenges |
| `✗ OTRO` | Cualquier otra respuesta | Ver el texto del servidor que imprime el script |
| `rp.id ✗` en el paso 2 | `OptionsPassKey` manda otro rpId | `PassKey:Domain` |

Ejemplo de salida con la configuración correcta:
```
2) OptionsPassKey → rp.id = 'investigacion.iqsec.com.mx'  ✓
3) RegisterPassKey simulado (credencial sintética, UP apagado: no se registra)
   ✓ iOS      origin=https://investigacion.iqsec.com.mx
      HTTP 500 · OK: origen y rpId aceptados (rechazado después, por UP apagado: no se registró nada)
   ✓ Android  origin=android:apk-key-hash:oi2nTyuIgDIjH9HGHuGh-30EcNUlsaeRKAtRjN0gWTA
      HTTP 500 · OK: …
Resultado: configuración correcta ✓
```

## Historial
- **02/12/2026 17:35:** `--dominio localhost --origen-ios https://investigacion.iqsec.com.mx` → **iOS ✓ y Android ✓** (llegan hasta "User Present flag not set"). Los orígenes de las dos plataformas están bien configurados; solo falta `PassKey:Domain`. Se agregó `--origen-ios`.
- **02/12/2026 17:30:** con cuenta nueva (`alberto.marin@iqsec.com.mx`, identityId `ef2a3455-…`): `rp.id = localhost` ✗; orígenes iOS y Android ✓; ambos fallan en "RPID hash does not match". Con `--dominio localhost` Android llega hasta UP ("User Present flag not set") → **solo falta `PassKey:Domain`**. Corrección del script: la credencial va en base64 estándar (el backend usa `Convert.FromBase64String`, igual que hace la app).
- **02/12/2026:** se creó. Primera corrida: el API ya no encontraba las cuentas de prueba creadas ese día (`GetIdentityIdByEmail` → "Sequence contains no elements"; `OptionsPassKey` con identityId conocido → violación de `fk_challenges_identities`). QA cambió de base de datos o la reiniciaron. Falta correrlo con una cuenta nueva.
