# Nok Nok · web de pruebas del QR

Página local para probar el enlace de dispositivo con los servicios de QA del backend. Genera el QR con `DeviceLink/LinkQr` y muestra lo que llega por el WebSocket. **No sigue las HU**: usa los servicios que publicó el backend en las tareas de Asana de "Certificación Fido 2".

## Cómo correrla

```bash
cd noknok/loginQR/web
pip install -r requirements.txt   # solo aiohttp
python3 app.py                    # http://127.0.0.1:8080
```

1. Escribe el correo de una cuenta creada desde la app y pulsa **Buscar cuenta** (`GetIdentityIdByEmail`).
2. Pulsa **Generar QR** (`LinkQr`). El QR vence en 120 s; generar otro cancela el anterior.
3. En la app: Home → **Escanear código QR**. Al enlazar, la página muestra `LINKED` con los datos del dispositivo.

## Por qué hay un servidor en medio

El socket (`wss://…:8016/ws/device-link`) solo acepta los orígenes `https://localhost:3443` e `https://investigacion.iqsec.com.mx`. El servidor de Python se conecta con ese `Origin` y le reenvía los mensajes al navegador por SSE (`/api/eventos`). Así la página no necesita HTTPS ni dar de alta otro origen.

## Variables de entorno (opcionales)

| Variable | Valor por defecto |
|---|---|
| `NOKNOK_API` | `https://investigacion.iqsec.com.mx:8013` |
| `NOKNOK_SOCKET` | `wss://investigacion.iqsec.com.mx:8016/ws/device-link` |
| `NOKNOK_ORIGIN` | `https://investigacion.iqsec.com.mx` |
| `HOST` / `PUERTO` | `127.0.0.1` / `8080` |

## Códigos de cierre del socket
`1000` normal (después de LINKED/EXPIRED/CANCELED) · `4404` la sesión no existe o no es de ese identityId · `4409` la sesión ya no está pendiente · `4410` el QR venció antes de abrir el socket · `4001` se abrió otro socket para la misma sesión.
