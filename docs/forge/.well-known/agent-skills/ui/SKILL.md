---
name: ui
description: "@inglorious/ui: props-first components, Iconify icons, themes (Inglorious, Material UI, Material 3, Bootstrap, iOS 18/26) with light/dark, CSS tokens, page transitions."
---

# @inglorious/ui

Conventions: [ui-best-practices](../ui-best-practices/SKILL.md), [web-best-practices](../web-best-practices/SKILL.md).

```javascript
import "@inglorious/ui/base.css"; // reset, tokens, safe areas
import "@inglorious/ui/themes/inglorious.css"; // material-ui, material-3, bootstrap, ios-18, ios-26
import "@inglorious/ui/themes/inglorious-fonts.css"; // its Google Fonts (all but bootstrap); leave out to self-host
import "@inglorious/ui/button.css"; // per component, per category (controls.css, layout.css, patterns.css, ...), or all.css
```

`<body class="iw-theme-inglorious iw-theme-light">` (or `iw-theme-dark`).

Components are stateless objects of render methods: `Button.render(props)`, events as `onX` callbacks, overridable sub-renderers. Entities hold data only; a type wraps the render and turns callbacks into notifies:

```javascript
import { Button } from "@inglorious/ui/button";

const SubmitButton = {
  render(entity, api) {
    return Button.render({ ...entity, onClick: () => api.notify(`#${entity.id}:click`) });
  },
  click(entity) {
    entity.isPressed = !entity.isPressed;
  },
};
```

## Components

- **Flex**: `element`, `direction`, `wrap`, `justify` `start|center|end|between|around|evenly`, `align` `stretch|start|center|end|baseline`, `gap` `none|xs|sm|md|lg|xl|2xl` (0, 4, 8, 16, 24, 32, 48px), `padding` `none|sm|md|lg|xl`, `overflow`, `isInline`, `isFullWidth`; other props go on the element. **Grid**: `columns` (a number or a `grid-template-columns`), `minColumnWidth`, `gap` (default `md`), `padding`, `align`, `justify`. Use them instead of flex/grid CSS.
- **Button**: `children`, `variant` `default|outline|ghost`, `color` `default|primary|secondary|success|warning|error|info|contrast` (`contrast`: black on a light theme, white on a dark one, e.g. Sign in with Apple), `size` `xs|sm|md|lg`, `shape` `rectangle|pill|round|square`, `isDisabled`, `isPressed`, `isFullWidth`, `buttonType`, `href` (renders `<a>`), `onClick`, `onFileSelect(files)` + `accept`, `isMultiple` (file picker; never overlay an `<input type="file">`). `IconButton`, `ButtonGroup`, `Fab` share `color`. Default color comes from the theme; set `color` only to depart from it.
- **Input**: `id`, `name`, `label`, `inputType` (`type` is the entity's), `value`, `placeholder`, `hint`, `error`, `size`, `isDisabled`, `isReadOnly`, `isRequired`, `isFullWidth`, `icon`, `iconAfter`, `ariaLabel`, `onChange(value)`.
- **PasswordInput**: Input props without `inputType`, `isVisible`, `toggleLabel`, `onVisibilityToggle(isVisible)` (no button without it; the app keeps `isVisible`).
- **Card**: `title`, `subtitle`, `header`, `children`/`body`, `footer`, `headerPadding`/`bodyPadding`/`footerPadding`, `element` (`article`), `variant` `default|sunk|clear`, `isHoverable`, `isClickable`, `isFullWidth`, `hasWideLink` (the title's link answers on the whole card, other controls aside; `List` has `hasWideLinks` for its items' rows), `onClick`; override `renderHeader`/`renderBody`/`renderFooter`.
- **Table**: columns `{ id, label, align }`, rows keyed by column id, scrolls unless `isWrapping`. Override `renderCell(props, { column, row })`.
- **DataGrid**: `isEditable` columns (edits in `edits`; `cellChange`, `editsReset`, `editsSave`; props `onCellChange`, `onEditsReset`, `onEditsSave`; `getEditCount`, `getEditedRows`). Server mode: set `totalRows` and wrap `pageChange`, `pageNext`, `pagePrev`, `pageSizeChange`, `sortChange`, `filterChange`, `searchChange` to fetch after calling `DataGrid.<handler>`. ARIA grid with keyboard selection; name it with `ariaLabel`.
- **Combobox** (entity): grouped options `{ label, options }` (never disabled options as headings), themed via `--iw-input-*`; `changeEvent` + `changePayload` notify `{ ...changePayload, value }`; events `valueSet`, `optionsSet`, `errorSet`. Remote search (`isRemote`): options are the results as given, never filtered; wrap `searchChange` to fetch after calling `Combobox.searchChange` (debounce with `withDebounce`), answer with `optionsSet` (keeps the search), chosen options stay in `selectedOptions` for their labels, closing empties `options`.
- **Chat** (`@inglorious/ui/chat`): messages `{ id, role, content }` or `{ id, role, entity }`; events `draftChange`, `messageSend`, `messageAdd`, `replyStart`, `replyEnd`, `replyFail`, `messagesClear`; answer via `Chat: [Chat, withAssistant]` wrapping `messageSend`; `suggestions`, `isBusy`; avatars (`Avatar` props) per role with `userAvatar`/`assistantAvatar`, or per message with `avatar` (a chat of many people).
- **ConfirmDialog**: `message`, `confirmLabel`, `cancelLabel`, `busyLabel`, `tone` `danger|primary`, `isBusy`, `children`.
- **LoadStatus**: `isError`+`error`, `isLoading` (`loadingLabel`, `loader`), `isEmpty`+`emptyText`, else `content()`.
- **ChipPicker**: `label`, `options`, `value`, `onToggle(value)`.
- **CropDialog**: `cropperId` (an `ImageCropper` entity; without a `label` it takes the `title`), `isOpen`, `isSaving`, `onCancel`, `onApply(rect)`, `error`, `loadErrorText`; `render(props, api)`. `...handleCrop("photo", { cropperId, crop, run(blob), success, error }, { toError })` from `@inglorious/ui/crop-dialog` gives the entity its handlers: `photoSelect(file)` (from a `Button`'s `onFileSelect`), `photoCancel`, `photoSave(rect)`; `isOpen: Boolean(entity.photoUrl)`, `isSaving: entity.photoStatus === "loading"`, `entity.photoError`. `crop` goes to `cropImage` (`aspectRatio`, `maxWidth`, `maxHeight`).
- **Lightbox**: `images`, `index`, `onStep(±1)`, `onClose`.
- **Dialog**: `size`, `variant` `dialog|sheet`, `closeLabel`. Below 48rem a sheet with `onClose` gets a handle and closes when dragged down (past 30% or flicked) from the handle or header. With the `Keyboard` type from `@inglorious/web/device/keyboard` in the store, sheets, Snackbar and Toast sit above the on-screen keyboard and BottomNavigation hides while it's up.
- **ActionSheet**: `title`, `message`, `actions` `[{ label, icon?, color?, isDisabled?, onClick }]` (`color: "error"` for destructive), `cancelLabel`, `onClose`; picking an action runs `onClick` then `onClose`.
- **PullToRefresh**: wraps content; `onRefresh` when pulled past 64px from scroll top and released, `isRefreshing` holds the spinner, `isDisabled`, `refreshingLabel`; ticks with `haptics.selection()` from `@inglorious/web/device/haptics` when it arms. Touch only: offer a button on desktop. **Drawer**: `closeLabel`, `collapseLabel`, `expandLabel`.
- **ConsentBanner**: non-blocking consent prompt, a manual popover; `isOpen`, `title`, `message`, `children` (policy link, current choice), `position` `bottom-right` (default) `|bottom-left|bottom-center`, `acceptLabel`, `rejectLabel`, `closeLabel`, `onAccept`, `onReject`. Accept and reject look the same; the close button calls `onReject`. With `createAnalytics`: `isOpen: entity.isAsking`, answers `analyticsConsent` `true`/`false`, `analyticsAsk` reopens it.
- **ConnectedAccounts**: sign-in accounts as switches, backend-agnostic; `title`, `accounts` `[{ id, label, icon?, detail?, isConnected, isDisabled? }]` (`isDisabled` for the last way in), `isDisabled` (busy), `onConnect(id)`, `onDisconnect(id)`. With `createAuth`: accounts from `methods` and `identities`, `identityLink(id)`/`identityUnlink(identity.id)`.
- **NotificationList**: an inbox; `items` `[{ id, title, icon?, time?, isRead }]`, `formatTime(date)`, `emptyText`, `unreadLabel`, `onOpen(id)`, `onMarkAllRead` (a button above while one is unread; `renderMarkAll(props)` alone places it elsewhere, such as a header), `markAllLabel`, `isDisabled`.
- **NotificationPreferences**: a table of kinds by channels; `channels` `[{ id, label }]`, `groups` `[{ id, label?, kinds: [{ id, label, channels? }] }]` (a kind's `channels` are the ids it can arrive on, all by default; no checkbox on the others), `muted` `{ [channel]: kindIds }` (`"all"` mutes the channel and disables its kinds), `hasAllRow`, `allLabel`, `kindsLabel`, `title`, `hint`, `isDisabled`, `onChange({ channel, kind, isOn })`.
- **PasskeyList**: `title`, `hint`, `passkeys` `[{ id, name?, createdAt }]`, `emptyText`, `defaultName`, `formatCreated(date)`, `removeLabel`, `addLabel`, `addedText`, `isAdded` (replaces the add button), `isDisabled`, `onAdd` (no button without it), `onRemove(id)`. With `createAuth`: `passkeys`, `isPasskeyAdded`, `passkeyAdd`, `passkeyRemove`.
- **PromptBar**: a yes/not-now question in a Snackbar, not blocking; `isOpen` (default true), `message`, `askLabel` ("Allow"), `declineLabel` ("Not now"), `position` (Snackbar's, `bottom-center`), `onAsk`, `onDecline`. With `createPushPrompt`: `isOpen: entity.isOpen`, `pushAsk`, `pushDecline`.
- **SignInForm**: one step of a sign-in flow, a `<form>`; `title`, `titleElement` `h1|h2`, `message`, `onBack` + `backLabel` ("Change"), `children` (fields), `error`, `submitLabel`, `busyLabel`, `isBusy`, `actions` `[{ label, onClick, isDisabled? }]` (ghost), `hasNativeValidation` (default true; false sets `novalidate`), `onSubmit(formData)`. Override `renderError` for an app's own alert.
- **SignInOptions**: provider and passkey buttons under an "or" divider, nothing without either; `providers` `[{ id, label, icon?, variant?, color? }]` (Apple: `color: "contrast"`), `onProvider(id)`, `onPasskey` (no button without it), `passkeyLabel`, `dividerLabel`, `hasDivider`, `isDisabled`, `children` (footer, such as the terms). With `createAuth`: providers from `methods`, `providerSignIn(id)`, `passkeySignIn`.
- **UpdateRequired**: the page for an app too old to run; `logo`, `title` ("Time to update"), `titleElement` `h1|h2`, `message`, `updateLabel`, `onUpdate` (no button without it). With `createNativeUpdate`: shown while `isUpdateRequired`, `onUpdate` only with `storeUrl`, `nativeUpdateApply`.
- **Snackbar**: `position` (`bottom-left` default, `top-*`, `bottom-*`); close button only with `onClose`; lift above bottom bars with `--iw-snackbar-offset-bottom`.
- **Toast**: entity type `{ type: "Toast", max? }` (default 3); `api.notify("#toasts:show", { message, title?, color?, icon?, duration?, ...extra })` (newest on top, id assigned), `close(id)`, `clear()`. Extend with an `open(entity, id, api)` handler to make toasts clickable (extra fields like a path stay on the toast). Props mode: `Toast.renderToaster({ toasts, position, duration, onClose, onClick })`; `onClose(id)` fires after the exit animation (button or timeout; hover pauses).
- **Slider**: `[low, high]` for ranges, `hasMarks`. **Progress**: `linear|circular`, indeterminate without `value`. **Tabs**: `value` (`null` for none).
- **Avatar**: `src` or `initials` (or `name`, whose first and last words give them and which names it without `alt`), `size` `sm|md|lg|xl|2xl`; `alt` names the picture or initials, `""` hides it beside a visible name; `onRemove` puts an × on a picture's corner (`removeLabel`, `isRemoveDisabled`). **DescriptionList**: `items` `[{ label, value, href?, isExternal? }]`, `emptyValue` ("—"), `isWrapping` (long values in full, not cut to one line), a `<dl>`. **Stat**: `value`, `label`, `onClick` (a button with it). **Chip**: `icon`, `isSelected` toggles, `isRemovable` shows an × that calls `onClick` (name it with `removeLabel`). **Typography**: `variant` `body|h1|h2|h3|caption|overline` (also the tag), `align`, `weight`, `color`, `isNoWrap`, `hasGutterBottom`. **Link**: `href`, `children`, `underline` `hover|always|none`, `color` `primary|secondary|inherit`, `isMuted`, `isExternal` (new tab). **Container**: `maxWidth` `xs|sm|md|lg|xl|none` or a length, `padding`, `isCentered`, `element`. **RadioGroup**/**Checkbox**: `variant: "card"`, `media`, `description` (also Switch). **Switch**: `labelPlacement: "start"` + `isFullWidth` for a settings row. **Alert**: `neutral` severity, a `role="note"` (the others are `alert`; `role` overrides it). **Divider**: `isDecorative`. **Textarea**: `onKeyDown`, `ariaLabel`.
- All visible/announced text is a prop with an English default; counts are `format…(…)` functions (1-based).

## Form controls

- Checkbox, Switch, RadioGroup wrap their input in the label.
- Input, Select, Textarea, Slider, FileUpload, Combobox need an `id` (or `name`) to tie the label; otherwise the label becomes `aria-label`.
- Messages get `<id>-message` and `aria-describedby`; `aria-invalid` is always set.
- RadioGroup needs `name` or `id`.

## Icon

```javascript
import { Icon } from "@inglorious/ui/icon";
import arrowBack from "@iconify-icons/material-symbols/arrow-back";

Icon.render({ icon: arrowBack, size: "lg", direction: api.getEntity("i18n").dir, label: "Back" });
```

Any Iconify set, inline SVG. `size` `sm|md|lg|xl|2xl`. Material Symbols: plain name filled, `-outline`, `-rounded`, `-sharp`. Icon data is plain data. Decorative unless `label`.

## Page transitions

```javascript
import { towardsTab, withTransitions } from "@inglorious/ui/view-transitions";

middlewares: [withTransitions({ routes: ["jobDetail", ...tabs], direction: towardsTab(tabs) })];
```

Needs the web `Router`; skipped under reduced motion. `direction` is any `({ type, from, to }) => "forward" | "back" | "replace"`, where `from`/`to` have `path`, `index`, `route`; `towardsTab([["inbox", "message"], "settings"])` slides towards the tapped tab (each tab a route or its routes, in bar order), else keeps the history's `type`. Give fixed bars unique `view-transition-name`s; a duplicate name aborts every transition.

## Theming

- Tokens: `--iw-color-*`, `--iw-space-*`, `--iw-radius-*`, `--iw-font-*`, and per component (`--iw-button-*`, `--iw-input-*`, `--iw-card-*`).
- Roles (`primary`, `secondary`, `success`, `warning`, `error`, `info`): `--iw-color-{role}` fill, `-hover`/`-active`, `-text` (text on the fill), `-emphasis` (the role as text or outline on the page). A custom theme overriding a role sets all of them, each pair at AA (4.5:1).
- Labels: `--iw-label-text-transform`, `--iw-label-letter-spacing`, `--iw-label-font-weight`. Chips: `--iw-chip-bg`.

## Writing components

- `id=${id || nothing}`: never render empty `id`/`for`.
- Flat `iw-` classes nested under the root; children get their own class.
- Tests: `render` from `@inglorious/web/test`; append to `document.body` for label clicks in jsdom; store wiring via `createMockApi` and `api.getEvents()`.
