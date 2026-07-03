# ColorCollage

## UI & Graphics Assets
- **favicon.ico**: 32x32 color wheel or palette icon.
- **logo.svg**: "ColorCollage" wordmark in Cormorant Garamond style.
- **upload-icon.svg**: Camera/upload cloud icon.
- **swatch-card.css**: CSS template for each swatch (large color fill, metadata below).
- **poster-template.psd**: Frameable poster design (portrait A4) showing palette as vertical strips. Editable in GIMP (free) or Photoshop.
- **ad-banner.png**: 728x90 Carbon Ads placeholder.

## Audio & Media Assets
- None. Pure visual.

## Code Module Breakdown
- **index.html**: Upload zone, image preview, palette panel, action bar.
- **styles.css**: Upload zone styling (dashed border, hover states), swatch card layout, two-pane responsive.
- **color-extractor.js**:
  - `extractPalette(imageData, count)`: K-means clustering algorithm or color quantization. Use `quantize` function from `@aspect-ratio/colorquant` or implement simple k-means. Runs entirely client-side on canvas.
  - `canvas.getImageData()` → pixel array → extract dominant colors → sort by luminance.
  - `colorToHex/rgb/hsl()`: Conversion utilities for display.
  - `colorNameLookup(hex)`: Approximate nearest named color (use a small lookup table of 100-200 named colors).
- **clipboard.js**:
  - `copyToClipboard(text)`: Copy any value on click.
  - `copyAllSwatches()`: Copy full palette as CSS variables or JSON.
- **export.js**:
  - `exportJSON()`: Download palette as JSON object.
  - `exportCSS()`: Download as CSS custom properties (`:root { --color-1: hex; ... }`).
  - `exportASE()`: Generate Adobe Swatch Exchange binary (complex — skip v1, add in Palette Pro).
  - `renderPrint()`: Draw palette poster on canvas → `toDataURL()` → open in new tab for Printful.
- **printful-link.js**: Open Printful's product builder URL with palette image as base64 param (limited). Or simply link to a pre-configured poster template with the user's colors. Pro feature.
- **store.js**: Gumroad links for Palette Pack ($5) and Palette Pro ($3).
- **service-worker.js**: Cache shell and all assets.
- **manifest.webmanifest**: PWA installability.