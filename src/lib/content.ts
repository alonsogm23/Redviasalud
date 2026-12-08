export const pages = {
  "como-funciona": {
    title: "Cómo funciona Redvia Salud",
    summary: "Coordinamos el proceso que permite a un centro médico y a un especialista evaluar una colaboración, desde la solicitud hasta el acuerdo.",
  },
  "centros-medicos": {
    title: "Encuentra especialistas para tu centro médico",
    summary: "Describe qué necesita tu centro y coordina colaboraciones compatibles con tus instalaciones, horarios y modalidades de atención.",
  },
  profesionales: {
    title: "Encuentra oportunidades para tu especialidad",
    summary: "Crea tu perfil y encuentra colaboraciones presenciales o por telemedicina compatibles con tu disponibilidad y tus preferencias.",
  },
  especialidades: {
    title: "Especialidades",
    summary: "Explora el catálogo disponible para registrar perfiles y crear solicitudes. La disponibilidad de cada especialidad depende de las oportunidades vigentes.",
  },
  nosotros: {
    title: "Conectamos a quienes amplían la atención",
    summary: "Redvia Salud es una empresa chilena que facilita colaboraciones entre centros médicos y especialistas, comenzando en la Región de Valparaíso.",
  },
  "preguntas-frecuentes": {
    title: "Preguntas frecuentes",
    summary: "Resuelve dudas sobre las cuentas, la verificación de especialistas y las colaboraciones coordinadas por Redvia.",
  },
  contacto: {
    title: "Hablemos de tu próxima colaboración",
    summary: "Escríbenos sobre una necesidad de tu centro, tus oportunidades como especialista o una consulta sobre la plataforma.",
  },
  privacidad: {
    title: "Política de privacidad",
    summary: "Cómo se utiliza tu información en la plataforma de colaboración de Redvia Salud y cómo puedes ejercer tus derechos.",
  },
  terminos: {
    title: "Términos de uso",
    summary: "Condiciones de uso de la plataforma y alcance de la coordinación comercial de Redvia Salud.",
  },
} as const

export type PageSlug = keyof typeof pages

export const contactTopics = [
  ["center", "Soy un centro médico"],
  ["professional", "Soy profesional"],
  ["privacy", "Privacidad y datos personales"],
  ["other", "Otra consulta"],
] as const
