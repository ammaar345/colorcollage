# ColorCollage — 25-Day Build Plan

## Week 1: Color Extraction Core
**Day 1-2**: Canvas-based image upload (drag-drop, click). Draw to canvas at reduced resolution for processing speed.
**Day 3-4**: Implement k-means or median-cut color quantization algorithm in JS. Extract 5 dominant colors. Display as swatches.
**Day 5-7**: Color conversion utilities (hex↔RGB↔HSL). Copy-to-clipboard per swatch. Hex code display.

## Week 2: Export + Quality
**Day 8-10**: Export as JSON, CSS variables, and image (canvas render). Render palette as beautiful vertical-strip poster image.
**Day 11-12**: Color naming (approximate nearest from named color library). Toggle 5/8/12 colors.
**Day 13-14**: "Buy as Print" link — open Printful's product builder. Design placeholder poster template (GIMP, free).

## Week 3: Pro Features + Gumroad
**Day 15-17**: Advance to 12 colors + tints/shades generation. Pantone swatch matching (approximate, use Pantone name lookup table).
**Day 18-20**: ASE (Adobe Swatch Exchange) export for Palette Pro. Figma-compatible JSON export (Figma accepts JSON palette format).
**Day 21**: Gumroad integration. Palette Pack ($5) and Palette Pro ($3) with clear feature gating.

## Week 4: Launch
**Days 22-24**: Deploy to GitHub Pages. Post to Pinterest (huge audience for decor + color inspiration), Instagram (color palette accounts), r/design, r/interiordesign.
**Day 25**: SEO content targeting "color palette from image", "extract colors from photo", "color palette generator".

## Tech Stack
- Pure HTML/JS/CSS. No framework.
- Canvas API for image processing + color extraction.
- K-means clustering (implement in ~50 lines of vanilla JS).
- Printful integration: open their product builder URL with preset template (no API needed for v1).

## Revenue Milestones  
| Month | Visitors/mo | Palette Pack | Palette Pro | Print Commission | Revenue |
|-------|------------|-------------|------------|------------------|---------|
| 1 | 300 | 10 ($50) | 10 ($30) | 2 ($40) | $120 |
| 2 | 1,500 | 40 ($200) | 30 ($90) | 10 ($200) | $490 |
| 3 | 5,000 | 80 ($400) | 60 ($180) | 20 ($400) | $980 |

## Key Risks
- Printful integration without their API requires creating products manually. Either build a real Printful integration (OAuth) for seamless checkout, or simplify to "buy a Printful product and paste your palette in their editor" link.
- Color extraction accuracy: test on diverse images (portrait photos, landscapes, dark mode screenshots). K-means can give muddy results on certain photos — may need to filter by saturation or luminance to remove near-black/near-white results.
- Mobile: large images can cause memory issues on low-end phones. Limit canvas processing to max 1000px dimension.