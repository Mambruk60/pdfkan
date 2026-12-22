# pdfkan components

Every block lists the states the recon saw plus the ones it should have. Sizes in px, colours by token role, screens by recon ID (S01-S24).

## Button (primary)

```
Button
  variants  primary, secondary, ghost, danger
  sizes     md 44px (bottom action), lg 52px (full-width mobile action)
  states    default, hover (bg accent + 4% darker), active (scale .99),
            focus-visible (2px ring, focus), disabled (opacity .45, no pointer),
            loading (spinner replaces icon, label kept)
  tokens    primary: bg accent, text on-accent, radius md, font sm/600, tracking .04em
            secondary: bg surface, text text, border border
            ghost: transparent, text muted; danger: bg transparent, text danger, border danger/40
  a11y      real <button>; disabled uses aria-disabled and stays focusable while processing;
            loading announces via aria-busy and keeps the label for screen readers
  used on   all tool screens (fixed bottom), S02 result
```

## Icon button

```
IconButton
  variants  header actions (theme, history, back, close)
  sizes     sm 32px, md 40px
  states    default, hover (bg surface-2), focus-visible, disabled
  tokens    text muted, radius pill, icon 20px stroke 1.75
  a11y      always an aria-label ("Switch theme", "Open activity", "Back")
  used on   S01-S20 header
```

## Header bar

```
HeaderBar
  variants  home (menu + about + theme + history), tool (back + tool switcher + same actions)
  sizes     height 64px, sticky top, z-40
  states    scrolled (border-b border), top (transparent)
  tokens    bg bg/85 blur, border border, font mono/xs uppercase for menu labels
  a11y      <header>, nav landmark for the menu, skip link to main
  used on   S01-S24
```

## Search input

```
SearchInput
  sizes     md 44px, full width up to 480px
  states    empty (placeholder), focus (ring focus), typed, no-results (helper text under grid)
  tokens    bg surface, border border, radius pill, text base, icon muted
  a11y      type="search", label "Search tools", clears with Escape
  used on   S01
```

## Category pill

```
CategoryPill
  variants  ALL, EDIT, SECURE, CONVERT, OPTIMIZE
  sizes     h 32px, px 12
  states    active (bg text, text bg), inactive (bg surface, text muted), hover, focus-visible
  tokens    radius pill, font xs/600 uppercase, tracking .08em
  a11y      a filter group: role="group" aria-label "Filter tools by category",
            aria-pressed on each pill
  used on   S01
```

## Tool card

```
ToolCard
  sizes     min-h 120px, grid 1 / 2 / 3 columns at sm / md / lg
  states    default, hover (border accent-strong/40, translateY -2px), focus-visible
  tokens    bg surface, border border, radius lg, padding 20,
            icon tile 40px bg accent-subtle text accent-strong, title base/600, desc sm muted
  a11y      a link (<a href="#/merge">) not a div; the whole card is one target
  used on   S01
```

## Dropzone

```
Dropzone
  variants  with hint line, bare (Signature)
  sizes     full width, min-h 220px
  states    idle, drag-over (desktop: border accent-strong, bg accent-subtle),
            disabled, error (border danger + message)
  tokens    border 1.5px dashed border-input, radius xl, bg transparent,
            icon circle 56px bg accent-subtle text accent-strong,
            title base/600, hint sm muted
  a11y      a <button> that opens the file picker; also accepts real drag-and-drop;
            the hidden <input type=file> carries accept/multiple;
            error text linked with aria-describedby
  used on   S02-S18 empty states
```

## File card

```
FileCard
  variants  pdf (thumbnail), image (thumb), encrypted (lock badge)
  sizes     row h 88px
  states    default, dragging (shadow pop, opacity .9), unlocking (spinner),
            error (border danger, named reason)
  tokens    bg surface, border border, radius lg, thumb 40x52 white,
            name sm/600, meta xs muted
  a11y      a list item inside aria-label "Selected files"; remove is a labelled icon
            button ("Remove sample.pdf"); drag handle has keyboard alternatives
            (Move up / Move down in a menu)
  used on   S02, S03-S06, S14, S15, S17
```

## Segmented control

```
Segmented
  variants  2 options (mode: one document / separate files, JPG / PNG),
            3 options (strategy, DPI)
  sizes     h 48px
  states    selected (bg accent-subtle, border accent-strong, text accent-strong),
            unselected (bg surface, border border, text muted), focus-visible, disabled
  tokens    radius md, font xs/700 uppercase, two-line label allowed (value + caption)
  a11y      role="radiogroup" with role="radio" aria-checked, arrow-key navigation
  used on   S03, S05, S14, S17
```

## Text input

```
TextInput
  sizes     md 44px
  states    default, focus, filled, error, disabled
  tokens    bg bg, border input, radius md, text base, placeholder muted
  a11y      a visible <label> above (uppercase xs/600 muted), error via aria-describedby
  used on   S02-S17 (output filename, range field)
```

## Password field

```
PasswordField
  sizes     md 44px
  states    empty, typed (masked dots), revealed (eye toggle), error (wrong password)
  tokens    as TextInput; value never rendered in the DOM (value=<hidden> in the a11y tree)
  a11y      show/hide button labelled "Show password"; never autocomplete off without reason;
            never log the value
  used on   S04, S06
```

## Combobox

```
Combobox
  variants  history limit (5/10/20/50/Unlimited)
  sizes     md 40px
  states    closed, open, selected
  tokens    bg surface, border border, radius md
  a11y      native <select> unless the design needs custom options
  used on   S20
```

## Toggle switch

```
Switch
  sizes     w 44 h 24
  states    on (bg accent-strong), off (bg border), focus-visible, disabled
  tokens    thumb bg bg, radius pill, transition base
  a11y      role="switch" aria-checked, label from the row heading
  used on   S20 (haptics, auto-download, auto-wipe)
```

## Page thumbnail

```
PageThumb
  variants  selectable (checkbox overlay), rotatable, draggable, signature placement
  sizes     grid min 96px wide, aspect A4
  states    default, selected (border accent-strong, check badge), dragging,
            hover (rotate affordance), disabled
  tokens    bg white, border border, radius sm, badge 20px bg accent-strong text on-accent
  a11y      a checkbox per page ("Page 3 selected"), or a listbox with drag reorder
            plus Move left/right buttons
  used on   S03, S07, S08, S12
```

## Result card

```
ResultCard
  states    success (banner + filename + actions), empty (nothing until processing ends)
  tokens    banner: bg success/10, text success, radius md
            filename row: bg surface, border border, radius md, mono/sm
  a11y      the banner is role="status" ("PDFs merged successfully"); the filename is
            an editable input; actions are labelled buttons
  used on   S02, S04 (every tool after processing)
```

## Toast

```
Toast
  variants  success, error, info
  sizes     max-w 420px, top-center
  states    enter, visible, exit (auto-dismiss 4s; errors stay 6s or until dismissed)
  tokens    bg surface, border border, radius md, shadow pop,
            icon success / danger, text sm
  a11y      role="status" for success, role="alert" for errors; pause on hover/focus
  used on   global
```

## Activity sidebar

```
ActivityPanel
  variants  panel (right sidebar), empty
  sizes     w 320px, full height on desktop; sheet from the right on mobile
  states    open, closed, entry hover, entry menu (open/share/delete per release notes)
  tokens    bg bg, border-l border, heading mono/xs uppercase,
            entry: filename sm/600, tag xs accent-strong, time xs muted
  a11y      role="complementary" labelled "Activity"; close button; each entry is a
            list item with an actions menu
  used on   S22, all screens
```

## Menu (All tools / tool switcher)

```
Menu
  variants  all tools (home), tool switcher (in a tool)
  sizes     w 320, max-h 70vh scroll
  states    closed, open, item hover, section headers
  tokens    bg bg, border border, radius lg, shadow pop,
            section label mono/xs accent-strong, item title sm/600 + desc xs muted
  a11y      role="menu" with roving tabindex, Escape closes, focus returns to trigger
  used on   S23, S24
```

## Footer

```
Footer
  variants  home only (hidden in tools on mobile)
  tokens    border-t border, text xs muted, link columns "Protocol" and "Ecosystem"
  a11y      <footer> with nav lists
  used on   S01, S19
```

## Empty state

```
EmptyState
  variants  no tools matched, no recent files, no images embedded
  tokens    heading lg/600, body sm muted, action button secondary
  a11y      one heading, the action is the only focus target
  used on   S01, S22, S16
```

## Skeleton

```
Skeleton
  variants  text line, card, thumbnail grid, activity row
  sizes     text: h 12, w 60-100%; card: h 120; thumb: aspect A4
  states    loading (shimmer), static (prefers-reduced-motion)
  tokens    bg skeleton, gradient surface-2, radius sm/md/lg, animation shimmer 1.6s
  a11y      aria-hidden on the shapes; the container carries role="status" and a
            visually hidden label ("Loading tools"); never the only feedback for
            an action that can fail
  used on   S01 (tool grid), S14/S17 (page previews), S22 (history)
```
