# Revisión de alineación antes de codificar · 14/12/2026

**Veredicto:** la definición v3.0 está alineada y las HU sirven como contrato. El OpenAPI sale del Swagger que genere Eduardo.

## Antes de codificar
- Renovar el certificado **Distribution de Apple** antes del **18/12/2026**.
- (Opcional) Decidir los nombres de los paquetes de los SDK antes de publicar el primero: los repos se llaman `sdk_fido2bank_*` y Fido2Bank es el cliente simulado A.

## Correcciones aplicadas (14/12)
1. HU-C4: `push_ttl` de 60 a 180 s (DEC-05); `qr_ttl` y `link_ttl`, de 30 a 180 s.
2. HU-M1: el QR de vínculo usa `link_ttl` (120 s base), no "2 min" fijos.
3. `clientes_simulados.md`: B con `mobile_mode` = ninguno y sin push; `mobile_mode` solo decide el celular aprobador.
4. `hu/README.md`: se quitó "modo RP" de la entidad `client` (siempre es el dominio del cliente, DEC-22).
5. DEC-01, superada por DEC-22 · DEC-14, retirada · DEC-11, solo para el prototipo · DEC-03, para después.
6. `analisis_producto.md`: `list`, `remove` y `deleteUser` del SDK móvil pasan a la fase 2; el encabezado dice DEC-01 a DEC-36.
7. HU-C3: las mismas funciones en los SDK móviles, para el cliente B.
8. Plan H2: los archivos de asociación los sirve René (`demo-a`, `demo-b`); Eduardo registra las apps en el panel.
9. "la panel de control" → "el panel de control".

## Aclaración
La baja de un usuario no necesita navegador: el backend del cliente firma un `userToken` y llama `DELETE /v1/user` directamente.

## Notas para Eduardo (fase 2, no bloquean)
- **T1:** la llave del celular pide biometría en cada uso, pero `setPushToken` ocurre en segundo plano, donde no se puede pedir.
- **T2:** en iOS, App Attest no atestigua la llave del Secure Enclave; hay que ligarlas.
- **T3:** "solo apps registradas del cliente" solo se puede comprobar con atestación.
- **T4:** la push por el canal del cliente obliga a guardar su credencial de Firebase o APNs.
