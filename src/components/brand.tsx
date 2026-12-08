import Image from "next/image"
import Link from "next/link"

const logos = {
  wordmark: { asset: "principal", width: 640, height: 210, label: "Redvia Salud, inicio" },
  symbol: { asset: "isotipo", width: 288, height: 227, label: "Redvia Salud, inicio" },
  institutional: {
    asset: "institucional", width: 960, height: 380,
    label: "Redvia Salud, inicio. Conectamos especialistas. Ampliamos tu atención.",
  },
} as const

type BrandProps = {
  variant?: keyof typeof logos
  surface?: "light" | "dark"
}

export function Brand({ variant = "wordmark", surface = "light" }: BrandProps) {
  const { asset, width, height, label } = logos[variant]
  const suffix = surface === "dark" ? "-oscuro" : ""
  return (
    <Link href="/" aria-label={label} className={`brand brand--${variant}`}>
      <Image
        src={`/marca/${asset}${suffix}.webp`}
        width={width}
        height={height}
        alt=""
        className="brand-logo"
        loading={variant === "institutional" ? "lazy" : "eager"}
        unoptimized
      />
    </Link>
  )
}
