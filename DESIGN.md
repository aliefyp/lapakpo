---
name: Larisin
description: Pre-order storefronts for home F&B sellers, read like a "PO open" banner hung in front of a warung.
colors:
  ground: "oklch(0.97 0.018 85)"
  ink: "oklch(0.25 0.035 45)"
  ink-soft: "oklch(0.45 0.04 50)"
  line: "oklch(0.87 0.03 75)"
  field: "oklch(0.93 0.03 80)"
  banner: "oklch(0.42 0.12 35)"
  banner-ink: "oklch(0.97 0.018 85)"
  accent: "oklch(0.42 0.12 35)"
  accent-ink: "oklch(0.98 0.01 85)"
  danger: "oklch(0.5 0.19 27)"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 75"
  price:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 75"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
    fontVariation: "'wdth' 87.5"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  button:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.5
  caption:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
rounded:
  none: "0"
  md: "6px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "32px"
components:
  po-banner:
    backgroundColor: "{colors.banner}"
    textColor: "{colors.banner-ink}"
    rounded: "{rounded.none}"
    typography: "{typography.display}"
    padding: "20px 16px"
  po-banner-closed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.none}"
    typography: "{typography.display}"
    padding: "20px 16px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.md}"
    typography: "{typography.button}"
    padding: "0 24px"
    height: "48px"
  button-primary-blocked:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "48px"
  button-add:
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-add-disabled:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  qty-stepper:
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
    height: "44px"
  date-chip:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    size: "64px"
  date-chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.md}"
    size: "64px"
  cart-bar:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    padding: "12px 16px"
  menu-row:
    textColor: "{colors.ink}"
    padding: "16px 0"
  store-mark:
    backgroundColor: "{colors.banner}"
    textColor: "{colors.banner-ink}"
    rounded: "{rounded.md}"
    size: "40px"
  chat-link:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.full}"
    padding: "0 12px"
    height: "40px"
  chat-link-hover:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.full}"
---

# Design System: Larisin

## Overview

**Creative North Star: "The Spanduk PO"**

A Larisin storefront is a pre-order announcement you can order from directly, like the "PO DIBUKA" banner strung in front of a warung. A solid, square-edged strip carries the PO name, the delivery date and the closing deadline; under it, the menu reads like a price board: narrow bold names on the left, big tabular prices on the right, a hairline between rows. The order total lives in one sticky bar at the bottom with a single primary action.

The system is deliberately thin. One type family (Archivo) does all the voicing through its width axis: condensed and heavy for the announcement and for money, normal width for anything read as a sentence. Color is never decided by a component. Every store picks one of six preset themes, and a preset does nothing except fill ten role tokens; markup only ever names roles. That is what keeps the owner's store in front: the banner wears the store's color, the Larisin brand shrinks to a footer attribution.

Density is phone-first and generous to beginners: a single 32rem column, 16px gutters, 44px minimum touch targets, 48px for the primary action. Surfaces are flat. There are no cards and no shadows, with one exception, the sticky cart bar, which earns its lift because it floats over the scrolling menu.

**Key Characteristics:**

- One full-bleed, square-cornered banner strip per PO, filled with the theme's banner color and inverse type; it flips to ink when the PO closes.
- Archivo on its width axis: 75% for PO titles and prices, 87.5% for item names and date numerals, 100% for prose.
- Menu as a price board: flat rows divided by 1px hairlines, prices right-aligned above the stepper, tabular figures everywhere money or quantity appears.
- Ten role tokens, six store presets plus one neutral set; components never carry raw color.
- Flat at rest; the sticky cart bar is the only shadowed object, and it slides in once.

## Colors

The palette is a role set, not a color set: each store preset (and the neutral Larisin set used outside storefronts) fills the same ten roles, and the frontmatter carries the default preset, Krem Klasik (also the fallback for any unknown theme key).

### Primary

- **Brick Banner** (`banner`): the solid field of the PO banner strip, the text-selection highlight and the letter mark that stands in for a missing store logo. It is the store's "spanduk" color; in several presets it equals the accent, in others (Pastel, Coklat Bakery, Ceria) it is a softer or darker field so the banner and the action stay distinct.
- **Brick Action** (`accent`): the primary action and every commit control: the "Lanjut" button, the WhatsApp exit, the "Tambah" outline, the stepper border and glyphs, text links on neutral pages, and the global focus ring.
- **Banner Cream** (`banner-ink`) and **Action Cream** (`accent-ink`): the inverse type set on the banner and on the accent.

### Neutral

- **Cream Paper** (`ground`): the page background, and the inverse type on any ink field.
- **Roasted Brown Ink** (`ink`): body text, item names, prices; also the field of a closed PO banner and of the selected date chip.
- **Muted Cocoa** (`ink-soft`): descriptions, remaining-quota lines, section labels, the header "Chat" link, the footer attribution, disabled control text.
- **Wheat Hairline** (`line`): the 1px dividers between menu rows, the top edge of the cart bar, disabled outlines.
- **Biscuit Field** (`field`): the cart bar, unselected date chips, hover wash on the "Chat" link.

### Semantic

- **Chili Red** (`danger`): quota errors only ("Habis untuk tanggal ini", "Sisa 3, kurangi pesanan", the over-quota warning in the cart bar). Defined once on the neutral set and inherited by every preset.

### Presets

Each preset re-declares the nine theme roles under `[data-theme="…"]` in `src/app/globals.css`; the store shell sets the attribute. Values below are the build's.

| Preset (key)                                   | ground                 | ink                   | banner / banner-ink                          | accent / accent-ink                         |
| ---------------------------------------------- | ---------------------- | --------------------- | -------------------------------------------- | ------------------------------------------- |
| Krem Klasik (`krem-klasik`, default)           | frontmatter            | frontmatter           | frontmatter                                  | frontmatter                                 |
| Pastel (`pastel`)                              | oklch(0.985 0.01 350)  | oklch(0.28 0.06 330)  | oklch(0.83 0.08 350) / oklch(0.26 0.07 330)  | oklch(0.5 0.16 350) / oklch(0.99 0.005 350) |
| Hijau Daun (`hijau-daun`)                      | oklch(0.975 0.012 140) | oklch(0.25 0.045 150) | oklch(0.43 0.11 148) / oklch(0.98 0.015 120) | same as banner                              |
| Coklat Bakery (`coklat-bakery`)                | oklch(0.97 0.012 65)   | oklch(0.24 0.04 45)   | oklch(0.33 0.06 45) / oklch(0.9 0.08 80)     | oklch(0.5 0.13 55) / oklch(0.99 0.01 80)    |
| Minimal Hitam-Putih (`minimal`)                | oklch(1 0 0)           | oklch(0.18 0 0)       | oklch(0.18 0 0) / oklch(1 0 0)               | same as banner                              |
| Ceria (`ceria`)                                | oklch(0.985 0.02 95)   | oklch(0.27 0.09 275)  | oklch(0.83 0.16 85) / oklch(0.25 0.1 275)    | oklch(0.47 0.1 200) / oklch(0.99 0.01 95)   |
| Larisin neutral (`:root`, outside storefronts) | oklch(0.985 0.004 95)  | oklch(0.24 0.02 260)  | oklch(0.32 0.06 262) / oklch(0.98 0.01 95)   | oklch(0.45 0.13 262) / oklch(0.99 0 0)      |

`ink-soft`, `line` and `field` follow each preset's ink and ground hue at the same lightness steps as Krem Klasik (roughly L 0.42–0.47, 0.87–0.90 and 0.93–0.955). All presets are light grounds; the build has no dark mode.

### Named Rules

**The Preset Fills Roles Rule.** A component names roles (`ground`, `ink`, `banner`, `accent`…), never a value. A new preset adds one `[data-theme]` block filling the nine theme roles and changes no markup.

**The Inverted Strip Rule.** The PO banner is a solid field with inverse type: `banner` on `banner-ink` while open, `ink` on `ground` once closed. The swap itself is the "closed" signal.

**The One Action Rule.** `accent` belongs to the act of ordering (add, step, continue, ask the owner) and to focus. Nothing decorative takes it.

## Typography

**Display Font:** Archivo (variable, with the `wdth` axis loaded via next/font), falling back to ui-sans-serif, system-ui, sans-serif
**Body Font:** Archivo (same family)

**Character:** One grotesque doing two voices. Condensed to 75% and set at 800 it becomes a hand-painted banner; at normal width it is a plain, friendly reading face. The width shift, not a second family, separates announcement from information.

### Hierarchy

- **Display** (800, 2.75rem, line-height 0.95, -0.025em, uppercase, width 75%): the PO title in the full banner on the PO page, and "PO tutup" when closed. Balanced wrapping.
- **Headline** (800, 1.875rem, 0.95, -0.025em, uppercase, width 75%): the PO title in compact banners on the store's PO list; the not-found heading uses the same size and width without uppercase. Under a closed display line, the PO name drops to 700, 1.25rem, uppercase, width 75%.
- **Price** (800, 1.5rem, line-height 1, width 75%, tabular figures): every menu price and the cart total.
- **Title** (700, 1.125rem, 1.25, width 87.5%): menu item names. Date-chip numerals use the same 87.5% width at 700, 1rem. The store name in the header is 700, 1.125rem at normal width (it is the owner's brand, not a banner).
- **Body** (400, 1rem, 1.5): store and PO descriptions, empty-state sentences (1.125rem for the "no PO open" message).
- **Body small** (400, 0.875rem): item descriptions, remaining-quota lines, the item count in the cart bar. The banner meta line ("Kirim Sab, 24 Okt · Tutup Jum, 6 Nov 13.57 WIB") is 500, 0.95rem, line-height 1.375, with each part kept unbroken.
- **Label** (600, 0.875rem, `ink-soft`): control and group labels such as "Pilih tanggal kirim" and "PO sebelumnya". Sentence case, no tracking.
- **Button** (700, 1.125rem): the primary "Lanjut"; secondary controls use 700 or 600 at 1rem.
- **Caption** (400, 0.75rem, `ink-soft`): the footer attribution only.

### Named Rules

**The Width Axis Rule.** 75% width is for the announcement and for money (PO titles, prices, totals). 87.5% is for names you scan (menu items, date numerals). Anything read as a sentence stays at 100%. Width is set with `font-stretch`, which drives Archivo's `wdth` axis.

**The Tabular Money Rule.** Prices, totals and quantities always use tabular figures so the price column and the stepper count do not jitter.

## Layout

A single centered column, max 32rem (512px), with a 16px side gutter on every block. The store header (40px logo or letter mark, store name, "Chat" link) sits at 12px vertical padding. The PO banner runs edge to edge: on phones the column already fills the screen; from 768px up it breaks out to the full viewport width (`margin-inline: calc(50% - 50vw)`) while its text stays aligned to the column.

Rhythm is built from 8, 12, 16 and 20px: 20px banner padding, 16px menu-row padding, 12px gap between photo, text and price column, 8px between date chips and between stacked compact banners, 32px before the "PO sebelumnya" group. The date chips scroll horizontally with snap and a 16px scroll padding; the scrollbar is hidden on phones and thin on desktop, where a ground-colored fade on the right edge hints at more dates.

The column is a flex column that fills the viewport height, so the menu section grows and the cart bar sticks to the bottom (respecting the safe-area inset) with the attribution footer below it.

### Named Rules

**The Price Board Rule.** A menu row is text on the left (name, description, quota) and a right-aligned column on the right: price on top, the add control under it. An optional 80px square photo leads the row; it is never a hero.

## Elevation & Depth

Flat by default. Depth comes from solid fields (the banner strip, the cart bar's `field` fill against `ground`) and from 1px hairlines, not from shadows.

### Shadow Vocabulary

- **Sticky lift** (`box-shadow: 0 -6px 16px -10px rgb(0 0 0 / 0.25)`): the cart bar only, cast upward onto the menu it covers.

### Named Rules

**The One Shadow Rule.** The sticky cart bar is the only shadowed element. Rows, chips, banners and buttons stay flat.

## Shapes

Two corner values do all the work. The PO banner is square (0) and full bleed: a strip, not a card. Everything you touch, plus thumbnails, is gently rounded at 6px: buttons, the stepper, date chips, the store logo or letter mark, menu photos. The header "Chat" link is the one pill (fully rounded), a quiet ghost link rather than a button. Outlined controls use a 2px border; dividers are 1px.

### Named Rules

**The Square Strip Rule.** The banner never gets corners, insets or a border. Rounding belongs to things you press.

## Components

### Buttons

Solid, square-ish and unmissable; one primary per screen.

- **Shape:** gently rounded (6px).
- **Primary ("Lanjut", "Tanya owner via WhatsApp"):** `accent` fill, `accent-ink` type, 700 weight, 48px tall, 24px horizontal padding; the WhatsApp variant spans the full cart bar with a 20px message icon.
- **Blocked primary:** when the cart is over quota, "Lanjut" becomes a non-interactive `ground` box with a 2px `line` border and `ink-soft` type, and the danger message above it explains why.
- **Add ("Tambah"):** 2px `accent` outline, `accent` type, 700, 44px tall, 16px padding. Disabled (sold out): `line` border, `ink-soft` type.
- **On-banner exit ("Tanya owner via WhatsApp" on a closed compact banner):** `ground` fill, `ink` type, 600, 44px.
- **Focus:** global 2px `accent` outline at 2px offset on every focusable element. No hover color shifts on solid buttons.

### Quantity Stepper

Replaces "Tambah" once the quantity is 1 or more: a 2px `accent`-bordered, 6px-rounded group of a 44px minus button, a centered tabular count (700, 1.125rem, live region) and a 44px plus button. Plus disables at the remaining quota (glyph drops to `line`).

### Chips (Date picker)

- **Style:** 64px square, 6px radius, weekday in 0.75rem over the day-and-month at 700 and 87.5% width. Unselected: `field` fill, `ink` type.
- **State:** selected chip inverts to `ink` fill with `ground` type and carries `aria-current="date"`. Only shown for range-mode POs.

### Lists (Menu rows)

- **Divider:** 1px `line` bottom border between rows, none after the last.
- **Padding:** 16px vertical, 12px gaps; no background, no card.
- **Quota line:** `ink-soft` "Sisa N", switching to `danger` at 600 when sold out or over quota.

### Navigation (Store header)

Logo (or a 40px `banner` letter mark with the store's initial at 800), the store name truncated to one line, and a "Chat" ghost pill (`ink-soft`, 600, 0.875rem, 40px tall, `field` wash on hover) linking to the owner's WhatsApp.

### PO Banner (signature)

The spanduk. Full-bleed strip, square, 20px vertical padding. Open: `banner` field, display title, then the meta line "Kirim … · Tutup … WIB". Closed: `ink` field, "PO tutup" as the display line, the PO name beneath it, "Sudah tutup …" in the meta line, and a way out to the owner on WhatsApp. On the store's PO list the banner is compact (headline size, h2) and the whole strip is a link with an underlined "Lihat menu" and chevron.

### Cart Bar (signature)

Sticky to the bottom of the column, `field` fill, 1px `line` top edge, the sticky-lift shadow. Left: "N item" in body small over the total in the price style. Right: the primary "Lanjut". Appears only when something is in the cart (or the PO is closed, where it holds the WhatsApp exit), sliding up from below in 240ms on `cubic-bezier(0.16, 1, 0.3, 1)`, only under `prefers-reduced-motion: no-preference`.

### Attribution footer

Centered caption in `ink-soft`: "Dibuat dengan Larisin oleh bitbaki.com", the link underlined. Required on every buyer and owner page and never larger or louder than this.

## Do's and Don'ts

### Do:

- **Do** set PO titles uppercase at 800 weight, 75% width, line-height 0.95 and -0.025em tracking, on a full-bleed square banner strip.
- **Do** set every price and total in the price style (800, 75% width, tabular figures), right-aligned above the add control.
- **Do** flip the banner to `ink` on `ground` and lead with "PO tutup" when a PO closes, and always give a WhatsApp way out to the owner.
- **Do** reference role tokens only (`ground`, `ink`, `ink-soft`, `line`, `field`, `banner`, `banner-ink`, `accent`, `accent-ink`, `danger`), so any of the six presets restyles the page without markup changes.
- **Do** keep touch targets at 44px minimum and the primary action at 48px, inside a 32rem column with 16px gutters.
- **Do** gate entrance motion behind `prefers-reduced-motion` (`motion-safe`).

### Don't:

- **Don't** put menu items or POs in cards or tiles; menu rows are flat and separated by 1px `line` hairlines.
- **Don't** add shadows to anything but the sticky cart bar.
- **Don't** round, inset or border the PO banner.
- **Don't** write raw colors (hex, Tailwind palette colors, black/white alphas) in components; add or adjust a role token instead.
- **Don't** introduce a second typeface; vary Archivo's width and weight instead.
- **Don't** spend `accent` on decoration; it marks ordering actions and focus.
- **Don't** let Larisin or bitbaki.com branding appear on a storefront anywhere but the caption-size footer attribution.
