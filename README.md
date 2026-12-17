# Fido2Bank

El navegador no puede llamar directo a `UTILITIES_API_URL` porque ese API no responde con CORS. Este servidor sirve el ejemplo y reenvía cada llamada y el socket del QR. La passkey usa el origen de la página.

```bash
npm install
npm start
```

Copia `.env.example` a `.env`. En local abre `https://localhost:3443` y acepta el certificado.

## Railway

El `Dockerfile` construye el SDK y arranca este servidor en HTTP. Railway termina el TLS. Define estas variables y no definas `TLS_CERT` ni `TLS_KEY`:

- `UTILITIES_API_URL`
- `DEVICE_LINK_SOCKET_URL`

`PORT` lo asigna Railway. El chequeo de salud es `GET /health`.
