# Identidad visual de Redvia Salud

El azul marino y el turquesa se tomaron de las áreas sólidas del logotipo principal. La identidad usa esos colores en los logotipos, acentos y jerarquía de la interfaz, con blanco y neutros para superficies de trabajo.

## Archivos oficiales y preparación web

Los tres originales son PNG RGB de 8 bits con fondo blanco opaco y variación tonal leve. Tienen resolución suficiente para la navegación, el favicon, los portales y los usos institucionales en pantalla. El arte sigue siendo raster. El recorte conserva la proporción de las letras, sus espacios y el eslogan original.

| Original | Dimensiones | Márgenes aproximados izq. / sup. / der. / inf. | WebP transparente | Peso claro / oscuro |
| --- | ---: | ---: | ---: | ---: |
| `Redvia.png` | 1536 × 1024 px | 196 / 332 / 178 / 318 px | 640 × 210 px | 59 / 24 kB |
| `Redvia.1` | 1254 × 1254 px | 249 / 314 / 186 / 296 px | 288 × 227 px | 22 / 7 kB |
| `Redvia.2` | 1536 × 1024 px | 182 / 277 / 178 / 289 px | 960 × 380 px | 153 / 57 kB |

El recorte deja un pequeño contorno transparente. Los interiores de los trazos conservan el color raster y los bordes suavizados se separaron del blanco del fondo. La exportación usa WebP sin pérdida. Las variantes oscuras utilizan la misma máscara de transparencia y sustituyen la tinta marina por blanco frío y el turquesa por un tono claro.

- El **principal** identifica la navegación. El componente lo muestra entre 136 y 156 px de ancho según el espacio.
- El **isotipo** se usa en la cabecera compacta del portal, el favicon de 16, 32, 48 y 64 px, y el icono de Apple de 180 px.
- La **versión institucional** se usa en el pie de página y en espacios que permitan leer el eslogan. El componente incluye el texto íntegro del eslogan en el nombre accesible.

Las imágenes se incluyen directamente en el código de la interfaz a través de [Brand](../src/components/brand.tsx). Las versiones para cada superficie están en [public/marca](../public/marca).

## Paleta de interfaz

| Uso | Color |
| --- | --- |
| Azul marino de marca y superficies oscuras | `#0B273B` |
| Turquesa de marca | `#078878` |
| Acción principal | `#076F63` |
| Acción principal al pasar el puntero | `#045A51` |
| Fondo blanco y texto sobre el botón principal | `#FFFFFF` |
| Texto principal sobre fondo claro | `#143144` |
| Texto secundario sobre fondo claro | `#526771` |
| Fondo verde tenue | `#E9F5EF` |
| Bordes de superficie | `#DCE7E3` |
| Texto claro sobre fondo marino | `#F6FBFB` |
| Texto secundario sobre fondo marino | `#C8D9DF` |
| Turquesa claro sobre fondo marino | `#86DACC` |

El botón principal alcanza un contraste de 6,06 a 1 con texto blanco. El texto secundario alcanza 5,94 a 1 sobre blanco y 10,56 a 1 sobre azul marino en su variante clara.

## Tipografía y componentes

- **Source Serif 4** para titulares de la web pública, sobre blanco cálido `#FAF9F6`. Los portales y los ejemplos de interfaz usan **Manrope Variable**. [Comparación tipográfica](revision-editorial.md)
- **DM Sans Variable** para lectura y controles. El cuerpo usa 16 px, las etiquetas 14 px y los pies o notas 12 px.
- Los **botones** comparten variantes principal, contorno, fantasma e inversa. Las alturas mínimas son 44 px en la variante base, 52 px en la amplia y 36 px en la compacta, con un radio de 8 px.
- Los **campos** tienen una altura mínima de 44 px y los paneles usan un radio de 16 px. Los bordes claros marcan los límites de las superficies, y los controles interactivos tienen contorno visible al recibir foco.
- El **espaciado** sigue incrementos de 4 px. Los contenedores públicos usan márgenes laterales de 20 px hasta 640 px y 24 px en pantallas mayores, con un ancho máximo de 1216 px.

Consulta el [sistema CSS](../src/app/identity.css) y el [componente Button](../src/components/ui/button.tsx).

## Capturas

- [Aplicaciones sobre fondo claro](identidad/fondo-claro.png)
- [Aplicaciones sobre fondo oscuro](identidad/fondo-oscuro.png)
