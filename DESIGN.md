---
version: alpha
name: Questioner
description: Minimal, calm, OpenAI-adjacent product design system for the Questioner landing page, legal pages, and in-chat widget surfaces.
colors:
  background: "#fbfbf7"
  background-alt: "#f5f4ef"
  surface: "#ffffff"
  surface-muted: "#f4f4f1"
  surface-dark: "#232323"
  primary: "#161616"
  secondary: "#5f5f5f"
  tertiary: "#8a8a8a"
  border: "#e7e7e1"
  border-strong: "#d7d7d0"
  accent-sky: "#80dcff"
  accent-sky-soft: "#c6efff"
  accent-sun: "#ffe25b"
  success: "#1f8f52"
  info: "#1386eb"
  on-primary: "#ffffff"
  on-surface: "#161616"
  on-surface-dark: "#f5f5f5"
typography:
  display-lg:
    fontFamily: "SF Pro Display, SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 72px
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: -0.06em
  headline-lg:
    fontFamily: "SF Pro Display, SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 42px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: -0.05em
  headline-md:
    fontFamily: "SF Pro Display, SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.01em
  body-lg:
    fontFamily: "SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.42
    letterSpacing: -0.015em
  body-md:
    fontFamily: "SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  label-md:
    fontFamily: "SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.4
  label-sm:
    fontFamily: "SF Pro Text, Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0.12em
rounded:
  sm: 12px
  md: 24px
  lg: 32px
  xl: 36px
  xxl: 40px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 36px
  xxl: 48px
  page-max: 1240px
  widget-max: 1600px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 52px
    padding: 0 24px
    borderColor: "{colors.primary}"
  button-secondary:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 52px
    padding: 0 24px
    borderColor: "{colors.border-strong}"
  landing-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: 24px
    borderColor: "{colors.border}"
  questioner-shell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: 24px
    borderColor: "{colors.border}"
  questioner-shell-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.on-surface-dark}"
    rounded: "{rounded.lg}"
    padding: 24px
  option-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 20px
  tooltip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 16px
---

# Questioner

## Overview
Questioner should feel calm, useful, and quietly confident.

The visual language is close to OpenAI product surfaces without becoming a clone: soft paper backgrounds, restrained grayscale typography, generous spacing, large radii, and minimal ornament. It should feel like a practical system utility, not a glossy startup landing page.

The product has two public faces:
- the brochure surface at `questioner.dev`
- the in-chat widget inside ChatGPT

Both should look like they belong to the same product family. The landing page can use brighter sky and sun accents in showcase areas, but the widget itself should stay mostly neutral and functional.

## Colors
The palette is mostly neutral. Bright color is used sparingly and only where it adds clarity or atmosphere.

- **Background (`background`)**: warm off-white paper, never pure blue-white.
- **Surface (`surface`)**: clean white for primary cards, documents, and widget shells.
- **Primary (`primary`)**: near-black text and primary action color.
- **Secondary (`secondary`)**: calm gray for supporting copy.
- **Tertiary (`tertiary`)**: softer gray for metadata, disabled states, and quiet labels.
- **Accent Sky / Accent Sun**: reserved for showcase panels and light atmospheric highlights, not for core app chrome.
- **Success (`success`)**: used only for completion and captured-answer confirmation.

For translucent effects, derive alpha layers from the core surface and border tokens instead of inventing unrelated hues.

## Typography
Typography should feel close to modern OpenAI marketing and product pages:
- strong but not theatrical headlines
- highly readable body copy
- minimal font switching
- tight negative tracking on large type

Use a system-first sans stack centered on SF Pro and Inter-like proportions. The default look should be crisp, neutral, and native on Apple platforms while still holding up elsewhere.

- **Display**: large, compressed-feeling headlines with strong negative letter spacing.
- **Headline**: medium-large, semibold, confident, never shouty.
- **Body**: clean and readable with moderate line height.
- **Labels / Eyebrows**: uppercase only when they are genuinely metadata, not for decorative over-branding.

## Layout & Spacing
Spacing should be generous and highly intentional.

- The landing page should feel wide, breathable, and editorial.
- The widget should feel compact but not cramped.
- Horizontal overflow is preferred over awkward responsive squishing when previewing wide product surfaces.
- Major surfaces should align to a consistent outer page frame and use even internal spacing.

Use the spacing scale consistently:
- `sm` and `md` for micro-adjustments
- `lg` and `xl` for card padding and layout gaps
- `xxl` for major section rhythm

## Elevation & Depth
Depth should be subtle.

This system does not rely on heavy shadows. Most hierarchy should come from:
- contrast between paper background and white surfaces
- clean borders
- spacing
- restrained surface layering

When shadow is used:
- keep it soft
- keep it broad
- avoid hard corner artifacts
- never let shadow become the main source of visual identity

Dark mode follows the same principle: layered tonal surfaces over dramatic glow.

## Shapes
The shape language is soft, large-radius, and deliberate.

- Primary shells and landing cards use large radii.
- Buttons are full-pill.
- Tooltips and answer rows are rounded but not bubbly.
- Corners should feel engineered and clean, never mushy or inconsistent.

Avoid mixing tiny sharp corners with oversized pills in the same feature unless there is a strong functional reason.

## Components
### Landing page cards
Showcase cards are bright and atmospheric on the outside, but the inner product stage is quiet, white, and highly legible. The app preview itself must always read as the product, not as decoration.

### Buttons
Primary buttons are dark pills with white text.

Secondary buttons are neutral pills with light borders and no unnecessary shadow. Their role is to support, not compete.

### Questioner shell
The questioner shell is the product’s core frame:
- large radius
- white or dark neutral surface
- subtle border
- minimal shadow
- clean internal spacing

### Option rows
Option rows should feel easy to tap and easy to scan. The selected state should rely on clean tonal emphasis, not noisy outlines or strong gradients.

### Tooltips
Tooltips are informative, non-modal, and quiet. They should feel like helpful product metadata, not like a floating marketing panel.

### Completion state
The submitted state should feel light and resolved:
- clear success text
- no extra icon chrome
- minimal framing
- simple review toggle

## Do's and Don'ts
- Do keep the interface visually quiet.
- Do prioritize readability over novelty.
- Do keep the palette mostly neutral.
- Do use bright accents only in showcase or supporting contexts.
- Do keep dark mode tonally consistent with light mode.
- Do make interactive surfaces feel generous and easy to tap.
- Don't introduce random gradient UI chrome into the actual widget.
- Don't use heavy drop shadows as a substitute for hierarchy.
- Don't over-explain with copy when the layout can do the work.
- Don't drift into generic rounded-card SaaS styling.
- Don't compress previews to fit when horizontal overflow better preserves the product.

# Appendix. Critical:
If changing this DESIGN.md, MUST read the following:
Schema source: https://raw.githubusercontent.com/google-labs-code/design.md/refs/heads/main/docs/spec.md
Example using schema: https://raw.githubusercontent.com/google-labs-code/design.md/refs/heads/main/examples/atmospheric-glass/DESIGN.md
