# UI Design And Components

Use this reference when planning widget surfaces, visual design, responsive behavior, loading states, or `@openai/apps-sdk-ui`.

## Contents

- Component Planning
- Surface Selection Rules
- Visual Design Defaults
- Accessibility And Mobile
- Using `@openai/apps-sdk-ui`
- UI Review Red Flags

## Component Planning

For each UI surface, decide:
- viewer vs editor
- single-shot vs multiturn
- inline vs fullscreen vs PiP
- the required fields in `structuredContent`
- the richer widget-only fields in `_meta`
- the follow-up prompts the model should handle after UI interaction

If the component needs a long-lived editing or exploration workflow, plan that before writing the server response contract.

## Surface Selection Rules

### Inline

Use for:
- one compact result
- one decision
- one or two actions

Avoid:
- tabs
- deep drill-downs
- internal scrolling
- complex multistep workflows

### Carousel

Use for:
- 3-8 similar options
- sparse metadata
- visual comparison

Avoid:
- long descriptions
- uneven card structures
- multiple competing CTAs

### Fullscreen

Use for:
- maps
- editors
- deeper browsing
- multiturn workflows that no longer fit inline

Rules:
- keep the conversation model in mind; the composer is still present
- do not clone the full product
- keep the navigation shallow and obvious

### PiP

Use only when the session needs to stay visible while chat continues, such as a live or game-like experience.

Do not use PiP for static content or generic secondary views.

## Visual Design Defaults

Default to the official UI guidance:
- use system colors for text, icons, and structural elements
- use brand accents sparingly
- inherit the system font stack
- keep spacing and radii consistent
- do not place your logo inside the widget body
- avoid gradients or heavy brand treatments that fight the ChatGPT shell

## Accessibility And Mobile

Always plan for:
- WCAG AA contrast
- keyboard focus visibility
- resilient text resizing
- touch targets that work on mobile
- layouts that collapse gracefully inside an iframe
- no hover-only critical interactions

Prefer fewer controls and clearer hierarchy over dense widget chrome.

## Using `@openai/apps-sdk-ui`

If the app uses the official Apps SDK UI package:
- treat it as an accelerator for consistent ChatGPT-native controls, not a substitute for good tool or state design
- verify the current install and component guidance from the package README or official examples before depending on a specific component inventory
- prefer it for common controls, loading states, empty states, and restrained layout primitives

The package is especially helpful when you want:
- accessible controls with consistent defaults
- lightweight loading and empty states
- UI that feels closer to the official examples without rebuilding primitives from scratch

## UI Review Red Flags

Catch and fix:
- more than two real actions in an inline card
- deep navigation inside inline UI
- nested scrolling
- widgets that duplicate the composer
- desktop-only controls
- decorative branding that overwhelms the content
