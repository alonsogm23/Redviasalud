# Lanzamiento comercial de Redvia Salud

La aplicación Next.js recibe los formularios y usa el CRM ya existente en Supabase. Con `REDVIA_ADVANCED_PORTAL=false` (valor predeterminado) el público puede consultar el sitio y enviar solicitudes sin abrir una cuenta. El registro, las oportunidades y los portales externos quedan fuera del lanzamiento. El diagrama se conserva como ejemplo del proceso comercial.

## Trabajo diario

| Entrada | Destino del equipo | Qué revisar |
| --- | --- | --- |
| `/interes/centro` y `/interes/especialista` | `/portal` y `/portal/crm` | Ficha, historial de solicitudes, consentimiento, datos comerciales y estado del aviso |
| `/contacto` | `/portal/contactos` | Mensaje nuevo, contactado o resuelto. Si corresponde a una negociación, crea una ficha comercial con autorización |
| Alta manual o importación | `/portal/crm` | Fuente y fecha de obtención. Las fichas existentes conservan sus negociaciones |
| Notificaciones | `/portal/notificaciones` | Cambios y recordatorios. Cada integrante decide en Mi cuenta si recibe avisos por correo |

- En el resumen se cuentan fichas de centros y especialistas, contactos nuevos, negociaciones, activos, mensajes nuevos, solicitudes web acumuladas y seguimientos pendientes hasta hoy en Chile. Una ficha puede recibir varias solicitudes. Los reenvíos idénticos dentro de siete días se deduplican.
- En el directorio, combina tipo, región, especialidad, prioridad, etapa, relación y búsqueda. Asigna un responsable, registra reuniones, llamadas, correos o notas y agrega una fecha para el seguimiento. Marca la actividad completada al resolverla.
- Cada ficha admite un arancel por consulta en CLP y la comisión de Redvia en porcentaje. Un campo vacío significa pendiente de definir. Los cambios de etapa e importes quedan en el historial. No se generan cobros ni facturas. Si otra persona modifica la ficha, actualiza la página y revisa sus cambios.
- Para importar usa [este ejemplo ficticio](contactos-ejemplo.csv). CSV UTF-8 con coma o punto y coma, o primera hoja de XLSX. Máximo 1 MiB y 500 filas de datos. Son obligatorias las columnas `tipo,nombre,correo,fuente,fecha`. Usa centro o especialista y fecha AAAA-MM-DD. Las columnas `region,especialidad,prioridad` son opcionales. Se admite código o nombre del catálogo y prioridad alta, normal o baja. Agrega especialidades adicionales desde la ficha. Solo administración puede exportar la selección (hasta 5.000 filas).
- Registra únicamente contactos comerciales con origen autorizado. No solicites ni importes pacientes, antecedentes clínicos o documentos asistenciales. El texto libre puede contener información enviada por error. Restringe el acceso y gestiona su eliminación según el procedimiento de privacidad, sin copiarla a notas ni correos.

## Configuración de producción pendiente

1. **Infraestructura.** Elige un servicio Node.js 24 con HTTPS y tareas programadas. Usa una base Supabase exclusiva para producción. Si ya hay datos, respáldalos y prueba la restauración. Desde una copia autorizada del repositorio ejecuta `npm ci`, `npx supabase link --project-ref <referencia>`, `npx supabase db push --dry-run` y, tras verificar el destino, `npx supabase db push`. No uses `db:reset` en producción. La migración amplía el CRM conservando fichas e historial y restringe el listado de oportunidades al servidor.
2. **Dominio.** Confirma la titularidad o registra redviasalud.cl en [NIC Chile](https://www.nic.cl/). Añade el dominio raíz y www al alojamiento. Copia exactamente los registros de verificación, A/AAAA o ALIAS del raíz y CNAME de www que indique el proveedor. Preserva los registros de correo. Emite certificados para ambos nombres y redirige www y HTTP a `https://redviasalud.cl` conservando rutas y consultas. Evita caché compartida para autenticación, portal y API.
3. **Supabase Auth.** Desactiva el alta pública de usuarios y las identidades anónimas. Habilita correo y contraseña de 12 o más caracteres y TOTP. Define Site URL como `https://redviasalud.cl` y autoriza el retorno exacto `https://redviasalud.cl/auth/confirm`. Configura SMTP y la [plantilla de recuperación](../supabase/templates/recovery.html). Revisa las cuentas preexistentes y revoca accesos externos que ya no correspondan.
4. **Protección y correo.** Registra el dominio canónico en Cloudflare Turnstile y configura también el secreto en Supabase Auth. Verifica el dominio remitente en Resend con los registros SPF y DKIM que indique. Define una política DMARC y un buzón comercial que reciba las alertas. Comprueba el remitente y las cuotas de SMTP.
5. **Entorno y compilación.** Usa [la plantilla](../.env.example) en el gestor de secretos del alojamiento. Configura los valores públicos antes de compilar. Conserva los secretos exclusivamente en el servidor. No copies credenciales locales, de CI ni de producción en Git o en GitHub Pages.

| Claves | Valor |
| --- | --- |
| `REDVIA_ENV`, `REDVIA_ADVANCED_PORTAL`, `REDVIA_SITE_URL` | `production`, `false`, `https://redviasalud.cl` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Origen HTTPS sin barra final y clave publicable |
| `SUPABASE_SECRET_KEY` | Clave de servidor del mismo proyecto |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Par de producción del widget |
| `RESEND_API_KEY`, `REDVIA_MAIL_FROM`, `REDVIA_LEADS_TO` | Clave, dirección simple verificada y buzón del equipo |
| `CRON_SECRET` | Secreto aleatorio independiente, por ejemplo el resultado de `openssl rand -hex 32` |

Con estas variables cargadas ejecuta `node scripts/verificar-lanzamiento.mjs`, `npm run build` y `npm start` (o el despliegue Next.js equivalente). El verificador revisa la configuración local sin acceder a proveedores. En un VPS, coloca el proceso detrás de un proxy HTTPS y restringe el puerto 3000 al servidor.

Programa cada cinco minutos un GET a `/api/cron/notificaciones` con cabecera `Authorization: Bearer <CRON_SECRET>`. Vercel utiliza [vercel.json](../vercel.json). En otro alojamiento configura una sola tarea con el mismo secreto. Supervisa respuestas distintas de 200, envíos diferidos y `leadMailConfigured`. La solicitud queda guardada aunque falle el correo. Los avisos de interés incluyen un enlace privado, sin el contenido de la solicitud. Tras ocho intentos fallidos administración puede reintentar desde la ficha.

## Alta del equipo

Un operador con acceso al servidor verifica por un canal independiente el correo, identidad y aceptación de términos de cada integrante. Para una cuenta nueva, carga temporalmente `REDVIA_TEAM_EMAIL`, `REDVIA_TEAM_NAME` y `REDVIA_TEAM_TERMS_ACCEPTED=2026-12-08` junto con las claves del proyecto correcto y ejecuta `node scripts/crear-cuenta-interna.mjs --correo-verificado`. La utilidad marca el correo como confirmado, genera una contraseña aleatoria que no se muestra y devuelve un UUID sin privilegios internos. No envía mensajes ni modifica cuentas existentes. Retira las tres variables temporales.

Verifica el UUID y el correo en Supabase Auth. El operador asigna `admin` a quien administrará el sistema o `commercial` para seguimiento ordinario. Las cuentas preexistentes requieren la misma comprobación. En el editor SQL, reemplaza ambos marcadores y confirma que se devolvió una sola fila.

```sql
update public.profiles p set role = 'admin'
from auth.users u
where p.id = u.id and p.id = '<UUID>'::uuid
  and lower(u.email) = lower('<CORREO VERIFICADO>')
  and u.email_confirmed_at is not null
returning p.id, p.role;
```

El integrante usa `/recuperar` para crear su contraseña personal. Luego entra en `/ingresar` y configura la aplicación de autenticación. El CRM requiere rol interno y sesión con segundo factor. Para retirar permisos, quita el rol interno, bloquea la cuenta en Auth y revoca las sesiones. Mantén un segundo administrador autorizado para contingencias.

## Prueba de apertura

- Antes de recibir datos reales, confirma el responsable de privacidad, canal de derechos, conservación, respaldos y tratamiento de solicitudes de eliminación. Revisa también los textos publicados en `content_pages`, que pueden prevalecer sobre el contenido del repositorio.
- Envía una solicitud ficticia de cada tipo desde el dominio final. Verifica ambas fichas, el mensaje general, los avisos, el correo, un cambio de condiciones y un seguimiento. Comprueba recuperación y TOTP, la denegación de acceso sin sesión y el bloqueo de registro y oportunidades. Elimina las pruebas según el procedimiento interno.
- GitHub Pages permanece como copia estática de revisión. Tras comprobar el sitio real, con Next.js ejecutándose localmente en 3100, regenera la copia con `REDVIA_LIVE_APP_URL=https://redviasalud.cl node scripts/exportar-vista-publica.mjs` y publica `docs/index.html`. Los accesos llevarán a los formularios HTTPS y desaparecerá la barra de revisión. No apuntes el dominio comercial a Pages.
- En caso de fallo revierte el despliegue a la última compilación comercial validada o usa una página de mantenimiento. Conserva la base y los envíos pendientes. Prueba los módulos futuros con `REDVIA_ADVANCED_PORTAL=true` en un entorno separado con registro habilitado y una nueva compilación.

## Presupuesto orientativo

Importes estimados para bajo tráfico, sujetos a tarifas, impuestos y cuotas del proveedor. No se contrata ningún servicio desde este repositorio.

| Concepto | Estimación |
| --- | --- |
| Dominio .cl | Aproximadamente CLP 10.000 al año. Confirmar en NIC Chile |
| Alojamiento Node.js con cron | VPS pequeño desde USD 6–12 al mes más administración, o [Vercel Pro](https://vercel.com/pricing) desde unos USD 20 al mes por usuario de pago |
| [Supabase](https://supabase.com/pricing) | USD 0 dentro del nivel gratuito. Presupuestar unos USD 25 al mes para Pro si se necesitan respaldos gestionados y continuidad |
| [Turnstile](https://www.cloudflare.com/products/turnstile/) y [Resend](https://resend.com/pricing) | USD 0 dentro de las cuotas gratuitas |
| CRM y tareas programadas propias | Sin licencia adicional |

Con un VPS y cuotas gratuitas, el costo de infraestructura estimado parte de USD 6–12 mensuales más dominio. Con Vercel Pro y Supabase Pro, toma como referencia USD 45 mensuales más dominio. Considera aparte buzón corporativo, copias externas, soporte y excesos de consumo. Confirma los límites y la política de pausa del plan de base de datos antes de usarlo con solicitudes reales.
