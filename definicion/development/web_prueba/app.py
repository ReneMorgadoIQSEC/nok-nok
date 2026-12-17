"""Web de prueba de Nok Nok v1: hace de sitio del cliente y de su backend para probar los SDK.

- Backend del cliente: firma el userToken (ES256) con la llave privada del cliente y valida el resultado con el JWKS.
- Sitio del cliente: pide el login con el celular (QR o push), el QR de vínculo y reenvía el socket /v1/events
  al navegador por SSE (el socket exige el Origin del cliente, que un navegador local no tiene).
- La app demo de Android pide su userToken aquí (POST /api/token), como lo haría con el backend de su banco.
"""
import asyncio
import base64
import json
import os
import secrets
import time
from pathlib import Path

import aiohttp
from aiohttp import web
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature, encode_dss_signature

DIR = Path(__file__).parent
API = os.environ.get("NOKNOK_API", "http://18.119.255.163:9020").rstrip("/")
CLIENT_ID = os.environ.get("NOKNOK_CLIENT_ID", "b1d940cb-757d-4deb-8b13-9eacee3c41e2")  # QA-POSTMAN
ORIGIN = os.environ.get("NOKNOK_ORIGIN", "https://testf2b.marindevsolutions.com")  # rpId del cliente de pruebas (15/12)
KID = os.environ.get("NOKNOK_KID", "k1")
KEY_FILE = Path(os.environ.get("NOKNOK_CLIENT_KEY", DIR / "secrets" / "client_key.pem"))
HOST = os.environ.get("HOST", "0.0.0.0")
PUERTO = int(os.environ.get("PUERTO", "8080"))
# Contraseña para lo que llega desde internet (túnel de Cloudflare). Sin ella, el túnel queda cerrado.
PASSWORD_FILE = DIR / "secrets" / "web_password"

# Digital Asset Links del dominio (rpId de pruebas = testf2b.marindevsolutions.com): autoriza a la app demo a usar
# passkeys de este dominio. Va sin contraseña; solo lleva el paquete y la huella pública del certificado de debug.
ASSET_LINKS = [{
    "relation": ["delegate_permission/common.get_login_creds", "delegate_permission/common.handle_all_urls"],
    "target": {
        "namespace": "android_app",
        "package_name": "mx.com.iqsec.testfido2bank",
        "sha256_cert_fingerprints": ["A2:2D:A7:4F:2B:88:80:32:23:1F:D1:C6:1E:E1:A1:FB:7D:04:70:D5:25:B1:A7:91:28:0B:51:8C:DD:20:59:30"],
    },
}]
PUBLIC_PATHS = {"/.well-known/assetlinks.json"}


def web_password() -> str | None:
    value = os.environ.get("NOKNOK_WEB_PASSWORD") or (PASSWORD_FILE.read_text().strip() if PASSWORD_FILE.exists() else "")
    return value or None


@web.middleware
async def protect(request: web.Request, handler):
    """Lo que entra por el túnel (trae Cf-Connecting-Ip) pide Basic Auth; desde la Mac (localhost o adb reverse) no.

    La web firma userTokens con la llave del cliente: abierta a internet, cualquiera podría operar sobre sus usuarios.
    """
    if "Cf-Connecting-Ip" not in request.headers and request.remote in ("127.0.0.1", "::1"):
        return await handler(request)
    if request.path in PUBLIC_PATHS:   # Android y Google lo descargan sin credenciales
        return await handler(request)
    password = web_password()
    auth = request.headers.get("Authorization", "")
    if password and auth.startswith("Basic "):
        try:
            _, _, given = base64.b64decode(auth[6:]).decode().partition(":")
        except ValueError:
            given = ""
        if secrets.compare_digest(given, password):
            return await handler(request)
    log(f"acceso negado desde {request.headers.get('Cf-Connecting-Ip', request.remote)} a {request.path}")
    return web.Response(status=401, text="Se requiere la contraseña de la web de prueba",
                        headers={"WWW-Authenticate": 'Basic realm="Nok Nok web de prueba", charset="UTF-8"'})


def log(texto: str) -> None:
    print(f"{time.strftime('%H:%M:%S')} [web] {texto}", flush=True)


def b64u(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def b64u_dec(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def client_key():
    if not KEY_FILE.exists():
        return None
    return serialization.load_pem_private_key(KEY_FILE.read_bytes(), password=None)


def user_token(email: str, ext: str | None = None) -> str:
    """userToken del backend del cliente: ES256, 4 minutos, un solo uso (jti nuevo)."""
    key = client_key()
    if key is None:
        raise web.HTTPPreconditionFailed(text=json.dumps({"code": "SIN-LLAVE", "message": f"Falta la llave del cliente en {KEY_FILE}"}),
                                         content_type="application/json")
    now = int(time.time())
    payload = {"iss": CLIENT_ID, "aud": "noknok", "sub": email, "iat": now, "nbf": now, "exp": now + 240, "jti": secrets.token_hex(16)}
    if ext:
        payload["ext"] = ext
    header = {"alg": "ES256", "typ": "JWT", "kid": KID}
    signing_input = f"{b64u(json.dumps(header).encode())}.{b64u(json.dumps(payload).encode())}"
    r, s = decode_dss_signature(key.sign(signing_input.encode(), ec.ECDSA(hashes.SHA256())))
    return f"{signing_input}.{b64u(r.to_bytes(32, 'big') + s.to_bytes(32, 'big'))}"


async def verify_result(http: aiohttp.ClientSession, token: str) -> dict:
    """Lo que hace el backend del cliente con el resultado: firma con el JWKS, iss, aud y exp."""
    try:
        header_b64, payload_b64, sig_b64 = token.split(".")
        header = json.loads(b64u_dec(header_b64))
        claims = json.loads(b64u_dec(payload_b64))
        async with http.get(f"{API}/v1/.well-known/jwks.json") as r:
            jwks = await r.json()
        jwk = next((k for k in jwks["keys"] if k["kid"] == header.get("kid")), None)
        if jwk is None:
            return {"valid": False, "reason": "kid desconocido", "claims": claims}
        pub = ec.EllipticCurvePublicNumbers(int.from_bytes(b64u_dec(jwk["x"]), "big"), int.from_bytes(b64u_dec(jwk["y"]), "big"),
                                            ec.SECP256R1()).public_key()
        raw = b64u_dec(sig_b64)
        pub.verify(encode_dss_signature(int.from_bytes(raw[:32], "big"), int.from_bytes(raw[32:], "big")),
                   f"{header_b64}.{payload_b64}".encode(), ec.ECDSA(hashes.SHA256()))
        problems = []
        if claims.get("iss") != "noknok":
            problems.append("iss")
        if claims.get("aud") != CLIENT_ID:
            problems.append("aud")
        if claims.get("exp", 0) < time.time():
            problems.append("exp")
        return {"valid": not problems, "reason": ", ".join(problems) or "firma, iss, aud y exp correctos", "claims": claims}
    except Exception as e:  # noqa: BLE001 - es una herramienta de prueba: se muestra el motivo
        return {"valid": False, "reason": f"{type(e).__name__}: {e}"}


async def forward(r: aiohttp.ClientResponse, http: aiohttp.ClientSession) -> web.Response:
    """Regresa al navegador el status y el cuerpo de Nok Nok; si trae `result`, lo valida."""
    text = await r.text()
    log(f"{r.method} {r.url.path} -> {r.status}")
    try:
        body = json.loads(text) if text else None
    except ValueError:
        body = text
    out = {"ok": r.ok, "status": r.status, "body": body}
    if isinstance(body, dict) and body.get("result"):
        out["resultCheck"] = await verify_result(http, body["result"])
    return web.json_response(out)


def headers(origin: bool = True) -> dict:
    h = {"X-NokNok-Client": CLIENT_ID}
    if origin:
        h["Origin"] = ORIGIN
    return h


# ── Rutas ──────────────────────────────────────────────────────────────────

async def asset_links(_request: web.Request) -> web.Response:
    return web.json_response(ASSET_LINKS, headers={"Cache-Control": "public, max-age=300"})


async def index(_request: web.Request) -> web.FileResponse:
    return web.FileResponse(DIR / "static" / "index.html")


async def config(_request: web.Request) -> web.Response:
    return web.json_response({"api": API, "clientId": CLIENT_ID, "origin": ORIGIN, "kid": KID,
                              "hasKey": KEY_FILE.exists(), "keyFile": str(KEY_FILE)})


async def token(request: web.Request) -> web.Response:
    """La app demo (modo B) pide aquí su userToken, como lo haría con el backend de su banco."""
    data = await request.json()
    email = (data.get("email") or "").strip()
    if not email:
        return web.json_response({"code": "NN-VALIDATION", "message": "Falta el correo"}, status=400)
    log(f"userToken para {email}")
    return web.json_response({"userToken": user_token(email, data.get("ext"))})


async def login_device(request: web.Request) -> web.Response:
    """HU-F3/F4: la web pide la aprobación del celular. El nonce lo emite el backend y se revisa en el resultado."""
    data = await request.json()
    nonce = "web-" + secrets.token_hex(12)
    body = {"email": data.get("email", ""), "channel": data.get("channel", "QR"), "nonce": nonce}
    async with request.app["http"].post(f"{API}/v1/login/device", json=body, headers=headers()) as r:
        resp = await forward(r, request.app["http"])
    payload = json.loads(resp.body)
    payload["nonce"] = nonce
    return web.json_response(payload)


async def passkey_register_options(request: web.Request) -> web.Response:
    """HU-F1 en el navegador: el backend firma el userToken y pide las opciones; el navegador crea la credencial."""
    data = await request.json()
    body = {"userToken": user_token(data.get("email", "")), "type": data.get("type", "PASSKEY")}
    async with request.app["http"].post(f"{API}/v1/register/options", json=body, headers=headers()) as r:
        return await forward(r, request.app["http"])


async def passkey_login_options(request: web.Request) -> web.Response:
    """HU-C1 en el navegador: sin userToken; el nonce lo emite el backend y regresa dentro del resultado LOGIN."""
    data = await request.json()
    nonce = "web-" + secrets.token_hex(12)
    body = {"email": data.get("email", ""), "type": data.get("type", "PASSKEY"), "nonce": nonce}
    async with request.app["http"].post(f"{API}/v1/login/options", json=body, headers=headers()) as r:
        resp = await forward(r, request.app["http"])
    payload = json.loads(resp.body)
    payload["nonce"] = nonce
    return web.json_response(payload)


async def passkey_verify(request: web.Request) -> web.Response:
    """`credential.toJSON()` del navegador → register/verify o login/verify; el resultado se valida con el JWKS."""
    data = await request.json()
    path = "/v1/register/verify" if request.match_info["kind"] == "register" else "/v1/login/verify"
    body = {"requestId": data.get("requestId", ""), "credential": data.get("credential")}
    async with request.app["http"].post(f"{API}{path}", json=body, headers=headers()) as r:
        return await forward(r, request.app["http"])


async def link(request: web.Request) -> web.Response:
    """HU-M1 modo A: QR de vínculo para la app authenticator (solo con mobile_mode = AUTHENTICATOR)."""
    data = await request.json()
    body = {"userToken": user_token(data.get("email", ""))}
    async with request.app["http"].post(f"{API}/v1/devices/link", json=body, headers=headers()) as r:
        return await forward(r, request.app["http"])


async def cancel(request: web.Request) -> web.Response:
    data = await request.json()
    kind, rid = data.get("kind"), data.get("id", "")
    path = f"/v1/devices/link/{rid}/cancel" if kind == "link" else f"/v1/auth/requests/{rid}/cancel"
    async with request.app["http"].post(f"{API}{path}", json={"ticket": data.get("ticket", "")}, headers=headers()) as r:
        return await forward(r, request.app["http"])


async def credentials(request: web.Request) -> web.Response:
    email = request.query.get("email", "")
    h = headers() | {"Authorization": f"Bearer {user_token(email)}"}
    async with request.app["http"].get(f"{API}/v1/credentials", headers=h) as r:
        return await forward(r, request.app["http"])


async def remove_credential(request: web.Request) -> web.Response:
    email, cid = request.query.get("email", ""), request.match_info["id"]
    h = headers() | {"Authorization": f"Bearer {user_token(email)}"}
    async with request.app["http"].delete(f"{API}/v1/credentials/{cid}", headers=h) as r:
        return await forward(r, request.app["http"])


async def delete_user(request: web.Request) -> web.Response:
    email = request.query.get("email", "")
    h = headers() | {"Authorization": f"Bearer {user_token(email)}"}
    async with request.app["http"].delete(f"{API}/v1/user", headers=h) as r:
        return await forward(r, request.app["http"])


async def events(request: web.Request) -> web.StreamResponse:
    """SSE con los mensajes del socket /v1/events (PENDING, SCANNED, APPROVED, LINKED, REJECTED, EXPIRED, …)."""
    ticket = request.query.get("ticket", "")
    sse = web.StreamResponse(headers={"Content-Type": "text/event-stream", "Cache-Control": "no-cache"})
    await sse.prepare(request)
    http: aiohttp.ClientSession = request.app["http"]

    async def send(message: dict) -> None:
        if message.get("result"):
            message["resultCheck"] = await verify_result(http, message["result"])
        log(f"socket {json.dumps({k: v for k, v in message.items() if k != 'result'}, ensure_ascii=False)[:200]}")
        await sse.write(f"data: {json.dumps(message, ensure_ascii=False)}\n\n".encode())

    ws_url = API.replace("http", "ws", 1) + f"/v1/events?ticket={ticket}"
    try:
        async with http.ws_connect(ws_url, origin=ORIGIN, heartbeat=30) as ws:
            async for msg in ws:
                if msg.type == aiohttp.WSMsgType.TEXT:
                    try:
                        await send(json.loads(msg.data))
                    except ValueError:
                        await send({"type": "raw", "data": msg.data})
                elif msg.type == aiohttp.WSMsgType.ERROR:
                    break
            await send({"type": "closed", "code": ws.close_code})
    except aiohttp.WSServerHandshakeError as e:
        await send({"type": "closed", "code": e.status, "reason": e.message})
    except aiohttp.ClientError as e:
        await send({"type": "closed", "code": None, "reason": str(e)})
    except (ConnectionResetError, asyncio.CancelledError):
        raise
    return sse


async def start_http(app: web.Application):
    app["http"] = aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=None, sock_connect=15))
    yield
    await app["http"].close()


def create_app() -> web.Application:
    app = web.Application(middlewares=[protect])
    app.cleanup_ctx.append(start_http)
    app.router.add_get("/", index)
    app.router.add_get("/.well-known/assetlinks.json", asset_links)
    app.router.add_get("/api/config", config)
    app.router.add_post("/api/token", token)
    app.router.add_post("/api/login-device", login_device)
    app.router.add_post("/api/link", link)
    app.router.add_post("/api/passkey/register/options", passkey_register_options)
    app.router.add_post("/api/passkey/login/options", passkey_login_options)
    app.router.add_post("/api/passkey/{kind:register|login}/verify", passkey_verify)
    app.router.add_post("/api/cancel", cancel)
    app.router.add_get("/api/credentials", credentials)
    app.router.add_delete("/api/credentials/{id}", remove_credential)
    app.router.add_delete("/api/user", delete_user)
    app.router.add_get("/api/events", events)
    return app


if __name__ == "__main__":
    print(f"Nok Nok v1 · web de prueba en http://127.0.0.1:{PUERTO}  (API {API}, cliente {CLIENT_ID[:8]}…, "
          f"llave {'OK' if KEY_FILE.exists() else 'FALTA'}, túnel {'con contraseña' if web_password() else 'CERRADO (sin contraseña)'})")
    web.run_app(create_app(), host=HOST, port=PUERTO, print=None)
