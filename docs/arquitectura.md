# Arquitectura y permisos

La aplicación usa Next.js App Router, React, TypeScript, Tailwind y componentes compatibles con shadcn/ui. Las fuentes tipográficas se sirven desde la propia aplicación. El sitio público consume proyecciones de publicaciones y contenido editorial. Los portales usan sesiones de Supabase Auth mediante cookies SSR HttpOnly, SameSite=Lax y Secure en entornos con HTTPS, y las mutaciones entran por Server Actions validadas con Zod y por funciones PostgreSQL.

## Identidad y aislamiento

| Cuenta | Acceso |
| --- | --- |
| Visitante | Páginas corporativas, catálogo y extractos de oportunidades que Redvia decide publicar. Formulario de contacto protegido por Turnstile. |
| Centro titular | Perfil institucional, solicitudes, propuestas, acuerdos y administración de invitaciones del equipo. |
| Centro con gestión | Perfil y operaciones comerciales de los centros en que tiene permiso de gestión. |
| Centro con lectura | Consulta de los centros asignados, sus solicitudes, propuestas, perfiles autorizados y acuerdos. |
| Profesional | Perfil y verificación propios, coincidencias, invitaciones, decisiones de presentación, propuestas y acuerdos vinculados. |
| Equipo comercial | Directorios, CRM, mensajes de contacto, coincidencias, presentaciones, propuestas, acuerdos e indicadores. |
| Administración | Acceso comercial, revisión de evidencia del RNPI, contenido web y auditoría global. |

PostgreSQL aplica RLS y concede a los clientes lectura directa según pertenencia o relación comercial. Las mutaciones se concentran en RPC con comprobación del actor y del estado en la base de datos. El personal requiere la comprobación de segundo factor reflejada en el JWT (`aal2`), incluso cuando accede por la API directamente. La clave de servicio se utiliza en el servidor para el contacto protegido y el procesamiento programado. La promoción a una función del equipo se realiza mediante un operador autorizado de Supabase.

## Solicitudes y coincidencias

1. El centro crea un borrador y lo envía a revisión.
2. Redvia abre la oportunidad. Puede guardar un resumen público. La API anónima devuelve especialidad, ubicación, modalidad y resumen. El título interno, institución, condiciones y requisitos permanecen en el flujo privado.
3. PostgreSQL aplica criterios de elegibilidad por especialidad activa, modalidad, experiencia mínima, región para atención presencial, bloques compatibles y preferencias. El puntaje suma 20 puntos por la coincidencia inicial, 30 por verificación, 20 por ajuste de horario, 10 por preferencia y hasta 20 por región y comuna. Las características profesionales expresadas en texto se revisan manualmente.
4. Redvia invita a un profesional con la especialidad verificada. El portal muestra la institución al profesional para que pueda decidir. Tras el consentimiento y la aprobación individual de Redvia, el centro ve nombre, especialidad, comuna, región y experiencia. El historial de revisión, inscripción, biografía y datos de contacto quedan fuera de esa proyección.
5. Puedes pausar una oportunidad para impedir nuevas presentaciones. El cierre requiere resolver las propuestas pendientes. Al retirar consentimiento, se oculta el perfil y se retira la propuesta pendiente. Los acuerdos y el historial comercial ya formalizado siguen disponibles para las partes autorizadas.

Los servicios iniciales se orientan a Valparaíso. La ubicación se guarda como código de región y un nombre de comuna introducido por el usuario. Las comunas se comparan ignorando mayúsculas y diferencias comunes de acentuación. Para telemedicina la región aporta al puntaje y se permite la coincidencia entre regiones.

## Negociación y acuerdos

Cada contrapropuesta añade una versión inmutable y reinicia ambas decisiones. Las decisiones requieren el número de la versión consultada. PostgreSQL serializa cambios por oportunidad, presentación y propuesta. La segunda aceptación de la misma versión crea un único acuerdo pendiente de firma. La activación desde Redvia exige un PDF privado asociado y una vigencia que todavía permita la activación.

El arancel es opcional, en pesos chilenos. La comisión puede ser fija, porcentual o inexistente. Los repartos son opcionales y, cuando se usan, las tres participaciones suman 100 %. Conservamos modalidad, condiciones de pago, vigencia y notas en la versión aceptada. El documento firmado se incorpora después de su formalización externa.

Los acuerdos utilizan un bucket privado de Supabase Storage. Las descargas pasan por una sesión verificada, autorización sobre el acuerdo y entrega como archivo adjunto. Los mensajes de la propuesta se limitan a las partes autorizadas y a Redvia. Las notificaciones por correo enlazan al portal sin detallar datos comerciales ni personales de la contraparte.

## CRM, comunicaciones y trazabilidad

El primer perfil crea una ficha comercial con etapa, responsable y contacto. Las actividades incluyen notas, llamadas, correos, reuniones y recordatorios con vencimiento. El cron procesa recordatorios vencidos y entrega correos mediante una cola con reserva temporal, reintentos y clave de idempotencia. Los avisos en el portal se generan en la transacción que registra el evento. Sentry puede recibir errores del servidor con datos de solicitud, usuario y contenido excluidos.

La auditoría registra actor, evento, entidad, fecha y referencia del objeto. Administración puede revisar el registro global. El seguimiento asociado a solicitudes y propuestas incluye eventos pertinentes al permiso de la cuenta.
