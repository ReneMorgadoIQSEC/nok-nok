#!/usr/bin/env python3
"""Diagnóstico de la configuración FIDO2 (passkey) del API de Nok Nok, sin teléfono.

Qué revisa:
  1. GetIdentityIdByEmail: obtiene el identityId de la cuenta de prueba.
  2. OptionsPassKey: qué rp.id (PassKey:Domain) manda el servidor.
  3. RegisterPassKey simulado por cada origen (iOS y Android): se arma una credencial
     sintética como la de un teléfono (clientDataJSON + attestationObject "none") con el
     rpId esperado y se ve qué valida el servidor.

No registra nada: la credencial va con la bandera "User Present" (UP) apagada. El servidor
(Fido2NetLib) valida en este orden: type → challenge → ORIGIN → RPID HASH → UP. Si responde
"User Present flag not set", el origen y el rpId están bien y se rechaza ahí, antes de guardar.
Úsalo con una cuenta de prueba.

Uso:
  python3 diagnostico_fido2.py --email cuenta@prueba.com
  python3 diagnostico_fido2.py --email cuenta@prueba.com --api https://investigacion.iqsec.com.mx:8013
  python3 diagnostico_fido2.py --email cuenta@prueba.com --solo-lectura   # solo OptionsPassKey
  python3 diagnostico_fido2.py --email cuenta@prueba.com --identity <uuid> # si la búsqueda por correo falla
  # Solo orígenes, con el rpId que hoy tiene el servidor (aísla origen de rpId):
  python3 diagnostico_fido2.py --email cuenta@prueba.com --dominio localhost --origen-ios https://investigacion.iqsec.com.mx

Sin dependencias externas (solo la biblioteca estándar de Python 3.9+).
"""
import argparse
import base64
import hashlib
import json
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request

DOMINIO = "investigacion.iqsec.com.mx"
ANDROID_HASH = "android:apk-key-hash:oi2nTyuIgDIjH9HGHuGh-30EcNUlsaeRKAtRjN0gWTA"

# Punto generador de P-256: llave pública válida para la credencial sintética (no se usa para firmar)
P256_GX = bytes.fromhex("6B17D1F2E12C4247F8BCE6E563A440F277037D812DEB33A0F4A13945D898C296")
P256_GY = bytes.fromhex("4FE342E2FE1A7F9B8EE7EB4A7C0F9E162BCE33576B315ECECBB6406837BF51F5")


# ── utilidades ────────────────────────────────────────────────────────────────

def b64url(datos: bytes) -> str:
    return base64.urlsafe_b64encode(datos).rstrip(b"=").decode()


def b64(datos: bytes) -> str:
    """Base64 estándar con padding: RegisterPassKey usa Convert.FromBase64String (.NET), igual que manda la app."""
    return base64.b64encode(datos).decode()


def b64_cualquiera(texto: str) -> bytes:
    """Decodifica base64 estándar o base64url, con o sin padding."""
    t = texto.replace("-", "+").replace("_", "/")
    return base64.b64decode(t + "=" * (-len(t) % 4))


def cbor(valor) -> bytes:
    """Codificador CBOR mínimo (int, bytes, str, dict) para el attestationObject."""
    def cabecera(mayor: int, n: int) -> bytes:
        if n < 24:
            return bytes([mayor << 5 | n])
        for largo, extra in ((1, 24), (2, 25), (4, 26), (8, 27)):
            if n < 1 << (8 * largo):
                return bytes([mayor << 5 | extra]) + n.to_bytes(largo, "big")
        raise ValueError("entero demasiado grande")

    if isinstance(valor, bool):
        raise TypeError("bool no soportado")
    if isinstance(valor, int):
        return cabecera(0, valor) if valor >= 0 else cabecera(1, -1 - valor)
    if isinstance(valor, bytes):
        return cabecera(2, len(valor)) + valor
    if isinstance(valor, str):
        datos = valor.encode()
        return cabecera(3, len(datos)) + datos
    if isinstance(valor, dict):
        return cabecera(5, len(valor)) + b"".join(cbor(k) + cbor(v) for k, v in valor.items())
    raise TypeError(type(valor))


def http(metodo: str, url: str, cuerpo=None):
    """Regresa (status, texto). Valida el certificado TLS del servidor."""
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    req = urllib.request.Request(url, data=datos, method=metodo,
                                 headers={"Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20, context=ssl.create_default_context()) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def json_o_texto(texto: str):
    try:
        return json.loads(texto)
    except ValueError:
        return texto


# ── pasos ─────────────────────────────────────────────────────────────────────

def identity_por_email(api: str, email: str) -> str:
    status, texto = http("GET", f"{api}/UserRegistration/GetIdentityIdByEmail/{urllib.parse.quote(email)}")
    cuerpo = json_o_texto(texto)
    if status != 200 or not isinstance(cuerpo, dict):
        sys.exit(f"✗ GetIdentityIdByEmail → {status}: {texto[:200]} (¿existe la cuenta?)")
    dato = cuerpo.get("data", {}).get("identityId")
    identity = dato.get("identityId") if isinstance(dato, dict) else dato   # el API lo regresa anidado
    if not identity:
        sys.exit(f"✗ GetIdentityIdByEmail sin identityId: {texto[:200]}")
    return identity


def options_passkey(api: str, identity: str, email: str) -> dict:
    status, texto = http("POST", f"{api}/Challenge/OptionsPassKey",
                         {"identityId": identity, "email": email, "displayName": email})
    cuerpo = json_o_texto(texto)
    if status != 200 or not isinstance(cuerpo, dict) or not cuerpo.get("success"):
        sys.exit(f"✗ OptionsPassKey → {status}: {texto[:300]}")
    datos = cuerpo.get("data") or {}
    return datos.get("options", datos)


def credencial_sintetica(challenge_servidor: str, origen: str, rp_id: str) -> dict:
    """Credencial con la forma de una real; UP apagado para que el servidor no la guarde."""
    client_data = json.dumps({
        "type": "webauthn.create",
        "challenge": b64url(b64_cualquiera(challenge_servidor)),   # en clientDataJSON va en base64url
        "origin": origen,
        "crossOrigin": False,
    }, separators=(",", ":")).encode()

    cred_id = os.urandom(16)
    cose_key = cbor({1: 2, 3: -7, -1: 1, -2: P256_GX, -3: P256_GY})   # EC2 / ES256 / P-256
    flags = 0x40 | 0x04            # AT (datos de credencial) + UV; UP (0x01) apagado a propósito
    auth_data = (hashlib.sha256(rp_id.encode()).digest() + bytes([flags]) + (0).to_bytes(4, "big")
                 + bytes(16) + len(cred_id).to_bytes(2, "big") + cred_id + cose_key)
    attestation = cbor({"fmt": "none", "attStmt": {}, "authData": auth_data})

    # Como la app (NOK_Mappers.asDto): id, rawId, attestationObject y clientDataJSON en base64 estándar
    return {
        "id": b64(cred_id),
        "rawId": b64(cred_id),
        "type": "public-key",
        "response": {"attestationObject": b64(attestation), "clientDataJSON": b64(client_data)},
    }


def clasificar(status: int, texto: str):
    t = texto.lower()
    if "user present" in t:
        return "OK", "origen y rpId aceptados (rechazado después, por UP apagado: no se registró nada)"
    if "origin" in t:
        return "ORIGEN", "el servidor no acepta este origen"
    if "rpid" in t or "rp id" in t:
        return "RPID", "el rpId del servidor (PassKey:Domain) no coincide"
    if "challenge" in t:
        return "CHALLENGE", "el servidor no reconoce el challenge"
    if status == 200:
        return "REGISTRADO?", "el servidor aceptó la credencial sintética: revisa y bórrala de la cuenta de prueba"
    return "OTRO", "respuesta no esperada"


# ── main ──────────────────────────────────────────────────────────────────────

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--email", required=True, help="correo de una cuenta de prueba ya registrada")
    ap.add_argument("--identity", help="identityId directo (se salta GetIdentityIdByEmail)")
    ap.add_argument("--api", default="https://investigacion.iqsec.com.mx:8013")
    ap.add_argument("--dominio", default=DOMINIO, help="rpId esperado (dominio de assetlinks / AASA)")
    ap.add_argument("--android-hash", default=ANDROID_HASH, help="origen de Android (llave de firma)")
    ap.add_argument("--origen-ios", help="origen de iOS (por defecto https://<dominio>)")
    ap.add_argument("--origen-extra", action="append", default=[], help="otro origen a probar (repetible)")
    ap.add_argument("--solo-lectura", action="store_true", help="solo revisa OptionsPassKey, sin RegisterPassKey")
    args = ap.parse_args()
    api = args.api.rstrip("/")
    problemas = 0

    print(f"API: {api}\nrpId esperado: {args.dominio}\n")

    if args.identity:
        identity = args.identity
        print(f"1) identityId (por parámetro) {identity}")
    else:
        identity = identity_por_email(api, args.email)
        print(f"1) GetIdentityIdByEmail → identityId {identity}")

    opciones = options_passkey(api, identity, args.email)
    rp_id = (opciones.get("rp") or {}).get("id")
    marca = "✓" if rp_id == args.dominio else "✗"
    print(f"2) OptionsPassKey → rp.id = {rp_id!r}  {marca}")
    if rp_id != args.dominio:
        problemas += 1
        print(f"   PassKey:Domain debería ser {args.dominio!r}: Android/iOS firman con ese dominio")
    print(f"   server_url = {opciones.get('server_url')}")
    print(f"   authenticatorSelection = {json.dumps(opciones.get('authenticatorSelection'))}\n")

    if args.solo_lectura:
        return problemas

    origenes = [("iOS", args.origen_ios or f"https://{args.dominio}"), ("Android", args.android_hash)]
    origenes += [(f"extra {i + 1}", o) for i, o in enumerate(args.origen_extra)]
    print("3) RegisterPassKey simulado (credencial sintética, UP apagado: no se registra)")
    for nombre, origen in origenes:
        challenge = options_passkey(api, identity, args.email)["challenge"]   # challenge nuevo por prueba
        cuerpo = {"identityId": identity, "challenge": challenge,
                  "credential": credencial_sintetica(challenge, origen, args.dominio)}
        status, texto = http("POST", f"{api}/Authentication/RegisterPassKey", cuerpo)
        estado, explicacion = clasificar(status, texto)
        marca = "✓" if estado == "OK" else "✗"
        print(f"   {marca} {nombre:8} origin={origen}")
        print(f"      HTTP {status} · {estado}: {explicacion}")
        print(f"      servidor: {texto.strip()[:300]}")
        if estado != "OK":
            problemas += 1

    print("\nResultado:", "configuración correcta ✓" if problemas == 0 else f"{problemas} problema(s) ✗")
    return problemas


if __name__ == "__main__":
    sys.exit(1 if main() else 0)
