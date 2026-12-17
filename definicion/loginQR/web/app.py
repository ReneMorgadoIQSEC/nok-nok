"""Web de pruebas Nok Nok: genera el QR de enlace de dispositivo y escucha el WebSocket.

El socket del backend solo acepta los orígenes web dados de alta, así que este servidor
se conecta por su lado (con ese Origin) y le reenvía los mensajes al navegador por SSE.
"""
import asyncio
import json
import os
import time
from pathlib import Path
from urllib.parse import quote, urlencode

import aiohttp
from aiohttp import web

API = os.environ.get("NOKNOK_API", "https://investigacion.iqsec.com.mx:8013")
SOCKET = os.environ.get("NOKNOK_SOCKET", "wss://investigacion.iqsec.com.mx:8016/ws/device-link")
ORIGIN = os.environ.get("NOKNOK_ORIGIN", "https://investigacion.iqsec.com.mx")
HOST = os.environ.get("HOST", "127.0.0.1")
PUERTO = int(os.environ.get("PUERTO", "8080"))
STATIC = Path(__file__).parent / "static"


def log(texto: str) -> None:
    print(f"{time.strftime('%H:%M:%S')} [web] {texto}", flush=True)


async def respuesta(r: aiohttp.ClientResponse) -> web.Response:
    """Regresa al navegador el status y el cuerpo del backend (JSON o texto plano)."""
    texto = await r.text()
    log(f"{r.method} {r.url.path} -> {r.status}")
    try:
        cuerpo = json.loads(texto)
    except ValueError:
        cuerpo = texto
    return web.json_response({"ok": r.ok, "status": r.status, "body": cuerpo})


async def index(_request: web.Request) -> web.FileResponse:
    return web.FileResponse(STATIC / "index.html")


async def identidad(request: web.Request) -> web.Response:
    email = request.query.get("email", "").strip()
    if not email:
        return web.json_response({"ok": False, "status": 400, "body": "Falta el correo"})
    url = f"{API}/UserRegistration/GetIdentityIdByEmail/{quote(email)}"
    async with request.app["http"].get(url) as r:
        return await respuesta(r)


async def generar_qr(request: web.Request) -> web.Response:
    datos = await request.json()
    async with request.app["http"].post(f"{API}/DeviceLink/LinkQr", json={"identityId": datos.get("identityId", "")}) as r:
        return await respuesta(r)


async def eventos(request: web.Request) -> web.StreamResponse:
    """SSE con los mensajes del socket: LISTENING, LINKED, EXPIRED, CANCELED y el cierre."""
    params = {"sessionId": request.query.get("sessionId", ""), "identityId": request.query.get("identityId", "")}
    sse = web.StreamResponse(headers={"Content-Type": "text/event-stream", "Cache-Control": "no-cache"})
    await sse.prepare(request)

    async def enviar(mensaje: dict) -> None:
        log(f"socket {params['sessionId'][:8]}… {json.dumps(mensaje, ensure_ascii=False)}")
        await sse.write(f"data: {json.dumps(mensaje, ensure_ascii=False)}\n\n".encode())

    try:
        async with request.app["http"].ws_connect(f"{SOCKET}?{urlencode(params)}", origin=ORIGIN, heartbeat=30) as ws:
            async for msg in ws:
                if msg.type == aiohttp.WSMsgType.TEXT:
                    try:
                        await enviar(json.loads(msg.data))
                    except ValueError:
                        await enviar({"type": "raw", "data": msg.data})
                elif msg.type == aiohttp.WSMsgType.ERROR:
                    break
            await enviar({"type": "closed", "code": ws.close_code})
    except aiohttp.WSServerHandshakeError as e:
        await enviar({"type": "closed", "code": e.status, "reason": e.message})
    except aiohttp.ClientError as e:
        await enviar({"type": "closed", "code": None, "reason": str(e)})
    except (ConnectionResetError, asyncio.CancelledError):
        # El navegador cerró la página: al salir del with se cierra también el socket
        raise
    return sse


async def iniciar_http(app: web.Application):
    app["http"] = aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=None, sock_connect=15))
    yield
    await app["http"].close()


def crear_app() -> web.Application:
    app = web.Application()
    app.cleanup_ctx.append(iniciar_http)
    app.router.add_get("/", index)
    app.router.add_get("/api/identidad", identidad)
    app.router.add_post("/api/qr", generar_qr)
    app.router.add_get("/api/eventos", eventos)
    return app


if __name__ == "__main__":
    print(f"Nok Nok · web de pruebas en http://{HOST}:{PUERTO}  (API {API})")
    web.run_app(crear_app(), host=HOST, port=PUERTO, print=None)
