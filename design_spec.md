# ColorCollage

## Core Loop
1. Drag-drop or click to upload an image (any format).
2. Algorithm extracts 5 dominant colors automatically. Display them as large swatch cards.
3. View each swatch: hex, RGB, HSL, copy-to-clipboard. Toggle between 5 and 12 colors.
4. Optionally "Buy as Print" → renders palette as poster image → link to Printful product builder.

## UI/UX Layout Ideas
- **Upload zone** (top, full-width when no image): Dashed border drop zone, camera icon, "drop image or click to upload" text. 5MB max.
- **Image preview** (left 50%): Uploaded image displayed at fit-to-container size.
- **Palette panel** (right 50%): Vertical stack of color swatches. Each swatch is a full-width card with color fill + values.
- **Swatch card**: Large color fill (100px height), below: hex code (copy), RGB (copy), HSL (copy), color name (approximated), "Copy All" button.
- **Action bar**: "Extract Again" (change algorithm), "More Colors" toggle (5/8/12), "Buy Print" button, "Download Palette" (JSON/CSS/ASE).
- **Mobile**: Stack vertically. Image top, palette below. Sticky action bar at bottom.

## Visual Style Direction
- **Style**: Gallery/minimal. Warm, muted background with white cards that pop. Colors shown as hero elements. Premium feel — this sells art.
- **Colors**: Warm off-white `#f5f2ee` background. White `#ffffff` card surfaces. Charcoal `#2f3a42` for primary text, Slate `#6a7b8a` for secondary, Warm Slate `#8a9aaa` for hints, Light Warm `#e4e0da` for borders. The swatch colors ARE the color.
- **Typography**: Cormorant Garamond (elegant serif) for branding and swatch names. Inter for UI controls and body text.
- **Drop shadows**: Cards get subtle `box-shadow: 0 3px 16px rgba(47,58,66,0.06)`, stronger on hover. Swatches get `0 4px 20px rgba(0,0,0,0.08)`.