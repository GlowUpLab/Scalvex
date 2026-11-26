# Carruseles de Scalvex (Instagram / LinkedIn)

Generador de carruseles **solo con código**: cada slide es HTML + CSS + SVG que se
renderiza a PNG con Chromium (Playwright). No se usa ningún servicio de IA
generativa de imágenes ni de vídeo: tipografía, formas, cuadrículas y degradados se
dibujan con código, de forma determinista.

> **Identidad provisional.** La paleta, las tipografías, el logo y el handle de
> `brand/brand.json` son marcadores de posición hasta recibir la marca real de
> Scalvex. Al cambiarlos, todos los carruseles se actualizan sin tocar plantillas.

---

## 1. Instalación (una sola vez)

Requisitos: Node.js 20 o superior.

```bash
npm install
# macOS / Windows / Linux sin navegador: descarga Chromium para Playwright
npx playwright install chromium      # equivalente: npm run setup:browser
```

Las fuentes se instalan como paquetes npm (`@fontsource-variable/*`) y se cargan
desde disco, así que el render funciona sin conexión.

## 2. Crear un carrusel nuevo

1. Copia el ejemplo con un nombre corto (slug) sin espacios:

   ```bash
   cp -R carousels/_example carousels/mi-carrusel
   ```

2. Edita `carousels/mi-carrusel/slides.json`: cambia los textos, añade, quita o
   reordena slides (ver tipos más abajo).
3. Renderiza:

   ```bash
   npm run carousel -- mi-carrusel                  # 1080×1350 (4:5), por defecto
   npm run carousel -- mi-carrusel --format square  # 1080×1080
   npm run carousel -- mi-carrusel --format story   # 1080×1920
   npm run carousel -- mi-carrusel --format all     # los tres
   npm run carousel -- mi-carrusel --slide 3        # solo el slide 3 (iterar rápido)
   ```

4. Revisa la salida en `out/carousels/mi-carrusel/`:

   | Archivo | Contenido |
   |---|---|
   | `01.png … NN.png` | slides en 1080×1350 |
   | `contact-sheet.png` | hoja de contactos con todas las miniaturas |
   | `caption.txt` | texto del post (`caption` + `hashtags`) |
   | `square/`, `story/` | lo mismo en los otros formatos |

   El HTML intermedio de cada slide queda en `out/.build/<slug>/<formato>/` por si
   quieres abrirlo en el navegador para depurar.

El script avisa en la terminal si un texto no cabe ni al tamaño mínimo
(`⚠ DESBORDA`) o si se ha reducido mucho (`fit` < 0.60): en ese caso, acorta el texto.

## 3. Estructura de `slides.json`

```json
{
  "title": "Nombre interno del carrusel (aparece en la hoja de contactos)",
  "caption": ["Párrafo 1 del post.", "Párrafo 2.", "Llamada a la acción."],
  "hashtags": ["scalvex", "marketing"],
  "colors": { "accent": "#3D5AFE" },
  "slides": [ { "type": "cover", "hook": "…" } ]
}
```

| Campo | Obligatorio | Descripción |
|---|---|---|
| `slides` | sí | Lista de slides (recomendado 6–10; Instagram admite hasta 20). |
| `title` | no | Título de la hoja de contactos. |
| `caption` | no | Texto del post: cadena o lista de párrafos. Se guarda en `caption.txt`. |
| `hashtags` | no | Lista; se añade `#` si falta. |
| `colors` | no | Sustituye colores de `brand.json` solo en este carrusel (p. ej. una campaña). |

### Campos comunes a todos los slides

| Campo | Descripción |
|---|---|
| `type` | `cover`, `problem`, `point`, `list`, `stat`, `compare`, `quote`, `cta`. |
| `accent` | Color de acento propio del slide (hex), p. ej. `"#B9AAFF"`. El color del texto sobre el acento se calcula solo por contraste. |
| `variant` | `default` (fondo de marca), `light` (fondo claro invertido) o `accent` (fondo del color de acento). `cta` usa `accent` por defecto. |
| `kicker` | Etiqueta pequeña sobre el título (opcional en casi todos los tipos). |

### Marcado de texto

- `*texto*` → resaltado con el color de acento.
- `**texto**` → negrita.
- `\n` → salto de línea manual.
- Todo lo demás se muestra tal cual (el HTML se escapa).

## 4. Tipos de slide

Usa `[corchetes]` para marcar lo que falta por confirmar: así nada se publica con
datos inventados.

### `cover` — portada

Gancho grande + subtítulo. Es el slide que decide si alguien desliza.

```json
{
  "type": "cover",
  "kicker": "[Serie / Categoría]",
  "hook": "Cómo lograr *[resultado deseado]* sin [obstáculo principal]",
  "subhook": "Una guía rápida para [cliente ideal] que quiere [objetivo concreto]."
}
```

Obligatorio: `hook`.

### `problem` — el problema

Título + texto + hasta 4 síntomas (opcionales) marcados con ×.

```json
{
  "type": "problem",
  "kicker": "El problema",
  "title": "[Dolor principal de tu cliente ideal]",
  "body": "[Describe en 1–2 frases la situación actual.]",
  "points": ["[Síntoma 1]", "[Síntoma 2]", "[Síntoma 3]"]
}
```

Obligatorio: `title`. Si no se indica `kicker`, se usa `labels.problem` de `brand.json`.

### `point` — idea numerada

Número grande + título + texto. Ideal para listas de consejos repartidas en varios slides.

```json
{
  "type": "point",
  "number": "01",
  "title": "[Beneficio 1]",
  "body": "[Explica cómo [Servicio principal] resuelve esta parte del problema.]"
}
```

Obligatorio: `title`. Si falta `number`, se usa la posición (slide 3 → `02`).

### `list` — lista

Título + 3 a 5 viñetas numeradas.

```json
{
  "type": "list",
  "kicker": "Qué incluye",
  "title": "[Servicio principal], paso a paso",
  "bullets": ["[Paso 1]", "[Paso 2]", "[Paso 3]", "[Paso 4]"]
}
```

Obligatorios: `title`, `bullets`.

### `stat` — cifra destacada

Cifra enorme + explicación + fuente. Usa solo datos verificables y cita la fuente.

```json
{
  "type": "stat",
  "variant": "accent",
  "kicker": "Dato clave",
  "value": "[00%]",
  "caption": "[Qué significa el dato, en una frase.]",
  "source": "[Fuente del dato y año]"
}
```

Obligatorios: `value`, `caption`. La cifra se ajusta sola al ancho disponible.

### `compare` — comparación

Dos columnas: antes/después o nosotros/alternativa. La izquierda lleva ×, la
derecha ✓ y se resalta. En formato `story` las columnas se apilan.

```json
{
  "type": "compare",
  "title": "Antes y después de *[Servicio principal]*",
  "left":  { "label": "Antes",   "items": ["[Situación 1]", "[Situación 2]", "[Situación 3]"] },
  "right": { "label": "Después", "items": ["[Resultado 1]", "[Resultado 2]", "[Resultado 3]"] }
}
```

Obligatorios: `left`, `right` (cada uno con `items`). `title` y `label` son opcionales.

### `quote` — cita o testimonio

Cita grande + autor + cargo. El avatar se genera con las iniciales (sin fotos).
Publica testimonios solo si son reales y con permiso.

```json
{
  "type": "quote",
  "accent": "#B9AAFF",
  "text": "[Testimonio real de un cliente, con sus palabras.]",
  "author": "[Nombre del cliente]",
  "role": "[Cargo · Empresa]"
}
```

Obligatorio: `text`.

### `cta` — llamada a la acción

Cierre: título + acción (botón) + handle. Por defecto usa la variante `accent`.

```json
{
  "type": "cta",
  "kicker": "Siguiente paso",
  "title": "¿Quieres *[resultado deseado]*?",
  "body": "[Propuesta de valor en una frase.]",
  "action": "[Agenda una llamada]",
  "handle": "@scalvex"
}
```

Obligatorios: `title`, `action`. Si falta `handle`, se usa el de `brand.json`.

## 5. Elementos automáticos de cada slide

- **Cabecera:** logo (izquierda) y contador `02 / 08` (derecha).
- **Pie:** barra de progreso segmentada, handle y texto de pie de `brand.json`,
  y `Desliza →` (en el último slide: `Guárdalo`).
- **Decoración generada con código:** cuadrícula, brillo de acento, grano sutil y
  un motivo geométrico por tipo (dial/escala, anillos, campo de ×, regla lateral
  que marca la posición en el carrusel).
- **Márgenes de seguridad:** ≥ 80 px en todos los formatos; en `story` se dejan
  libres las franjas superior e inferior que tapa la interfaz de Instagram.
- **Auto-ajuste:** si un texto no cabe, la tipografía del slide se reduce poco a
  poco (búsqueda binaria en la propia página) hasta que todo entra en su caja.

## 6. Marca (`brand/brand.json`)

| Campo | Descripción |
|---|---|
| `name`, `handle`, `footer` | Nombre, usuario (`@…`) y texto del pie (web o eslogan). |
| `logo` | Ruta al logo. Mejor SVG con `fill="currentColor"` para que se adapte al fondo; también vale PNG. |
| `colors` | `bg`, `surface`, `text`, `muted`, `accent`, `accent2` (hex). Opcional `onAccent` para forzar el color del texto sobre el acento. |
| `fonts.display` / `fonts.body` / `fonts.mono` | `family` + `package` (paquete `@fontsource…` instalado con npm) + `css` (hoja del paquete), y opcionalmente `weight` y `stretch`. Para fuentes propias: `"files": [{ "path": "brand/fonts/X.woff2", "weight": "400 800" }]`. |
| `labels` | Textos del sistema: `swipe`, `last`, `problem`, `source`. |

Cambiar de fuente de Google Fonts: `npm install @fontsource-variable/<nombre>` y
actualiza `family`/`package` en `brand.json`.

## 7. Estructura del proyecto

```
brand/brand.json          tokens de marca (PROVISIONAL)
brand/logo.svg            logo provisional
carousels/<slug>/slides.json
templates/slide.css       hoja de estilos compartida (variables CSS)
templates/shell.mjs       documento del slide: cabecera, pie, formatos
templates/types/*.mjs     marcado de cada tipo de slide
templates/deco.mjs        decoración SVG generada
templates/fit.js          auto-ajuste de texto (se ejecuta en el navegador)
scripts/render-carousel.mjs
out/                      salida (ignorada por git)
```

Para añadir un tipo nuevo: crea `templates/types/<tipo>.mjs` exportando
`default (slide, ctx) => html` y `required = [...]`, y añade sus estilos en
`templates/slide.css`. El script lo detecta automáticamente.
