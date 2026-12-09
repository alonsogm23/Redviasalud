import Image from "next/image"
import {
  ArrowDown, ArrowRight, Building2, Check, ClipboardList, FileCheck2, Handshake, ShieldCheck, Stethoscope,
  type LucideIcon,
} from "lucide-react"
import { Field, Input } from "@/components/ui/fields"
import { collaborationLabel, modalityLabel, shifts, specialtyLabel, statusLabel } from "@/lib/catalog"

const tuesdayMorning = Object.fromEntries(shifts)["mar-am"]

const example = {
  title: "Psiquiatría infantojuvenil",
  specialty: specialtyLabel.psiquiatria,
  modality: modalityLabel.telemedicina,
  commune: "Valparaíso",
  schedule: tuesdayMorning,
  collaboration: collaborationLabel.jornadas,
}

export function CollaborationBoard() {
  return <figure className="collaboration-board">
    <figcaption className="collaboration-caption">
      <strong>Cómo se construye una colaboración</strong>
      <span>Ejemplo ilustrativo</span>
    </figcaption>
    <div className="collaboration-sources">
      <div className="collaboration-source">
        <div className="collaboration-source-label"><Building2 size={17} aria-hidden="true" /> Centro médico</div>
        <strong>Necesita un especialista</strong>
        <span>Atención online · <span className="schedule-label">{tuesdayMorning}</span></span>
      </div>
      <div className="collaboration-source">
        <div className="collaboration-source-label"><Stethoscope size={17} aria-hidden="true" /> Especialista</div>
        <strong>Disponible para atención online</strong>
        <span>Telemedicina · <span className="schedule-label">{tuesdayMorning}</span></span>
      </div>
    </div>
    <div className="collaboration-join" aria-hidden="true"><span /><span /></div>
    <div className="collaboration-review">
      <Image src="/marca/isotipo-oscuro.webp" alt="" width={32} height={25} unoptimized />
      <div><strong>Redvia revisa la compatibilidad</strong><span>Especialidad, modalidad online y disponibilidad</span></div>
    </div>
    <ArrowDown className="collaboration-arrow" size={19} aria-hidden="true" />
    <div className="collaboration-outcome">
      <Handshake size={24} aria-hidden="true" />
      <div><strong>Propuesta de colaboración</strong><span>Las partes revisan las condiciones y coordinan la atención online.</span></div>
    </div>
  </figure>
}

function ExamplePanel({ title, icon: Icon, status, children, next }: {
  title: string
  icon: LucideIcon
  status?: string
  children: React.ReactNode
  next?: string
}) {
  return <figure className="surface interface-example">
    <figcaption className="interface-example-header">
      <span className="interface-example-icon"><Icon size={20} aria-hidden="true" /></span>
      <div><span className="interface-example-label">Ejemplo de la interfaz</span><strong>{title}</strong></div>
      {status && <span className="interface-example-state">{status}</span>}
    </figcaption>
    <div className="interface-example-content">{children}</div>
    {next && <p className="interface-example-next"><ArrowRight size={17} aria-hidden="true" />{next}</p>}
  </figure>
}

function ExampleValues({ values }: { values: Array<[string, string]> }) {
  return <dl className="interface-example-values">
    {values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
}

export function RequestExample() {
  return <ExamplePanel title="Nueva solicitud" icon={ClipboardList} status={statusLabel.draft} next="El centro envía la solicitud a revisión">
    <div className="interface-example-form">
      <Field label="Título de la solicitud" className="interface-example-full"><Input value={example.title} readOnly tabIndex={-1} /></Field>
      <Field label="Especialidad requerida"><Input value={example.specialty} readOnly tabIndex={-1} /></Field>
      <Field label="Modalidad de atención"><Input value={example.modality} readOnly tabIndex={-1} /></Field>
      <Field label="Forma de colaboración"><Input value={example.collaboration} readOnly tabIndex={-1} /></Field>
      <Field label="Bloques de atención"><Input value={example.schedule} readOnly tabIndex={-1} /></Field>
    </div>
  </ExamplePanel>
}

export function CompatibilityExample() {
  return <ExamplePanel title="Coincidencias" icon={ShieldCheck} next="La presentación requiere autorización del profesional y aprobación de Redvia">
    <ul className="interface-checks">
      {[
        ["Especialidad requerida", example.specialty],
        ["Modalidad de atención", example.modality],
        ["Bloque de atención", example.schedule],
      ].map(([label, value]) => <li key={label}><Check size={17} aria-hidden="true" /><span>{label}</span><strong>{value}</strong></li>)}
    </ul>
  </ExamplePanel>
}

export function OpportunityExample() {
  return <ExamplePanel title="Oportunidades compatibles" icon={Stethoscope} next="Desde el portal puedes manifestar interés en la búsqueda">
    <strong className="interface-example-subject">{example.title}</strong>
    <ExampleValues values={[
      ["Localidad del centro", example.commune], ["Modalidad", example.modality],
      ["Colaboración", example.collaboration], ["Bloques", example.schedule],
    ]} />
  </ExamplePanel>
}

export function ProposalExample() {
  return <ExamplePanel title="Propuesta de colaboración" icon={Handshake} status={statusLabel.negotiating} next="Cada parte puede responder sobre la versión vigente">
    <ExampleValues values={[
      ["Forma de colaboración", example.collaboration], ["Vigencia", "Fechas que revisan ambas partes"],
      ["Condiciones de pago", "Plazos y modalidad de pago"], ["Arancel y comisión", "Se indican cuando corresponde"],
      ["Condiciones adicionales", "Bloque de telemedicina los martes por la mañana"],
    ]} />
  </ExamplePanel>
}

export function AgreementExample() {
  return <ExamplePanel title="Detalle del acuerdo" icon={FileCheck2} status={statusLabel.pending_signature} next="Redvia registra la formalización y activa el acuerdo">
    <ExampleValues values={[
      ["Condiciones acordadas", "Versión aceptada por ambas partes"],
      ["Documentos", "Instrumento para formalizar la colaboración"],
      ["Vigencia", "Fechas pactadas en la propuesta"],
    ]} />
  </ExamplePanel>
}
