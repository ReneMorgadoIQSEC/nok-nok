# Nok Nok · desarrollo

Guías para construir el producto. **Qué** debe hacer cada funcionalidad está en las HU (`../product_definition/hu/`); aquí está **cómo** se construye cada pieza.

| Carpeta | Para qué |
|---|---|
| [`API/`](API/README.md) | Resumen del backend `/v1`: endpoints, autenticación, datos, errores, qué se reutiliza del prototipo y notas abiertas |
| [`movil/`](movil/README.md) | Guía del SDK Android, la app Nok Nok Authenticator y las apps de los clientes demo: arquitectura, API pública, flujos, pantallas y orden de trabajo |
| [`web_prueba/`](web_prueba/README.md) | Web de prueba v1 (Python): hace de sitio y backend del cliente para probar los SDK contra QA |
| [`pruebas/`](pruebas/README.md) | Guía de pruebas para el equipo y registro de resultados por fecha |
| [`empaquetado.md`](empaquetado.md) | Cómo se empaquetan el SDK Android (Maven) y el web (npm / script) para un cliente, y cómo probarlo sin publicar |

## Cronología
- **15/12/2026 15:04** · Pruebas de punta a punta, guía de pruebas y revisión del empaquetado (`empaquetado.md`).
- **15/12/2026 13:00** · Web de prueba v1 (`web_prueba/`), app demo del SDK Android y registro de pruebas (`pruebas/`).
- **14/12/2026 12:58** · Se crea la carpeta con el resumen del API y la guía móvil.
