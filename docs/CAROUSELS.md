# Carruseles de Scalvex (Instagram / LinkedIn)

Generador de carruseles **solo con código**: cada slide es HTML + CSS + SVG que se
renderiza a PNG con Chromium (Playwright). No se usa ningún servicio de IA
generativa de imágenes ni de vídeo: tipografía, formas, cuadrículas y degradados se
dibujan con código, de forma determinista.

> **Identidad Scalvex · Digital Solutions.** Negro profundo y dorado cepillado,
> sacados de la imagen de marca (`brand/source-brand.jpg`): titulares en **Bodoni
> Moda** (Didone de alto contraste, como el monograma S), etiquetas en **Jost** en
> versalitas muy espaciadas (como «DIGITAL SOLUTIONS»), filetes finos y degradados
> de metal, y el logo y el monograma reales. Todo sale de `brand/brand.json`: si
> cambian los tokens, los carruseles se actualizan sin tocar las plantillas.
> El texto del pie (`[tusitio.com]`) sigue siendo un marcador; confirma también el handle.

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
| `colors` | no | Sustituye colores de `brand.json` solo en este carrusel (p. ej. una campaña). Si cambias `accent` sin dar `goldDeep`/`goldInk`/`goldLight`, esos tonos se derivan del nuevo acento. |

### Campos comunes a todos los slides

| Campo | Descripción |
|---|---|
| `type` | `cover`, `problem`, `point`, `list`, `stat`, `compare`, `quote`, `cta`. |
| `accent` | Color de acento propio del slide (hex), p. ej. `"#C9A96E"`. Los tonos del metal (oscuro, tinta, brillo) se derivan de él y el color del texto sobre el acento se calcula solo por contraste. Úsalo con moderación: la identidad es negro y oro. |
| `variant` | `default`: negro de marca con texto crema y oro. `light`: papel marfil cálido, texto negro y dorado tinta. `accent`: panel de oro cepillado con texto negro (para cifras y cierres). `cta` usa `accent` por defecto. |
| `kicker` | Etiqueta pequeña sobre el título, en versalitas espaciadas con un filete dorado delante (opcional en casi todos los tipos). |

### Marcado de texto

- `*texto*` → resaltado en oro con degradado de metal; en los titulares (Bodoni) va
  además en cursiva. En la variante `accent` el resaltado es solo la cursiva.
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

Título + texto + hasta 4 síntomas (opcionales) marcados con × fino.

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

Número enorme en Bodoni con degradado de oro + título + texto. Ideal para listas de
consejos repartidas en varios slides.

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

Título + 3 a 5 viñetas numeradas (numerales Bodoni en oro).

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

Cifra enorme + explicación + fuente, dentro de una escala circular. En `default` la
cifra va en oro sobre negro; en `accent`, en negro sobre el panel de oro. Usa solo
datos verificables y cita la fuente.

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
derecha ✓ en sello dorado y se resalta con un filete de metal. En formato `story`
las columnas se apilan.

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

Cita grande + autor + cargo. El avatar se genera con las iniciales en Bodoni dentro
de un anillo dorado (sin fotos). Queda especialmente bien en la variante `light`.
Publica testimonios solo si son reales y con permiso.

```json
{
  "type": "quote",
  "variant": "light",
  "text": "[Testimonio real de un cliente, con sus palabras.]",
  "author": "[Nombre del cliente]",
  "role": "[Cargo · Empresa]"
}
```

Obligatorio: `text`.

### `cta` — llamada a la acción

Cierre: título + acción (botón en versalitas) + handle. Por defecto usa la variante
`accent` (panel de oro con botón negro); en `default` el botón es de oro.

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

- **Cabecera:** logo (izquierda) y contador `02 —— 08` (derecha).
- **Pie:** barra de progreso fina (el tramo actual en degradado de oro), handle y
  texto de pie de `brand.json`, y `Desliza →` (en el último slide: `Guárdalo`).
- **Decoración generada con código:** brillo cálido que rota de esquina, grano
  sutil y un motivo de líneas finas por tipo: el monograma S como marca de agua en
  portada y cierre, órbitas con un arco dorado (`point`, `quote`), escala circular
  alrededor de la cifra (`stat`) y regla en el margen derecho que marca la posición
  en el carrusel (`problem`, `list`, `compare`). Ningún motivo cruza el texto ni la
  cabecera. En la variante `accent` el panel lleva textura de oro cepillado.
- **Márgenes de seguridad:** ≥ 80 px en todos los formatos; en `story` se dejan
  libres las franjas superior e inferior que tapa la interfaz de Instagram.
- **Auto-ajuste:** si un texto no cabe, la tipografía del slide se reduce poco a
  poco (búsqueda binaria en la propia página) hasta que todo entra en su caja.

## 6. Marca (`brand/brand.json`)

| Campo | Descripción |
|---|---|
| `name`, `handle`, `footer` | Nombre, usuario (`@…`) y texto del pie (web o eslogan). |
| `logo` | Logo de la cabecera. Scalvex usa `brand/logo-wordmark.png` (dorado sobre transparente, pensado para fondo oscuro): se muestra tal cual en los slides negros y, en `light` y `accent`, se pinta su silueta con los colores de la marca (máscara CSS). Un SVG con `fill="currentColor"` también sirve. |
| `monogram` | Monograma (PNG transparente) para la marca de agua de portada y cierre. Opcional. |
| `colors` | `bg`, `surface`, `text` (crema), `muted`, `accent` (oro), `accent2` (oro claro), y los tonos del metal `goldDeep`, `goldInk`, `goldLight` (si faltan se derivan de `accent`). Opcional `onAccent` para forzar el color del texto sobre el acento. |
| `fonts.display` / `fonts.body` / `fonts.mono` | `family` + `package` (paquete `@fontsource…` instalado con npm) + `css` (hoja del paquete), y opcionalmente `weight`, `stretch` e `italic` (hoja con la cursiva real, p. ej. `opsz-italic.css` de Bodoni Moda). El rol `mono` es el de las etiquetas en versalitas: en Scalvex es Jost 500, no una monoespaciada. Para fuentes propias: `"files": [{ "path": "brand/fonts/X.woff2", "weight": "400 800" }]`. |
| `labels` | Textos del sistema: `swipe`, `last`, `problem`, `source`. |

Cambiar de fuente de Google Fonts: `npm install @fontsource-variable/<nombre>` y
actualiza `family`/`package` en `brand.json`.

## 7. Estructura del proyecto

```
brand/brand.json          tokens de marca (colores, tipografías, logos, textos)
brand/logo-*.png          logo (wordmark), logo completo y monograma, transparentes
brand/source-brand.jpg    imagen de marca original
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
