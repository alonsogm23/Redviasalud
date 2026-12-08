# Rediseño del sitio público de Redvia Salud

[Descargar la vista HTML navegable de solo lectura](index.html)

En GitHub, abre `index.html`, selecciona **Download raw file** y abre el archivo descargado en tu navegador.

## Portada antes y después

La portada usa los logotipos oficiales y un diagrama que muestra cómo Redvia conecta centros médicos y especialistas. Las fotografías ilustran ambos recorridos.

![La portada anterior usaba una fotografía única. El rediseño muestra dos perfiles conectados por Redvia junto al mensaje y las dos acciones.](revision-publica/inicio-antes-despues-escritorio.webp)

![Comparación móvil de la portada con los dos recorridos visibles antes del diagrama.](revision-publica/inicio-antes-despues-movil.webp)

## Capturas y comparaciones

Las capturas completas provienen de Next.js. Las comparaciones muestran la primera pantalla a 1440 × 1000 y 390 × 844 píxeles, con la rama de identidad visual como referencia (`6d21527`).

| Página | Escritorio | Móvil | Antes y después |
| --- | --- | --- | --- |
| Inicio | [Captura](revision-publica/inicio-escritorio.webp) | [Captura](revision-publica/inicio-movil.webp) | [Escritorio](revision-publica/inicio-antes-despues-escritorio.webp) · [Móvil](revision-publica/inicio-antes-despues-movil.webp) |
| Cómo funciona | [Captura](revision-publica/como-funciona-escritorio.webp) | [Captura](revision-publica/como-funciona-movil.webp) | [Escritorio](revision-publica/como-funciona-antes-despues-escritorio.webp) · [Móvil](revision-publica/como-funciona-antes-despues-movil.webp) |
| Centros médicos | [Captura](revision-publica/centros-medicos-escritorio.webp) | [Captura](revision-publica/centros-medicos-movil.webp) | [Escritorio](revision-publica/centros-medicos-antes-despues-escritorio.webp) · [Móvil](revision-publica/centros-medicos-antes-despues-movil.webp) |
| Profesionales | [Captura](revision-publica/profesionales-escritorio.webp) | [Captura](revision-publica/profesionales-movil.webp) | [Escritorio](revision-publica/profesionales-antes-despues-escritorio.webp) · [Móvil](revision-publica/profesionales-antes-despues-movil.webp) |

## Regenerar la vista HTML

Inicia la aplicación local en el puerto `3100` y ejecuta el generador desde el repositorio. Usa un entorno local para revisión. El generador captura las rutas públicas y reutiliza las pantallas de portal guardadas en `docs/index.html`.

```sh
npm run build
npm run start -- --port 3100
```

En otra terminal, con Chromium de Playwright instalado, ejecuta el generador.

```sh
node scripts/exportar-vista-publica.mjs
```

Para usar Chromium del sistema, indica su ruta con `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. La vista integra sus imágenes, estilos y fuentes. Los formularios de cuenta y contacto requieren la aplicación conectada.
