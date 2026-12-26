---
name: "Lume — Design System"
description: "Warm ivory and terracotta editorial design system for a calm, distraction-free mobile EPUB reader."
---

## Overview

**Lume** is a calm, distraction-free mobile EPUB reader built for sustained reading without visual noise. Its visual personality draws from **Minimalism** and **Crisp Editorial** print craft: warm ivory paper surfaces, deep charcoal-sepia ink, and restrained terracotta accents that step back the moment a chapter begins.

The target audience is everyday mobile readers who want to open an EPUB and read immediately—without social feeds, cluttered toolbars, or gamification. Every surface prioritizes typographic clarity, generous margins, and quiet tactile feedback.

## Colors

The palette pairs a warm ivory paper ground (`#FDF9F3`) with a grounded terracotta primary (`#953414` / `#B54B2A`) and amber-ochre secondary (`#8F4E00`) for active reading progress and bookmarks.

- **Primary:** Used sparingly for active bookmark states, chapter progress indicators, and primary sheet actions.
- **Surfaces:** Warm neutral paper tiers (`surface`, `surface-container-low`, `surface-container`) separate reading canvas from slim control bars and modal sheets without heavy borders.
- **Mode Polarity:** Light paper mode is the default for daytime reading; **Sépia** provides a warm aged-paper canvas (`#F1EDE7` / `#F5EFE4`) for extended low-glare reading; dark mode uses a deep warm charcoal (`#141310`) rather than pure black to prevent halation.
- **Highlights:** Four editorial highlight hues (`amber`, `terracotta`, `olive`, `teal`) each define a soft `fill` background paired with a crisp `accent` side bar across `light`, `sepia`, and `dark` themes, maintaining >= 4.5:1 text contrast.

```yaml
colors:
  accent: "#D9822B"
  light:
    primary: "#953414"
    on-primary: "#FFFFFF"
    primary-container: "#B54B2A"
    on-primary-container: "#FFEAE5"
    secondary: "#8F4E00"
    on-secondary: "#FFFFFF"
    secondary-container: "#FEA047"
    on-secondary-container: "#6D3A00"
    tertiary: "#005C71"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#007691"
    on-tertiary-container: "#D8F3FF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FDF9F3"
    on-background: "#1C1C18"
    surface: "#FDF9F3"
    surface-dim: "#DDDAD4"
    surface-bright: "#FDF9F3"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F7F3ED"
    surface-container: "#F1EDE7"
    surface-container-high: "#EBE8E2"
    surface-container-highest: "#E6E2DC"
    on-surface: "#1C1C18"
    surface-variant: "#FBDCD3"
    on-surface-variant: "#57423C"
    outline: "#8A726B"
    outline-variant: "#DEC0B8"
    inverse-surface: "#31302D"
    inverse-on-surface: "#F4F0EA"
    inverse-primary: "#FFB59F"
  sepia:
    primary: "#8C3316"
    on-primary: "#FFFFFF"
    secondary: "#7D480A"
    on-secondary: "#FFFFFF"
    background: "#F1EDE7"
    on-background: "#2D241C"
    surface: "#F1EDE7"
    surface-container-lowest: "#F8F4EE"
    surface-container-low: "#EBE5DC"
    surface-container: "#E5DDD2"
    surface-container-high: "#DDD4C7"
    surface-container-highest: "#D4C9BA"
    on-surface: "#2D241C"
    surface-variant: "#F4CFC4"
    on-surface-variant: "#5F4E42"
    outline: "#8A7768"
    outline-variant: "#CFC2B2"
  dark:
    primary: "#FFB59F"
    on-primary: "#5F1600"
    primary-container: "#B54B2A"
    on-primary-container: "#FFEAE5"
    secondary: "#FFB77A"
    on-secondary: "#4C2700"
    secondary-container: "#AC5E00"
    on-secondary-container: "#FFF7F3"
    tertiary: "#7DD2F0"
    on-tertiary: "#003543"
    tertiary-container: "#007691"
    on-tertiary-container: "#D8F3FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#141310"
    on-background: "#E6E2DC"
    surface: "#141310"
    surface-dim: "#141310"
    surface-bright: "#3A3935"
    surface-container-lowest: "#0F0E0B"
    surface-container-low: "#1C1C18"
    surface-container: "#20201C"
    surface-container-high: "#2B2A26"
    surface-container-highest: "#363531"
    on-surface: "#E6E2DC"
    surface-variant: "#57423C"
    on-surface-variant: "#DEC0B8"
    outline: "#A58B84"
    outline-variant: "#57423C"
    inverse-surface: "#E6E2DC"
    inverse-on-surface: "#31302D"
    inverse-primary: "#A33E1E"
  highlights:
    light:
      amber:
        fill: "#FCECC9"
        accent: "#B87414"
      terracotta:
        fill: "#FBDCD3"
        accent: "#953414"
      olive:
        fill: "#E8EED6"
        accent: "#5A6B2C"
      teal:
        fill: "#D8EEF2"
        accent: "#005C71"
    sepia:
      amber:
        fill: "#F5DFB5"
        accent: "#9E5E0B"
      terracotta:
        fill: "#F4CFC4"
        accent: "#8C3316"
      olive:
        fill: "#DFDFC2"
        accent: "#526127"
      teal:
        fill: "#CEE2E4"
        accent: "#0C5A6B"
    dark:
      amber:
        fill: "#3E3019"
        accent: "#E5A94C"
      terracotta:
        fill: "#47271E"
        accent: "#E88B6E"
      olive:
        fill: "#2F351F"
        accent: "#A8BD6B"
      teal:
        fill: "#1B363D"
        accent: "#6BBFD4"
```

## Typography

A three-role pairing separates literary prose from interface controls:

- **Crimson Pro** (`headline`, `prose`): Old-style serif with generous proportions and gentle stroke contrast for chapter titles and long-form book paragraphs.
- **Commissioner** (`body`, `label`): Humanist sans-serif for slim navigation bars, chapter lists, and font-size controls.
- **Spline Sans Mono** (`mono`): Clean tabular numerals for page counts, reading percentages, and chapter numbers.

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Commissioner"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  prose-lg:
    fontFamily: "Crimson Pro"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0px
  prose-md:
    fontFamily: "Crimson Pro"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 29px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first single-column layout (`390px` base) with generous horizontal reading margins (`24px`) so prose lines stay comfortable at 45–65 characters. A strict `4px` / `8px` spacing scale keeps slim top/bottom bars compact (`gutter-sm`, `gutter-md`) while giving book text ample vertical breathing room.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

**Crisp Editorial** flatness: hierarchy comes from subtle `1px` `outline-variant` hairlines and quiet tonal shifts (`surface` to `surface-container-low` / `surface-container`) rather than heavy drop shadows. Modal sheets and inline expandable control panels use a crisp `1px` border and a soft, low-opacity scrim over the reading page.

## Shapes

Clean `8px` (`DEFAULT`) corners for interactive controls, segmented buttons, and list rows; `16px` (`lg`) for bottom sheets and expandable panels; `9999px` (`full`) for compact pill indicators and slider thumbs.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is quiet and immediate. Button presses and bookmark toggles settle in `120ms`, while inline font panels and the table-of-contents sheet enter smoothly in `220ms` with an ease-out deceleration curve. Nothing loops or bounces.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Calm, literary, concise Portuguese. Interface labels stay unobtrusive and direct (e.g., *Sumário*, *Marcadores*, *Tamanho do texto*, *Capítulo 4*).
- **Capitalisation:** Sentence case for all buttons, sheet headers, and empty states.
- **Numbers & Progress:** Page indicators and percentages use tabular numerals (`p. 68 de 240`, `28%`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Slider** → `@components/slider.html` — `slider-continuous`, `slider-discrete`, `slider-range`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
