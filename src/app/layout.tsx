import type { Metadata } from "next"
import "@fontsource-variable/manrope"
import "@fontsource-variable/dm-sans"
import "./globals.css"

export const metadata: Metadata = {
  title: { default: "Redvia Salud | Conectamos especialistas", template: "%s | Redvia Salud" },
  description: "Redvia Salud conecta centros médicos y especialistas para desarrollar colaboraciones presenciales y por telemedicina, comenzando en la Región de Valparaíso, Chile.",
  applicationName: "Redvia Salud",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CL">
      <body>
        <a className="skip-link" href="#contenido">Saltar al contenido</a>
        {children}
      </body>
    </html>
  )
}
