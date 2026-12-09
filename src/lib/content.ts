export const pages = {
  "como-funciona": {
    title: "Cómo funciona Redvia Salud",
    summary: "Un centro puede incorporar atención online aunque el especialista esté en otra región. Redvia revisa la compatibilidad, coordina la presentación y acompaña la negociación de las condiciones comerciales.",
  },
  "centros-medicos": {
    title: "Suma especialidades a tu centro por telemedicina",
    summary: "Incorpora bloques de atención online con especialistas de otras regiones. Tú defines los horarios que necesitas cubrir y Redvia te ayuda a encontrar profesionales compatibles y a coordinar las condiciones.",
  },
  profesionales: {
    title: "Colabora a distancia con centros médicos",
    summary: "Atiende por telemedicina desde tu localidad. Elige los bloques que puedes ofrecer a distintos centros médicos y evalúa las condiciones de cada oportunidad antes de decidir.",
  },
  especialidades: {
    title: "Especialidades",
    summary: "Consulta el catálogo para preparar tu perfil o solicitar un especialista. Elige una especialidad para revisar qué búsquedas están abiertas y cuáles permiten atender por telemedicina.",
  },
  nosotros: {
    title: "Acercamos especialidades a más localidades",
    summary: "Redvia Salud es una empresa chilena que nació para ayudar a los centros médicos a ampliar su oferta por telemedicina. Comenzamos en la Región de Valparaíso.",
  },
  "preguntas-frecuentes": {
    title: "Preguntas frecuentes",
    summary: "Resuelve dudas sobre la atención online, la verificación de especialistas y el papel de Redvia en cada colaboración.",
  },
  contacto: {
    title: "Hablemos de tu próxima colaboración",
    summary: "Cuéntanos qué especialidad quieres incorporar por telemedicina, dónde te gustaría colaborar como profesional o qué necesitas consultar.",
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
