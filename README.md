# Redvia Salud

Redvia Salud ayuda a centros médicos a ampliar su oferta por telemedicina con especialistas de otras regiones de Chile. Coordina la búsqueda y las condiciones comerciales, comenzando en la Región de Valparaíso. El repositorio contiene el sitio corporativo, los portales privados y la aplicación interna.

## Vista navegable

![Portada de Redvia Salud en la vista HTML](docs/vista-portada.webp)

[Abrir la vista de revisión en GitHub Pages](https://alonsogm23.github.io/Redviasalud/) · [Descargar el HTML](docs/index.html)

[Comparación tipográfica y capturas del refinamiento editorial](docs/revision-editorial.md)

[Comparar el gráfico de telemedicina y ver las páginas en escritorio y móvil](docs/revision-telemedicina.md)

La rama `rediseno-sitio-publico` incluye [capturas y comparaciones del rediseño](docs/revision-publica.md).

[Revisión anterior del recorrido comercial](docs/revision-flujo-comercial.md)

Para publicar la vista como sitio, configura la rama `main` y la carpeta `/docs` como origen en GitHub Pages. [Configuración de GitHub Pages](https://github.com/alonsogm23/Redviasalud/settings/pages)

La vista de revisión muestra el sitio público. El acceso a los portales y los formularios operativos requiere la aplicación Next.js conectada. Las operaciones que guardan datos se realizan en la aplicación conectada.

## Desarrollo local

El entorno local requiere Node.js 24, npm, Docker y Chromium para las pruebas de navegador.

```sh
npm ci
npm run db:start
npm run db:env
npm run dev
```

La web usa el puerto 3000. Supabase local expone su API en el 54321, Postgres en el 54322 y el buzón de correo de pruebas en el 54324. `db:env` genera `.env.local` con las dos claves de la instancia local y conserva el archivo si ya existe. Para confirmar un registro o recuperar la contraseña, abre el mensaje en Mailpit y sigue el enlace.

En una máquina con proxy Docker, las comunicaciones internas de Supabase deben llegar directamente a los nombres de sus contenedores. Si las comprobaciones de Auth y Storage devuelven un error del proxy, separa la configuración del cliente para este comando sin alterar la del sistema. Esto mantiene el acceso a los registros de imágenes a través de la configuración del daemon. La alternativa siguiente sirve para una instalación con imágenes públicas y daemon local.

```sh
redvia_docker_config="$(mktemp -d)"
printf '%s\n' '{"proxies":{}}' > "$redvia_docker_config/config.json"
DOCKER_CONFIG="$redvia_docker_config" npm run db:start -- --exclude imgproxy
```

Una cuenta registrada queda como centro o profesional. Para habilitar una cuenta de equipo, sigue la guía de [operación y despliegue](docs/operacion.md). El personal de Redvia debe completar la verificación en dos pasos.

## Pruebas

```sh
npm run lint
npm run typecheck
npm run build
npm run test:db
npx playwright install chromium
npm run test:local
```

`npm test` limita la ejecución a la navegación pública y las comprobaciones sin una sesión de prueba. `npm run test:local` también prueba el registro con Mailpit y el circuito completo con tres sesiones de navegador. Las cuentas y operaciones de esa suite son sintéticas y quedan en la base local. Para recrear una base local desechable y aplicar todas las migraciones, usa `npm run db:reset`, que elimina sus datos locales. Puedes usar Chromium instalado con `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

- [Arquitectura y permisos](docs/arquitectura.md)
- [Operación y despliegue](docs/operacion.md)
- [Variables de entorno](.env.example)
