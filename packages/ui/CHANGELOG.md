# @inglorious/ui

## 10.6.0

### Minor Changes

- `NotificationPreferences` takes `channels` on a kind, the channels it can arrive on. The others show no checkbox.

## 10.5.3

### Patch Changes

- The × of a removable `Chip` has an accessible name, "Remove" unless `removeLabel` gives another.

## 10.5.2

### Patch Changes

- A required `Checkbox` shows the same mark after its label as the other fields: an app that added its own can drop it. In the Inglorious theme, `Typography` headings have the theme's heading font.

## 10.5.1

### Patch Changes

- Fix a `Dialog` opened again right after closing: the late `close` event of the first time no longer closes it.
- Fix the rows of a `List` with `hasWideLinks` inside a `Card` with `hasWideLink`: each row opens its own link again.

## 10.5.0

### Minor Changes

- Add `onRemove` to `Avatar`: an × in the corner of a picture removes it. The profile page of `create-app` uses it in place of a button.
- Add `hasWideLink` to `Card` and `hasWideLinks` to `List`: the link in a card's title, or in an item's primary text, answers everywhere on the card or row, except on its other controls.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.46.0

## 10.4.0

### Minor Changes

- Add `towardsTab` to `@inglorious/ui/view-transitions`, a `direction` for `withTransitions` that slides towards the tab that was tapped.

## 10.3.0

### Minor Changes

- `handleCrop` from `@inglorious/ui/crop-dialog` gives an entity the handlers of a picture chosen, cropped and saved, and a cropper without a label takes its dialog's title. `Chat` shows avatars beside messages: `userAvatar`, `assistantAvatar`, or each message's `avatar`.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.45.0

## 10.2.1

### Patch Changes

- - `List` lets clicks bubble, so a router opens the links inside its items without reloading the page. A click on an action, the toggle or a nested item still doesn't trigger the row.
  - `Stepper` marks the active step with `aria-current="step"`.
  - A neutral `Alert` is a `note` instead of an `alert`, so screen readers don't announce it as urgent. Pass `role` to choose another.

## 10.2.0

### Minor Changes

- Add `isWrapping` to `DescriptionList`, which shows long values in full instead of cutting them to one line.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.44.0

## 10.1.1

### Patch Changes

- Stop a closed Drawer from casting its shadow on the edge of the page

## 10.1.0

### Minor Changes

- New components, which take props and know nothing of the backend:

  - `DescriptionList` and `Stat`, in Data Display: labels with their values in a `<dl>`, and a figure with its label, a button with `onClick`.
  - `PasswordInput`, in Controls: an Input for a password with a button that shows it as text while `isVisible`, through `onVisibilityToggle(isVisible)`, keeping the caret in the field.
  - `SignInForm`, in Patterns: one step of signing in, signing up or resetting a password, with its title, a message with a way back, the fields, the error, the submit button and the other actions. `onSubmit` receives the form's data.
  - `NotificationList`, in Patterns: an inbox, each notification with its icon, text, time and a dot while unread, through `onOpen(id)` and `onMarkAllRead()`.
  - `NotificationPreferences`, in Patterns: which notifications arrive on which channel, a table of kinds by channels with a row that mutes a whole channel, through `onChange({ channel, kind, isOn })`.
  - `PromptBar`, in Patterns: a question in a Snackbar, such as whether to turn on push notifications, answered through `onAsk()` and `onDecline()`.
  - `UpdateRequired`, in Patterns: the page that stands in for an app too old to run, with a button that updates it through `onUpdate()`.
  - `SignInOptions`, in Patterns: a button for each provider, with its logo, and one for a passkey, under an "or" divider, through `onProvider(id)` and `onPasskey()`.

  `ConnectedAccounts` spaces its accounts further apart by default: `--iw-connected-accounts-gap` is `--iw-space-4`.

  `Avatar` takes a `name`: without `initials`, they are the first letters of its first and last words, and without `alt` it names the avatar.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.43.0

## 10.0.0

### Major Changes

- A new Patterns category gathers the components that make whole pieces of an app out of the others, with their styles in `@inglorious/ui/patterns.css`:

  - `ConnectedAccounts` (new): the outside accounts a person signs in with, each a switch with its logo and which account it is, through `onConnect(id)` and `onDisconnect(id)`.
  - `PasskeyList` (new): the account's passkeys, each with when it was added and a Remove button, and a button that adds one from this device, through `onAdd()` and `onRemove(id)`.
  - `Chat`, from Data Display.
  - `ConsentBanner` and `CropDialog`, from Feedback.

  Like every component, they take props and know nothing of the backend.

  To migrate: the styles of `Chat`, `ConsentBanner` and `CropDialog` are no longer in `data-display.css` and `feedback.css`. An app that imports those category files and uses these components also imports `@inglorious/ui/patterns.css`. The per-component imports, such as `@inglorious/ui/chat` and `@inglorious/ui/chat.css`, and `all.css` are unchanged.

## 9.23.1

### Patch Changes

- Keep functions out of attributes, where a Content Security Policy blocks them as inline event handlers.

  - `@inglorious/web`: `spread()` sets a function only as a property of the element, never as an attribute.
  - `@inglorious/ui`: `BottomNavigation` no longer spreads `onChange` onto its `<nav>`, and `List` no longer spreads `onItemClick`, `onItemToggle` and `toggleLabel` onto its list.

- Updated dependencies
  - @inglorious/web@6.40.1

## 9.23.0

### Minor Changes

- - `@inglorious/ui`: `Button` (and `IconButton`, `Fab`, `ButtonGroup`) takes `color: "contrast"`, black on a light theme and white on a dark one in every theme, as Sign in with Apple asks. `Switch` takes `labelPlacement: "start"` and `isFullWidth`, for a settings row with the label first and the switch at the end, and its `label` and `description` take markup, such as an icon beside the words.
  - `@inglorious/create-app`: with `--ui`, the sign-in buttons show the providers' logos in their colors, from `@iconify-icons/logos`, Apple's button is black or white with `color: "contrast"`, and the ways to sign in are switches, on for each provider the account signs in with.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.39.0

## 9.22.2

### Patch Changes

- `Flex` imports `staticHtml` from `@inglorious/web/rendering/static`, the new subpath in `@inglorious/web` 6.34.0; docs and stories point at the new subpaths.

## 9.22.1

### Patch Changes

- Extra props passed to a component, such as `href`, `id`, `aria-label` or `data-*`, are now in the server-rendered markup. They used to be set only once the page ran in the browser, so a static site shipped links without their `href` and landmarks without their label. A lowercase name with a string, number or boolean value is rendered as an attribute; properties, style objects and camelCase names are still set in the browser, as before. `Icon` renders its `role`, `aria-label` and `aria-hidden` on the server too. Components now use the `spread` directive from `@inglorious/web`.
- Updated dependencies
  - @inglorious/web@6.33.0

## 9.22.0

### Minor Changes

- Add `ConsentBanner`, a non-blocking banner that asks for consent, such as to analytics. Accepting and rejecting look the same, and closing it rejects. It pairs with `createAnalytics` from `@inglorious/web/analytics`: open it while the entity `isAsking`, and answer with `analyticsConsent`.

  ```js
  import { ConsentBanner } from "@inglorious/ui/consent-banner"

  ConsentBanner.render({
    isOpen: entity.isAsking,
    title: "Your privacy, your choice",
    message: "May we measure how you use the app?",
    onAccept: () => api.notify(`#${entity.id}:analyticsConsent`, true),
    onReject: () => api.notify(`#${entity.id}:analyticsConsent`, false),
  })
  ```

- Themes no longer load their fonts from Google Fonts on their own. The import moved to a stylesheet of each theme's own, so an app can self-host the fonts, and no request reaches Google before its visitors consent to anything:

  ```js
  import "@inglorious/ui/themes/inglorious.css"
  import "@inglorious/ui/themes/inglorious-fonts.css"
  ```

  There is one for every theme with web fonts: `inglorious-fonts.css`, `material-ui-fonts.css`, `material-3-fonts.css`, `ios-18-fonts.css` and `ios-26-fonts.css`. An app that imports a theme without its fonts stylesheet, and doesn't declare the fonts itself, falls back to the system fonts: add the import to keep the old look.

### Patch Changes

- The dashboard example's Primitives section is now called Components, and it lists every component, adding Chip Picker, Chat, Lightbox, Virtual List, Action Sheet, Confirm Dialog, Consent Banner, Crop Dialog, Load Status, Pull to Refresh and Toast, each with a live example.

## 9.21.1

### Patch Changes

- A remote `Combobox` shows a term added with `isCreatable` as typed, not as `Add "term"`, and `valueSet` drops the chosen options the new value no longer holds.

## 9.21.0

### Minor Changes

- `Combobox` takes `isRemote` for options that come from outside one search at a time, such as a geocoder's: they are listed as given, `optionsSet` keeps the search, the chosen options stay in `selectedOptions` so their labels show, and closing empties the results.

  On a remote `Combobox`, `changeEvent`'s payload also carries the chosen `options` whole.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.32.0

## 9.20.5

### Patch Changes

- `LightboxStep` (`1 | -1`) is exported and types `onStep`.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.9.4
  - @inglorious/utils@5.4.4
  - @inglorious/web@6.31.6

## 9.20.4

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance
- Updated dependencies [f864aa1]
  - @inglorious/store@12.9.3
  - @inglorious/utils@5.4.3
  - @inglorious/web@6.31.5

## 9.20.3

### Patch Changes

- `VirtualList` notifies `scroll` with `{ scrollTop }` and `itemMeasure` with `{ itemHeight }`, plain data in place of DOM elements.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.7.0
  - @inglorious/web@6.30.0

## 9.20.2

### Patch Changes

- Imports follow `@inglorious/web` grouping its device features under `@inglorious/web/device`.
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/web@6.29.0

## 9.20.1

### Patch Changes

- Imports and docs follow `@inglorious/web` moving its native modules under `@inglorious/web/native`.
- Updated dependencies
  - @inglorious/web@6.28.0

## 9.20.0

### Minor Changes

- Bottom sheets, snackbars and toasts move above the on-screen keyboard and bottom navigation hides while it's up, with `watchKeyboard` from `@inglorious/web/keyboard`. `PullToRefresh` ticks with `haptics.selection()` from `@inglorious/web/haptics` when letting go would refresh.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.23.0

## 9.19.0

### Minor Changes

- Mobile gestures. A `sheet` dialog that can be closed now has a handle, and below 48rem follows the finger down from it or the header, closing when dragged past a third of its height or flicked. `ActionSheet` lists choices about one thing, with cancel set apart; picking one runs it and closes the sheet. `PullToRefresh` wraps scrolling content and calls `onRefresh` when pulled down from the top and let go, keeping its spinner while `isRefreshing`.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.22.0

## 9.18.2

### Patch Changes

- ChipPicker's and RadioGroup's legends and hints look like a field's label and hint, with the same weight, size, color and spacing as Input and Combobox.

## 9.18.1

### Patch Changes

- Avatar names its initials with `alt` (as an image), and an empty `alt` hides them from assistive tech.

## 9.18.0

### Minor Changes

- `Toast` is now also an entity type: register it, add an entity such as `toasts: { type: "Toast" }`, render it once, and show toasts from anywhere with `api.notify("#toasts:show", { message, color })`. The entity keeps at most `max` toasts (3 by default), and handles `close(id)` and `clear()`. A type extending it with an `open` handler makes toasts clickable.

  The props renderer is now `Toast.renderToaster(props)`: `Toast.render` takes the entity.

## 9.17.0

### Minor Changes

- New `Toast` component: a stack of toasts in a corner of the screen that take a role colour (`primary`, `success`, `error` and so on) and close themselves after a duration, paused while hovered or focused. Toasts that arrive together slide in one after the other, and closing one, by its button or its timer, slides it out and lets the others close the gap before `onClose(id)` is called. `@inglorious/ui/toast` and `@inglorious/ui/toast.css`.

## 9.16.0

### Minor Changes

- Every theme now meets WCAG AA contrast in light and dark mode.

  Each role (`primary`, `secondary`, `success`, `warning`, `error`, `info`) has these tokens, set by every theme:

  - `--iw-color-{role}`: the fill
  - `--iw-color-{role}-hover` and `--iw-color-{role}-active`: the fill on hover and press
  - `--iw-color-{role}-text`: text on the fill
  - `--iw-color-{role}-emphasis`: the role colour as text or an outline on the page background

  Solid Badges, Avatars, Chips, Buttons, App Bars and Pagination use `-text`. Outline and ghost Buttons, outline Badges, Alerts, Links, Breadcrumbs, Tabs, Bottom Navigation and form error messages use `-emphasis`. `secondary` is now a real role in every theme instead of a fixed gray.

  Some theme colours changed to reach AA. iOS fills are darker under white text, and warning and info use black text. Material UI's warning and info fills are darker. Muted text is darker in Inglorious and iOS. Avatar's automatic colours now always keep their text readable, and an empty `textColor` no longer removes the text colour. Typography's caption no longer fades its text. Backdrop content is readable in light themes. Disabled List items and Combobox controls set `aria-disabled`.

  A custom theme that sets a role colour must also set its `-text` and `-emphasis`.

- Icon has two larger sizes, `xl` (2.25rem) and `2xl` (3rem), and tokens.css adds `--iw-font-size-5xl` (3rem). Avatar also gets `xl` (4rem) and `2xl` (6rem).

## 9.15.5

### Patch Changes

- Combobox, Menu, SpeedDial and Tooltip now open next to their trigger in browsers without CSS anchor positioning (Safari before 26), instead of at the bottom of the screen. Menu and SpeedDial triggers use `popovertarget` instead of `command`, so they also open in Safari before 26.2.

## 9.15.4

### Patch Changes

- Chat's suggestions wrap like text on a narrow screen, instead of keeping the button's single line and running off the side.

## 9.15.3

### Patch Changes

- Chat follows each new message again, not only the first render: it scrolls to the latest one unless the user has scrolled up to read.

## 9.15.2

### Patch Changes

- The Combobox search field is now 1rem in the theme's font, so focusing it when the dropdown opens no longer makes iOS zoom in.

## 9.15.1

### Patch Changes

- Combobox renders through `this.renderCombobox()`, so a type that spreads it and overrides a sub-renderer such as `renderOption` gets its override.

## 9.15.0

### Minor Changes

- Combobox groups options under headings: an entry `{ label, options }` in `options` lists its options under a heading that is not an option, with `role="group"`. A search keeps only the groups with a match. New helpers `isOptionGroup`, `flattenOptions`, `formatOptions` and `groupedVisibleOptions`; `filterOptions` keeps the groups, while `visibleOptions` stays flat. The dropdown's corners now follow `--iw-input-radius`, like the control's.

## 9.14.1

### Patch Changes

- Platform themes (Material UI, Material 3, iOS 18, iOS 26) now size padding, margins, gaps and insets in rem, so spacing scales with the user's font size like the rest of the system.

## 9.14.0

### Minor Changes

- `withTransitions` takes a `direction` option that chooses which way each navigation slides, so switching tabs can slide towards the tab that was tapped instead of following the history.

## 9.13.0

### Minor Changes

- DataGrid is an ARIA grid that can be named with `ariaLabel`, with column headers that state their sort and rows that state whether they are selected. Rows can be selected from the keyboard: the arrows, Home and End move between rows, Enter selects a row alone, Space toggles it, and Shift with either extends the selection. The search toolbar now renders above the grid region instead of inside its header. An empty grid's footer reads "0 entries" instead of "1 to 0 of 0 entries". Breadcrumbs takes an `ariaLabel` for its navigation's name, which defaults to "Breadcrumb".
- No component hard-codes English any more: every text it shows or announces is a prop with an English default. New props: Pagination `ariaLabel` and `formatPageLabel`; Alert and Snackbar `dismissLabel`; FileUpload `emptyLabel`; List `toggleLabel`; SpeedDial `formatActionLabel`; Carousel `roleDescription`, `slideRoleDescription`, `formatSlideLabel`, `formatIndicatorLabel`, `previousLabel` and `nextLabel`; ImageCropper `roleDescription`; DataGrid `resetLabel`, `formatEditCount`, `formatRange`, `pageLabel`, `pageSizeLabel` and `formatPageLabel`. DataGrid's page field and page size selector now have accessible names, and the page size label no longer ends in a colon.

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.2.0
  - @inglorious/web@6.16.0

## 9.12.0

### Minor Changes

- - Button takes an `href`, and then renders a link that looks like a button. A disabled one has no `href` and is marked `aria-disabled`.
  - ButtonGroup keeps an item's `label` as the button's accessible name when the item has `children`.
  - In a ButtonGroup with a `value` or `isMultiple`, unpressed buttons have `aria-pressed="false"`, so screen readers announce them as toggles.

## 9.11.1

### Patch Changes

- DataGrid sorts from header buttons, so the keyboard can sort, and names its search and filter fields (`search.ariaLabel`, `filter.ariaLabel`, `filter.minLabel`, `filter.maxLabel`). Filter fields show their filter's value, so they clear with `filtersClear`. Select options get their focus style on `:focus-visible`. DataGrid's renderer types no longer take an `api`, and list `renderSearchbar`, `renderFooter`, `renderPagination` and `renderPageSize`.
- Updated dependencies
  - @inglorious/web@6.14.1

## 9.11.0

### Minor Changes

- DataGrid takes `totalRows` for server-loaded data: `rows` is then the server's page as it is, and the footer and page handlers go by `totalRows`

## 9.10.1

### Patch Changes

- - Select marks the chosen option when the options are plain strings or numbers, and every chosen option of a multiple select.
  - Server-rendered Select, Checkbox, Switch, RadioGroup, Rating and Combobox options no longer come out checked or selected when they aren't: `checked="false"` counts as checked in HTML.
  - Combobox clears its search after a pick and when it closes, so the full list is back instead of the one match typed.
  - Badge text stays on one line.

## 9.10.0

### Minor Changes

- Add ConfirmDialog, LoadStatus, ChipPicker, CropDialog and Lightbox. Combobox skips disabled options when moving the focus and refuses them when chosen, notifies `changeEvent` with `changePayload` and the new value when the user picks or clears, and takes `valueSet`, `optionsSet` and `errorSet` events.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.14.0

## 9.9.0

### Minor Changes

- Combobox: `isCreatable` offers to add a searched term that matches no option, labelled with `formatCreateLabel`, and `visibleOptions` returns the options the dropdown lists. An option's `keywords` are other names a search finds it by. Tapping a selected tag now opens the dropdown, a tag whose value is not among the options can be removed, and the remove and clear buttons respond to the keyboard.

## 9.8.2

### Patch Changes

- Animate Accordion items as they open and close

## 9.8.1

### Patch Changes

- Type declarations that now match what the code does. In UI: `Flex` takes `className` and any other property it sets on the element, and `element` is any HTML tag; `children` everywhere they are rendered as is is a new `Renderable` (arrays, `nothing` and `when()`'s results included); `icon` and `iconAfter` on `Input`, `IconButton`, `ButtonGroup` and `Chip` take a template; `IconButton` takes everything `Button` does; `onClick` receives the event; Combobox declares `filterOptions`, `formatOption`, `getOptionLabel`, `getOptionValue` and `isOptionSelected`. In Web: Form's payloads lose `entityId`, which was never read, `reset` takes only the entity, and `withLiveReload` now fits a type array in a typed store.
- Renders nothing with lit's `nothing` rather than an empty string. `api.render` of a missing entity, `withErrorBoundary`'s default fallback, a `withMotion` or `withErrorBoundary` type with no `render`, and the charts' tooltip and hover targets return `nothing`. Attributes with no value are now left off instead of set empty: `src` and `accept`, a chart path's `d`, a virtual list's `class`, an icon's and an image cropper's `style`, and an OpenUI card's `aria-label`. `alt` stays empty on purpose: to a screen reader, that means a decorative image.
- Updated dependencies
- Updated dependencies
  - @inglorious/web@6.13.1

## 9.8.0

### Minor Changes

- `Dialog` gains two props and an `IconButton` to close:

  - `variant: "sheet"` (alongside the default `"dialog"`): below 48rem, the dialog becomes a sheet anchored to the bottom edge at full width, rising from below and clear of the home indicator; from 48rem it stays the centred dialog
  - `closeLabel`: the close button's accessible name, so it can follow the app's language (defaults to `"Close"`)
  - The close button is now an `IconButton` with the package's close icon, instead of a small hand-styled `×`

  `Drawer`'s close and collapse buttons are `IconButton`s too, and take `closeLabel`, `collapseLabel` and `expandLabel` for their accessible names, which were fixed in English (`"Close"`, `"Collapse sidebar"`, `"Expand sidebar"` stay the defaults)

## 9.7.3

### Patch Changes

- Fix two `Switch` layout bugs:

  - Toggling no longer scrolls an outer container: the switch now contains its visually hidden input, which was positioned against the nearest positioned ancestor and, once focused, could scroll even an `overflow: hidden` app shell to bring itself into view
  - A long label or description no longer squeezes the track into a circle: the track keeps its size and the text wraps instead

## 9.7.2

### Patch Changes

- Publish internal dependencies and peer dependencies as caret ranges instead of exact versions, and stop also listing peer dependencies as regular dependencies, so upgrading one package no longer causes version mismatches or duplicate installs
- Updated dependencies
  - @inglorious/store@12.1.1
  - @inglorious/web@6.10.2

## 9.7.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.10.1

## 9.7.0

### Minor Changes

- `withTransitions` is now a store middleware: `createStore({ ..., middlewares: [withTransitions({ routes })] })` instead of wrapping the store passed to `mount`.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.1.0
  - @inglorious/web@6.10.0

## 9.6.0

### Minor Changes

- The Material theme is now two: `themes/material-ui.css` (`iw-theme-material-ui`) follows Material UI, and the new `themes/material-3.css` (`iw-theme-material-3`) follows Material Design 3. `themes/material.css` and `iw-theme-material` are gone, and create-app's `--theme` takes `material-ui` or `material-3` instead of `material`.

  Two iOS themes are new too: `themes/ios-18.css` (`iw-theme-ios-18`) follows the flat iOS of versions 7 to 18, with grouped cards on grey, the green switch, segmented-control tabs, a translucent tab bar, and alerts whose actions are text buttons; `themes/ios-26.css` (`iw-theme-ios-26`) follows Liquid Glass, with glass menus, dialogs, tooltips, snackbars and a floating tab bar, capsule buttons, the capsule switch and larger corners. Both use San Francisco on Apple devices and Inter elsewhere, and create-app's `--theme` takes them as `ios-18` and `ios-26`.

  The themes follow their originals more closely. Material UI takes its defaults: Roboto, its palette, 4px corners, elevation shadows, outlined text fields, its switch, filled chips, and surface-colored app bars in dark mode. Material 3 takes the baseline scheme and shapes: pill buttons with a tonal default, filled text fields, its switch and tabs, outlined chips, elevated cards, dialogs with extra large corners, and inverse-surface tooltips and snackbars. Bootstrap takes Bootstrap 5's: its palette and dark color mode, radii, button sizes and focus rings, nav tabs, its switch, bold badges, subtle alerts, and cards and modals with ruled headers and footers. An Input now has its theme's background when it is not hovered or focused, as a Select and a Textarea do.

## 9.5.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.9.1

## 9.5.0

### Minor Changes

- `Chat`, from `@inglorious/ui/chat`: a conversation and a box to write in, for any assistant. Its messages are `{ id, role, content }`, or `{ id, role, entity }` to render another entity in their place, such as a generated answer. The box grows with the message; Enter sends it, and Shift+Enter starts a new line. The chat offers `suggestions` while it is empty, shows that a reply is coming while it is busy, shows why one failed, and keeps the latest message in view unless the user has scrolled up to read. The messages are a log, announced to assistive tech as they come.

  The chat keeps the messages and the draft (`draftChange`, `messageSend`, `messageAdd`, `messagesClear`) and whether a reply is coming (`replyStart`, `replyEnd`, `replyFail`). Who answers is the app's to decide: it composes a behaviour that wraps `messageSend`.

  `Textarea` takes `onKeyDown` and an `ariaLabel`, and with `isFullWidth` the whole field fills its container, not only the box inside it. Its height is its `rows`, or its content's with `isAutoSize`, with no 3rem minimum: a one-row textarea is one line tall.

## 9.4.0

### Minor Changes

- `DataGrid` columns can be `type: "url"`: their cells show web addresses as links, opening in a new tab, and edit with a URL field; anything that is not an `http(s)` address stays text. A date column's editor gives dates back in the form the row keeps them, a `Date`, a timestamp or a `YYYY-MM-DD` string, keeping a time of day it had, and a date edited back to its saved day is no longer counted as a change.

  The two fields of a range filter fit in their column instead of spilling into the next one, and range columns are 160px wide by default.

## 9.3.0

### Minor Changes

- `DataGrid` cells can be edited. A column with `isEditable` puts an editor in each cell: a text, number or date field by its `type`, a checkbox for booleans, or a drop-down with the column's `options`. Edits are kept apart from the rows, in `edits`, through the `cellChange` event, and the footer counts them, with buttons to drop them (`editsReset`) or write them into the rows (`editsSave`); `saveLabel` renames the second. Sorting, filtering and search go by the saved values while edits are pending, and clicking an editor does not select its row. The `getCellValue`, `isCellEdited`, `getEditCount` and `getEditedRows` helpers read them. A grid rendered from props takes `onCellChange`, `onEditsReset` and `onEditsSave`, and no longer needs `sorts` or `filters`.

  Only sortable columns show sort arrows in their header. The types name a grid's rows `rows`, as the grid reads them, rather than `data`.

  `Input` takes an `ariaLabel`, naming a field with no visible label for assistive tech, as `Select` already does.

## 9.2.0

### Minor Changes

- Options can be picked from chips and cards. A `Chip` with `isSelected` is a toggle button, pressed while selected, that `onClick` toggles; without it, a chip is still a plain label. `RadioGroup` and `Checkbox` take `variant: "card"`, drawing each option as a card outlined while checked, in a grid for a radio group, and a `media`, such as an icon or an image, shown above the label. The inputs stay native radios and checkboxes.

## 9.1.1

### Patch Changes

- Templates render conditionally with `when()` from `@inglorious/web/directives/when` rather than ternaries and `&&`. Behaviour is unchanged, except that a condition that is a falsy number no longer renders a stray `0`.

## 9.1.0

### Minor Changes

- New optional props, so the components can show everything OpenUI's standard components describe:

  - `Card` takes a `variant`: `"default"`, `"sunk"` into the page, or `"clear"` without a surface.
  - `Alert` has a `"neutral"` severity.
  - `Chip` takes an `icon`, shown before its label.
  - `Button` has an `"xs"` size.
  - `Divider` takes `isDecorative`, hiding it from assistive tech; a vertical one says so with `aria-orientation`.
  - `Dialog` takes a `size`: `"sm"`, `"md"` or `"lg"`.
  - `Checkbox`, `Switch` and each `RadioGroup` option take a `description`, shown under the label.
  - `Slider` takes a `[low, high]` value for a range with two thumbs, and `hasMarks` for a tick at every step.
  - `Flex` takes gaps `"xs"` and `"2xl"`.

### Patch Changes

- `Accordion` reads whether an item opened from the element itself when the `toggle` event does not say, as in jsdom, so tests of apps using it see the item open.

## 9.0.0

### Major Changes

- Components use the browser's own features where it has them, instead of rebuilding them in JavaScript.

  - `Dialog` is a native `<dialog>`, opened with `showModal()`: the browser traps focus, makes the page inert, closes on Esc and returns focus to the trigger. It stays in the page while closed. `isModal: false` shows it in place instead. The backdrop is `.iw-dialog::backdrop`, and `.iw-dialog-backdrop` is gone. With `id`, the dialog is labelled by its title and described by its description.
  - `Drawer` overlays the page as a native popover, over a `::backdrop`, and closes on Esc or a press outside it. It no longer renders a `Backdrop`, so `.iw-drawer-backdrop` is gone. `variant` now works: `responsive` (the default) docks from 64rem and overlays below it, `temporary` overlays at every width, `permanent` never does. `breakpoint` and the `persistent` variant, which never did anything, are removed. Without `onClose` the drawer cannot be dismissed by the browser.
  - `Progress`: the linear bar is a native `<progress>`. `.iw-progress-linear-track` and `.iw-progress-linear-bar` are gone: set `color`, `--iw-progress-height`, `--iw-progress-radius` and `--iw-progress-track-color` instead. The circle is a `progressbar` with its value, and both take `ariaLabel`.
  - `Rating` is a fieldset of native radios: arrow keys move between the stars, and the value submits with a form under `name` (or `id`). Takes `ariaLabel`.
  - `Accordion` items are `<details>` with a `<summary>` trigger. Items sharing the new `name` close each other. Changes the browser makes, such as find-in-page opening an item, reach `onToggle` and `onItemToggle`.
  - `Menu` takes a `trigger`: it then renders a button that opens the menu as a popover anchored to it, which flips to stay on screen and closes on Esc, a press outside or a pick. `onToggle` keeps the store in step. Needs an `id`.
  - `SpeedDial` actions are a popover anchored to the trigger on the side `direction` names, closing on Esc, a press outside or an action. `onToggle` now reports the browser's changes; without it the browser alone keeps the open state.
  - `Combobox`, `Tooltip` and `Snackbar` are positioned by the browser: the combobox list is a popover anchored under its field, the tooltip bubble is anchored to its trigger and flips when there is no room, and the snackbar is a popover. None of them is cut off by a container that clips its overflow any more, and the snackbar shows above an open modal dialog.
  - `Tabs` move with the arrow keys, Home and End, with only the selected tab in the Tab order. With `id`, each tab and its panel are linked.
  - `Switch` is announced as a switch. `Button` only sets `aria-pressed` and `aria-label` when given.

## 8.6.0

### Minor Changes

- Button: add `onFileSelect`, `accept` and `isMultiple` to turn a button into a file picker. FileUpload: keep the pointer cursor over the whole drop area.

## 8.5.0

### Minor Changes

- `Snackbar` takes `position: "bottom-center"` and `"top-center"`, and keeps clear of the system bars: the home indicator at the bottom, the status bar at the top. Set `--iw-snackbar-offset-bottom` to the height of a bar the app keeps at the bottom, such as a `BottomNavigation`, while it shows, and a bottom snackbar rises above it.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.9.0

## 8.4.2

### Patch Changes

- Relative imports name the file they import, such as `../../controls/button/index.js` rather than `../../controls/button`. Since 8.4.1, `Drawer`, `List` and the `DataGrid` filters could only be imported through a bundler: Node refused the directory imports, so a test or script that loaded them outside Vite failed.
- @inglorious/store@12.0.0
  - @inglorious/utils@5.1.0
  - @inglorious/web@6.8.1

## 8.4.1

### Patch Changes

- Source files read top-down: the functions a module exports come first, and the helpers they use are defined below them. Modules import other files of their own package by relative path rather than by the package's name. Behaviour is unchanged.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.0.0
  - @inglorious/utils@5.1.0
  - @inglorious/web@6.8.1

## 8.4.0

### Minor Changes

- Fix how form controls tie labels, ids and messages together, so every control works without an `id`:

  - `Switch` and `Checkbox` without an `id` toggle from their label again. They rendered `for=""`, which points at nothing and broke the click-through even though the label wraps the input.
  - `Checkbox` color variants reach the checkbox. The input shared the root's `iw-checkbox` class and reset the accent color on itself; it is now `iw-checkbox-input`, like `iw-switch-input`.
  - `RadioGroup` gives each option its own id (`<name-or-id>-<index>`) instead of one id for all, and groups its radios by `id` when no `name` is given.
  - `FileUpload` no longer falls back to the id `"file-upload"`, which two uploads on one page would share.
  - `Input` no longer leaks `label`, `hint` and `isFullWidth` onto the `<input>` as attributes.
  - No control renders an empty `id=""` or `for=""` any more. Without an id, `Input`, `Select`, `Textarea`, `Slider`, `FileUpload` and `Combobox` take a plain-text `label` as their `aria-label`, so they are still announced.
  - With an id, `Input`, `Select`, `Textarea` and `FileUpload` point at their hint or error (`<id>-message`) with `aria-describedby`, and state `aria-invalid` as `"true"` or `"false"`.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.8.0

## 8.3.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/web@6.7.2
  - @inglorious/store@11.3.0

## 8.3.0

### Minor Changes

- Add `ImageCropper`: a movable, resizable crop frame over a whole image, free or locked to an aspect ratio. Drag to move or resize, pinch or scroll to scale, and use the keyboard (arrows move, Shift+arrows resize, +/- scale, Home resets). The frame is kept in image fractions, and `cropImage(file, rect, options)` crops and encodes the result in the browser.

## 8.2.5

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.2.0
  - @inglorious/web@6.7.1

## 8.2.4

### Patch Changes

- Fix UI list item spacings

## 8.2.3

### Patch Changes

- Types follow the store's: an entity drawn by a library type extends its entity interface, such as `interface AppRouterEntity extends RouterEntity { type: "Router" }`, and the type registers under any name with no cast.

  - `@inglorious/web`'s `Api` is the store's, which loading web's types gives a `render`. `RouterEntity`, `FormEntity` and the sensor entities take `id?: string` and any `type`. `@inglorious/web/test` has types, and the `lit-html` directives (`classMap`, `repeat`, …) are typed rather than `any`.
  - `I18nEntity`, `DataGridProps` and `VirtualListEntity` take `id?: string`; `ButtonProps`' `type` is optional. Component types (`RouterType`, `I18nType`, `LogoType`, …) are type aliases, which fit a store's `types`.
  - `withRealtime` accepts the type the store composes.
  - `@inglorious/react-store`'s `useEntity("form")` gives that entity's own type, and `useSelector` reads the app's state.

- Updated dependencies
- Updated dependencies
  - @inglorious/web@6.7.0
  - @inglorious/store@11.1.0

## 8.2.2

### Patch Changes

- - An app's own `Api<AppEntity, AppState>` is accepted wherever the plain `Api` is, so passing it to `Chart.render`, `DataGrid.render` and the like no longer needs a cast. Event handlers in `EntityType` are checked as methods are, and `createStore` no longer infers the entity type from `types`.
  - UI component types (`ButtonType`, `DataGridType`, …) are type aliases rather than interfaces, so they fit a store's `types` as `ChartType` does.
  - `@inglorious/ui` declares its components for TypeScript at the root too: `import { Button } from "@inglorious/ui"` typechecks.
- - `DataGrid`'s types declare `DataGrid` and its helpers (`getRows`, `getTotalRows`, `getPaginationInfo`, `getSortDirection`, `isAllSelected`, `isSomeSelected`), which TypeScript could not import before.
  - A default `Chip` reads `--iw-chip-bg`. The Material theme sets it to a tint of the text, so the chip shows on white surfaces, and chip labels stay on one line.
  - With `isWrapping`, `Table` wraps cells between words, breaking a word only when it cannot fit alone, so short values such as percentages stay whole.
  - The Material theme follows Material UI more closely: a button's default color is primary (through the new `--iw-button-default-*` tokens), and button and tab labels are medium weight (`--iw-label-font-weight`) with Material UI's letter spacing.
- Updated dependencies
  - @inglorious/store@11.0.5
  - @inglorious/web@6.6.2
  - @inglorious/utils@5.0.0

## 8.2.1

### Patch Changes

- `VirtualList` no longer freezes the page when it mounts. It measured its first item in a microtask on every render, and measuring re-renders, so a list not yet in the document looped forever; it then measured 0 and rendered every item. It now measures once, after a frame and once the list is in the document, and keeps its estimated height when it measures 0.

## 8.2.0

### Minor Changes

- - Linear `Progress` applies `color`, as the circular variant already did.
  - `Button`, `IconButton`, `ButtonGroup` and `Fab` types accept `color: "default"`, their runtime default.
  - `Tooltip`'s `onClick` is optional.
  - `Tabs` accepts `value: null` for no tab selected.
  - `Table` takes `isWrapping`, which wraps cell content to fit its container instead of scrolling.
  - Buttons and tabs read `--iw-label-text-transform` and `--iw-label-letter-spacing`; the Material theme sets their labels in capitals.

### Patch Changes

- @inglorious/store@11.0.4
  - @inglorious/utils@5.0.0
  - @inglorious/web@6.6.1

## 8.1.1

### Patch Changes

- `@inglorious/charts` is no longer a peer dependency: only the dashboard example and the playground use it, so installing Inglorious UI no longer pulls in or warns about the charts package.

## 8.1.0

### Minor Changes

- 8e437e4: - The theme classes paint the element they are on, usually `<body>`: its background, text color and font come from the theme's tokens, so an app no longer writes those rules itself.
  - The app bar has inline padding, so its title and controls no longer touch the edges of the screen.

### Patch Changes

- `Select` takes an `ariaLabel` prop, which names the control for assistive tech when it has no visible label. Also fixed: a select with a `name` and no `id` binds its label to that name.
- e026829: `withTransitions` is typed as returning the store it was given, so in TypeScript its result can be passed to `mount`.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/store@11.0.4
  - @inglorious/web@6.6.1
  - @inglorious/charts@10.0.7

## 8.0.0

### Major Changes

- Icons are SVG:

  - `Icon` takes `icon`, an icon from any Iconify set (`import arrowBack from "@iconify-icons/material-symbols/arrow-back"`), and draws it as inline SVG one em square. No icon font is loaded, and only the icons an app imports are bundled. It also takes `direction`, to mirror an icon that points along the line in right-to-left text, and `label`, for an icon that means something on its own.
  - `MaterialIcon` is removed. `MaterialIcon.render({ name: "arrow_back" })` becomes `Icon.render({ icon: arrowBack })` with the icon imported from `@iconify-icons/material-symbols`; the outlined look is the `-outline` icon. `@inglorious/ui/material-icon.css` is gone too.
  - The drawer draws its close and collapse icons itself, so it needs no icon font.

### Patch Changes

- Bottom navigation labels are 12px, as Material sizes them, and tabs have narrower sides, so labels such as "Applications" or "Candidatures" fit a quarter of a 360px phone instead of being cut short.

## 7.8.1

### Patch Changes

- Fix text sizes in Avatar component

## 7.8.0

### Minor Changes

- Right-to-left support:

  - The drawer, app bar, list, menu, alert, divider, container, input, select, textarea, combobox and button group use logical properties, so they mirror in a right-to-left page. A `left` drawer sits at the start of the line: on the right in Arabic.
  - `--iw-dir-sign` is `1` in left-to-right and `-1` in right-to-left, for anything that moves sideways. The drawer, page transitions and switch use it, so they slide the mirrored way.
  - `MaterialIcon` takes `direction` (`"ltr"` by default, or `"rtl"`): an icon that points along the line, such as a back arrow, is mirrored in right-to-left text. The drawer's collapse toggle mirrors with the page.

## 7.7.0

### Minor Changes

- - Bottom navigation labels stay on one line and are cut short with an ellipsis when too long, instead of wrapping: in Japanese or Chinese a wrap split a word and made the bar taller.
  - `Combobox` takes `searchPlaceholder` for the search box in its panel, so it can be translated. It still defaults to "Search...".

## 7.6.1

### Patch Changes

- Default outline buttons keep their text colour on hover. The hover turned it into the surface colour, which all but disappeared into the hover tint.
- Primary ghost and outline buttons show their hover again: the tint was mixed from the text colour of a filled primary button, white, and vanished on light backgrounds. It now comes from the primary colour, like every other colour's.

## 7.6.0

### Minor Changes

- The safe-area tokens are right in more places: in a browser tab the top inset is 0, even in browsers that report the status bar under their own toolbar (DuckDuckGo on Android), and in a Capacitor app on Android they use the insets Capacitor injects instead of doubling the status bar. `safe-area.css` is exported on its own for apps that don't import `base.css`.

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.6.0
  - @inglorious/charts@10.0.6

## 7.5.0

### Minor Changes

- `withTransitions` takes a `routes` option to choose which navigations animate: a list of route names animates every navigation into or out of one of them, and a function receives the direction and both sides of the navigation (path, history index, route) and returns whether to animate.

## 7.4.0

### Minor Changes

- The drawer header is as tall as an app bar and has its own inline padding, so the line under a drawer and an app bar beside it runs straight across, and a title no longer sits on the drawer's edge.

## 7.3.1

### Patch Changes

- Fix UI icon sizes

## 7.3.0

### Minor Changes

- Let surfaces take their colour from the theme:

  - Add the `--iw-app-bar-bg` and `--iw-drawer-bg` component tokens. Both default to `--iw-color-surface`, as before.
  - List items are transparent by default, and the selected tint is mixed over transparent, so a list shows the container it sits in (a drawer, a card, the page). Every built-in theme painted items in its surface colour, so lists on a surface look the same; a list placed straight on the page background now shows the page instead of surface-coloured boxes.

## 7.2.4

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.0.0
  - @inglorious/store@11.0.3
  - @inglorious/web@6.5.2
  - @inglorious/charts@10.0.5

## 7.2.3

### Patch Changes

- Add "back" router event
- Updated dependencies
  - @inglorious/web@6.5.1
  - @inglorious/charts@10.0.4

## 7.2.2

### Patch Changes

- Align input, select, and combobox look&feel

## 7.2.1

### Patch Changes

- Make combobox fully navigatable by keyboard

## 7.2.0

### Minor Changes

- Enable view transitions

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.5.0
  - @inglorious/charts@10.0.3

## 7.1.6

### Patch Changes

- Fix Combobox not listening to pointer events

## 7.1.5

### Patch Changes

- Fix Combobox not reopening dropdown

## 7.1.4

### Patch Changes

- Fix FAB paddings

## 7.1.3

### Patch Changes

- Fix FAB sizes

## 7.1.2

### Patch Changes

- Provide shortcut paths to common utils functions
- Updated dependencies
  - @inglorious/utils@4.0.0
  - @inglorious/store@11.0.2
  - @inglorious/web@6.4.2
  - @inglorious/charts@10.0.2

## 7.1.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.1
  - @inglorious/web@6.4.1
  - @inglorious/charts@10.0.1

## 7.1.0

### Minor Changes

- Improve hybrid mobile app creation

## 7.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.4.0
  - @inglorious/charts@10.0.0

## 6.1.0

### Minor Changes

- Add carousel and scollable flex

## 6.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.3.0
  - @inglorious/charts@9.0.0

## 5.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.2.0
  - @inglorious/charts@8.0.0

## 4.0.3

### Patch Changes

- Fix chart dots not showing correctly
- Updated dependencies
  - @inglorious/charts@7.0.3

## 4.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.1.2
  - @inglorious/charts@7.0.2

## 4.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.1.1
  - @inglorious/charts@7.0.1

## 4.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.1.0
  - @inglorious/charts@7.0.0

## 3.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.0
  - @inglorious/web@6.0.0
  - @inglorious/charts@6.0.0

## 2.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/web@5.0.2
  - @inglorious/charts@5.0.2

## 2.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@5.0.1
  - @inglorious/charts@5.0.1

## 2.0.0

### Major Changes

- Use PascalCase for type names

### Patch Changes

- Updated dependencies
  - @inglorious/web@5.0.0
  - @inglorious/utils@3.8.0
  - @inglorious/charts@5.0.0

## 1.0.2

### Patch Changes

- Allow easy override of composite primitives

## 1.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.5.1
  - @inglorious/charts@4.0.1

## 1.0.0

### Major Changes

- Create a design system and make web package leaner

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.5.0
  - @inglorious/charts@4.0.0
