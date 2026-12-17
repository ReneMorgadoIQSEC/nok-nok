# Llaves físicas FIDO2 · propuesta de compra

> 11/12/2026 · Para probar HU-F1/C1 (llave física) en web y en móvil con los clientes simulados. Precios de amazon.com.mx consultados el 11/12/2026: **cambian seguido, hay que confirmarlos al hacer la orden.**

## Qué necesitamos cubrir
| Caso de prueba | Qué exige de la llave |
|---|---|
| Web en Mac / PC con USB-C | USB-C |
| Web en PC con USB-A | USB-A |
| Android e iPhone (app del cliente y navegador) | **NFC** (o USB-C en Android) |
| PIN de la llave (`userVerification: required`) | FIDO2 con PIN (todas las de la lista) |
| Nombre por modelo (AAGUID) y lista de modelos permitidos (atestación) | **Al menos dos fabricantes** distintos |
| Varias llaves por usuario (principal y respaldo) | Al menos dos llaves por persona que prueba |

## Recomendación
| # | Modelo | Conexión | Por qué | Precio aprox. (MXN) | Cantidad |
|---|---|---|---|---|---|
| 1 | **Yubico Security Key C NFC** | USB-C + NFC | Solo FIDO2/U2F (es lo que usamos), la más barata de Yubico; sirve en Mac, Android y iPhone | ~$590–745 c/u | **2** |
| 2 | **Yubico Security Key NFC** | USB-A + NFC | Para PCs con USB-A; NFC para celular | ~$560 | **1** |
| 3 | **YubiKey 5C NFC** | USB-C + NFC | El modelo más usado en empresas; más espacio para passkeys y más protocolos (PIV, OpenPGP, OATH) por si se necesitan después | ~$1,080–1,260 | **1** |
| 4 | **Google Titan Security Key** USB-C/NFC | USB-C + NFC | Segundo fabricante: prueba el nombre por AAGUID y la lista de modelos permitidos | ~US$35 en Google Store; precio en Amazon MX por confirmar | **1** |

**Total aproximado: ~$3,500–4,000 MXN** por 5 llaves.

Opcional, si se quiere probar una llave con huella en lugar de PIN: **Feitian BioPass** (FIDO2 con lector de huella). No encontré su precio en Amazon México; hay que buscarlo directamente.

## Revisión en Amazon México (14/12/2026)
Datos tomados de los resultados de búsqueda de amazon.com.mx; Amazon no deja leer las fichas de forma automática (responde 503), así que **precio y vendedor se confirman al abrir cada ficha**.

**Vendedor confirmado** (Vendido por Yubico Inc., enviado desde Amazon):
| Modelo | ASIN | Precio visto (MXN) | Nota |
|---|---|---|---|
| Yubico Security Key C NFC (USB-C + NFC) | [B0BVNRXFHT](https://www.amazon.com.mx/dp/B0BVNRXFHT) | $586.48 | 4.4★, ~2,900 reseñas |
| Yubico Security Key NFC (USB-A + NFC) | [B0BVNPWPCN](https://www.amazon.com.mx/dp/B0BVNPWPCN) | $560.70 | Hay ofertas de terceros a ~$1,748: no tomarlas |
| YubiKey 5C NFC (USB-C + NFC) | [B08DHL1YDL](https://www.amazon.com.mx/dp/B08DHL1YDL) | $1,260.38 (incluye $183 de importación) | Hay 5 ofertas de terceros (p. ej. Shieldcase): no tomarlas |

**Opciones adicionales (segundo fabricante, sustituyen a la Titan):** la Google Titan oficial **no se vende en Amazon México**; la "FeiTian Titan K9T" ([B0854RT5PL](https://www.amazon.com.mx/dp/B0854RT5PL)) no es la de Google y tiene 7 reseñas, así que no se recomienda.
| Modelo | ASIN | Precio visto (MXN) | Para qué | Vendedor |
|---|---|---|---|---|
| **Feitian ePass K40** (USB-C + NFC, FIDO2) | [B089ZYVCV6](https://www.amazon.com.mx/dp/B089ZYVCV6) | $468–834 | Segundo fabricante (otro AAGUID) para probar nombre por modelo y lista de permitidos. Feitian es fabricante con certificación FIDO | Por confirmar; aceptar solo FEITIAN o Amazon |
| Feitian ePass K9 (USB-A + NFC, FIDO2) | [B01M1R5LRD](https://www.amazon.com.mx/dp/B01M1R5LRD) | por confirmar | Lo mismo, para PC con USB-A | Por confirmar |
| Thales SafeNet eToken FIDO (USB-C) | [B0CVSH3FBG](https://www.amazon.com.mx/dp/B0CVSH3FBG) | por confirmar | Tercer fabricante, de uso empresarial (bancos). Sin NFC | Por confirmar |
| Kensington VeriMark NFC+ (USB-A + NFC, huella) | buscar "kensington verimark" | ~$1,234 | Opcional: llave con huella en lugar de PIN (sustituye a la Feitian BioPass) | Por confirmar |

No recomendadas: **Thetis** (3.8★ en la Pro, vendedor sin confirmar; marca menos conocida) y llaves genéricas sin marca.

## Cómo ubicar un vendedor confiable en Amazon
1. En la ficha, a la derecha del botón **Agregar al carrito**, revisar **"Vendido por"**: debe decir **Yubico Inc.**, **FEITIAN Technologies** (o la tienda oficial de la marca) o **Amazon México**. Si dice otro nombre, no comprar.
2. **"Enviado por" Amazon** (centro de logística de Amazon). Evita que el paquete pase por un intermediario.
3. Dar clic en el nombre del vendedor: la tienda debe ser la de la marca, con calificaciones altas y muchas reseñas.
4. No usar **"Más opciones de compra"** ni "ofertas nuevas" de terceros, aunque sean más baratas o más caras: ahí entran los revendedores.
5. Un aviso de **"vendedor extranjero"** o cargos de importación es normal si vende Yubico Inc. (EUA); no lo es si vende un tercero.
6. Al recibirlas: empaque sellado, probar en [webauthn.io](https://webauthn.io) y revisar que el AAGUID corresponda al modelo (en Yubico, también [yubico.com/genuine](https://www.yubico.com/genuine/)).

## Al comprar
- **Vendedor:** comprar solo cuando el vendedor sea **Yubico** o **Feitian** (o Amazon), con envío desde Amazon. Una llave de seguridad de un revendedor desconocido pudo haber sido manipulada.
- **No comprar** las versiones FIPS (~$2,000; no las necesitamos) ni la YubiKey 5C sin NFC (no sirve con iPhone).
- Al recibirlas: probar cada una en [webauthn.io](https://webauthn.io) y anotar en este archivo a quién se asigna cada llave.

## Fuentes
- Comparativas 2026: [Everykey](https://unlocked.everykey.com/fido2-security-key-comparison/) · [iTechGuides](https://www.itechguides.com/best-fido2-security-keys-for-phishing-resistant-mfa-what-to-buy-and-check/) · [PwdFortress](https://www.pwdfortress.com/en/blog/best-hardware-security-key-comparison-2026) · [Privacy Stronghold](https://privacystronghold.com/best-hardware-security-key/)
- Amazon México: [YubiKey 5C NFC](https://www.amazon.com.mx/Yubico-autenticaci%C3%B3n-dispositivos-compatibles-contrase%C3%B1a/dp/B08DHL1YDL) · [Security Key C NFC](https://www.amazon.com.mx/Yubico-seguridad-factores-conexi%C3%B3n-certificaci%C3%B3n/dp/B0BVNRXFHT) · [Security Key NFC (USB-A)](https://www.amazon.com.mx/Llave-seguridad-NFC-Yubico-negro/dp/B0BVNPWPCN) · [YubiKey 5 NFC (USB-A)](https://www.amazon.com.mx/Yubico-USB-Seguridad-autenticaci%C3%B3n-factores/dp/B07HBD71HL)
- Google: [Titan Security Key](https://store.google.com/product/titan_security_key)
