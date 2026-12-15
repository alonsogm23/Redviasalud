export const specialties = [
  ["cardiologia", "Cardiología", "Medicina interna"],
  ["dermatologia", "Dermatología", "Atención ambulatoria"],
  ["endocrinologia", "Endocrinología", "Medicina interna"],
  ["gastroenterologia", "Gastroenterología", "Medicina interna"],
  ["geriatria", "Geriatría", "Medicina interna"],
  ["ginecologia", "Obstetricia y ginecología", "Atención ambulatoria"],
  ["medicina-familiar", "Medicina familiar", "Atención ambulatoria"],
  ["medicina-interna", "Medicina interna", "Medicina interna"],
  ["nefrologia", "Nefrología", "Medicina interna"],
  ["neurologia", "Neurología", "Atención ambulatoria"],
  ["oftalmologia", "Oftalmología", "Especialidades quirúrgicas"],
  ["otorrinolaringologia", "Otorrinolaringología", "Especialidades quirúrgicas"],
  ["pediatria", "Pediatría", "Atención ambulatoria"],
  ["psiquiatria", "Psiquiatría", "Salud mental"],
  ["reumatologia", "Reumatología", "Medicina interna"],
  ["traumatologia", "Traumatología y ortopedia", "Especialidades quirúrgicas"],
  ["urologia", "Urología", "Especialidades quirúrgicas"],
] as const

export const regions = [
  ["AP", "Arica y Parinacota"], ["TA", "Tarapacá"], ["AN", "Antofagasta"], ["AT", "Atacama"],
  ["CO", "Coquimbo"], ["VS", "Valparaíso"], ["RM", "Metropolitana de Santiago"],
  ["LI", "Libertador General Bernardo O’Higgins"], ["ML", "Maule"], ["NB", "Ñuble"], ["BI", "Biobío"],
  ["AR", "La Araucanía"], ["LR", "Los Ríos"], ["LL", "Los Lagos"], ["AI", "Aysén"], ["MA", "Magallanes"],
] as const

export const priorities = [["high", "Alta"], ["normal", "Normal"], ["low", "Baja"]] as const
export const priorityLabel = Object.fromEntries(priorities)
export const contactKinds = [["center", "Centro médico"], ["professional", "Especialista"]] as const

export const modalities = [["presencial", "Presencial"], ["telemedicina", "Telemedicina"]] as const
export const collaboration = [
  ["jornadas", "Jornadas o bloques"],
  ["agenda", "Participación en agenda"],
  ["convenio", "Convenio de prestación"],
  ["otro", "Otra modalidad"],
] as const
export const shifts = [
  ["lun", "Lunes"], ["mar", "Martes"], ["mie", "Miércoles"], ["jue", "Jueves"],
  ["vie", "Viernes"], ["sab", "Sábado"], ["dom", "Domingo"],
].flatMap(([code, label]) => [["am", "AM"], ["pm", "PM"]].map(([time, display]) => [`${code}-${time}`, `${label} ${display}`] as const))

export const collaborationLabel = Object.fromEntries(collaboration)
export const specialtyLabel = Object.fromEntries(specialties.map(([code, label]) => [code, label]))
export const regionLabel = Object.fromEntries(regions)
export const modalityLabel = Object.fromEntries(modalities)

export const statusLabel: Record<string, string> = {
  draft: "Borrador", submitted: "En revisión", open: "Abierta", paused: "Pausada", closed: "Cerrada",
  pending: "Pendiente", verified: "Verificado", rejected: "Rechazada", revoked: "Revocado",
  sent: "Enviada", negotiating: "En negociación", accepted: "Aceptada", withdrawn: "Retirada",
  pending_signature: "Pendiente de firma", active: "Activo", ended: "Finalizado", canceled: "Cancelado",
  new: "Nuevo", contacted: "Contactado", qualified: "Calificado", inactive: "Inactivo", resolved: "Resuelto",
  owner: "Titular", editor: "Gestión", viewer: "Lectura",
  professional: "Profesional", center: "Centro médico", admin: "Administración", commercial: "Equipo comercial",
}

export const registryUrl = "https://rnpi.superdesalud.gob.cl/"
export const money = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 })
export const date = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeZone: "America/Santiago" })
export const dateTime = new Intl.DateTimeFormat("es-CL", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Santiago",
})

export function dateOnly(value: string) {
  return date.format(new Date(`${value}T12:00:00-03:00`))
}
