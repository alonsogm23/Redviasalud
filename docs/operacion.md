# Operación y despliegue

Para la primera versión comercial sigue la [guía de lanzamiento](lanzamiento-comercial.md). Esta referencia incluye los módulos avanzados. Mantén desactivados el registro de usuarios y las invitaciones en producción durante la primera fase.

## Entornos

- **Desarrollo** usa Supabase local, datos sintéticos y Mailpit.
- **Pruebas** usa Supabase local desechable en CI. Para pruebas alojadas, crea un proyecto Supabase y un entorno Vercel Preview propios, con claves y dominio de pruebas.
- **Producción** requiere un proyecto Supabase aislado y un servidor Next.js, por ejemplo un proyecto Vercel conectado a GitHub. Configura Node.js 24 y administra las variables por entorno. Usa un plan de Vercel con cron de cinco minutos, o gestiona el programador fuera de Vercel con la misma autorización.

Configura los valores requeridos en Vercel y en Supabase. Los archivos con claves locales se excluyen de Git.

| Variable | Uso |
| --- | --- |
| `REDVIA_ENV`, `REDVIA_SITE_URL` | Identidad del entorno y origen HTTPS canónico. Usa `production` solo en producción. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | API y clave publicable del proyecto correspondiente. |
| `SUPABASE_SECRET_KEY` | Clave de servidor para registrar contactos y procesar la cola. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Claves del widget. El servidor valida el token y su hostname para el formulario de contacto. |
| `RESEND_API_KEY`, `REDVIA_MAIL_FROM` | Credencial y remitente del correo de actividad. Configura además REDVIA_LEADS_TO con el buzón comercial. Verifica el dominio del remitente en Resend. |
| `CRON_SECRET` | Bearer secreto para el programador que llama a `/api/cron/notificaciones`. |
| `SENTRY_DSN` | Proyecto de monitoreo de errores de servidor, opcional en desarrollo. |

## PostgreSQL, Auth y Storage

1. Ejecuta las migraciones en pruebas y comprueba la suite completa. Para proyectos de Supabase alojados, enlaza cada proyecto usando su referencia desde un entorno autorizado y aplica `npx supabase db push`. Revisa el destino antes de aplicar cambios. Las migraciones crean la estructura y el bucket privado `agreements`.
2. En Supabase Auth usa contraseñas de al menos 12 caracteres y verificación TOTP. Habilita el registro con correo confirmado solo al lanzar el portal avanzado. Configura la URL del sitio con el dominio canónico y autoriza la URL exacta `/auth/confirm` para ese entorno. Carga las plantillas de [confirmación](../supabase/templates/confirmation.html) y [recuperación](../supabase/templates/recovery.html).
3. Configura SMTP para el correo de Auth. Si usas Resend también para SMTP, establece sus credenciales en Supabase. Usa configuración de remitente y cuotas independiente por entorno.
4. Habilita Turnstile en los ajustes de CAPTCHA de Supabase Auth con la clave secreta correspondiente al widget. Auth consume el token de registro, acceso y recuperación. El formulario público verifica sus propios tokens con el mismo proveedor. Agrega el dominio de cada entorno al widget que le corresponda.
5. Prueba que se reciben los correos de registro, recuperación y actividad. Verifica que los enlaces apunten al dominio correcto y que los documentos sigan siendo privados. Para el cron, valida respuestas, reclamación de la cola y entregas en el proveedor. En pruebas, limita los destinatarios a cuentas de verificación.
6. Revisa respaldos PostgreSQL, restauración y respaldo de objetos Storage. Configura alertas de errores y revisa el contenido legal con los datos del responsable, el canal de privacidad y los plazos de conservación aplicables antes de abrir el servicio.

## Personal de Redvia

El alta se hace desde una cuenta ya registrada y con correo confirmado. Un operador autorizado selecciona su UUID en Auth Users y asigna el primer rol `admin` a ese UUID en el SQL Editor del proyecto correspondiente.

```sql
update public.profiles
set role = 'admin'
where id = '<UUID verificado de la cuenta>'::uuid;
```

Verifica que se actualizó una cuenta. El usuario inicia sesión y enrola TOTP en la pantalla de seguridad. Las funciones internas exigen MFA en la base de datos. La recuperación de un segundo factor del personal requiere un proceso de verificación de identidad por la administración de la organización antes de modificar métodos de autenticación en Supabase.

En el modo avanzado, para las siguientes altas utiliza Configuración del portal administrativo. El trabajador acepta con correo confirmado y segundo factor. Desde esa misma pantalla puedes cambiar o revocar permisos.

## Captación y seguimiento

Los formularios /interes/centro y /interes/especialista guardan el consentimiento, el contacto, la consulta y el aviso pendiente en una transacción. El CRM reúne envíos por correo normalizado y tipo de contacto. Suprime reintentos idénticos durante siete días. El cron entrega al buzón REDVIA_LEADS_TO un enlace privado a la ficha. Si el proveedor falla, el aviso queda pendiente. Tras ocho intentos, administración puede reactivarlo desde la ficha. El registro voluntario con identidad confirmada conserva actividades y responsable.

Se probó Supabase local con cuentas sintéticas, Turnstile simulado y entrega en Mailpit. GitHub Pages sirve la revisión estática. Supabase alojado, Vercel, dominio propio, Turnstile real, Resend, SMTP, cron productivo y Sentry requieren verificación con las cuentas de la organización. Para habilitar el servicio, aplica las migraciones al proyecto correcto y valida ambos envíos desde el dominio final, incluida la recepción en el buzón comercial.

Respalda PostgreSQL y los objetos del bucket privado por separado. Ensaya la restauración en un proyecto aislado y verifica un acuerdo y su PDF antes de dar el respaldo por recuperable.

## Verificación profesional

Usa el Registro Nacional de Prestadores Individuales de Salud de la Superintendencia de Salud. En el directorio, administración consulta el registro desde su navegador y contrasta la identidad, el número de inscripción, la habilitación y la especialidad. Registra el resultado y la referencia de la comprobación. La revisión inicial y las revocaciones quedan auditadas. La aplicación no depende de una API de terceros para resolver la verificación.

https://rnpi.superdesalud.gob.cl/

## Entrega externa

El proyecto deja preparado `vercel.json` y la integración continua en GitHub. El dominio, la configuración del proyecto Supabase, el remitente, el widget, el cron y el monitoreo se activan en sus proveedores con las cuentas de la organización. La verificación en ambiente local usa correo capturado y datos de prueba sin representar profesionales, centros ni convenios existentes.
