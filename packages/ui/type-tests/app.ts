import {
  type BaseEntity,
  createStore,
  type EntitiesState,
  type EntityType,
} from "@inglorious/store"
import type { Api } from "@inglorious/web"

import {
  Button,
  Chip,
  ChipPicker,
  ConfirmDialog,
  ConnectedAccounts,
  ConsentBanner,
  CropDialog,
  type DataGridProps,
  DescriptionList,
  Flex,
  IconButton,
  Input,
  Lightbox,
  LoadStatus,
  NotificationList,
  NotificationPreferences,
  PasskeyList,
  PasswordInput,
  PromptBar,
  SignInForm,
  SignInOptions,
  Stat,
  Switch,
  UpdateRequired,
} from "../types"
import {
  Combobox,
  filterOptions,
  flattenOptions,
  getOptionValue,
} from "../types/controls/combobox"
import {
  cropImage,
  ImageCropper,
  type ImageCropperProps,
} from "../types/controls/image-cropper"
import {
  DataGrid,
  getEditCount,
  getEditedRows,
  getRows,
} from "../types/data-display/data-grid"
import {
  VirtualList,
  type VirtualListEntity,
} from "../types/data-display/virtual-list"
import { Toast, type ToastEntity } from "../types/feedback/toast"
import { Tabs } from "../types/navigation/tabs"
import {
  towardsTab,
  withTransitions,
} from "../types/navigation/view-transitions"

interface GridEntity extends DataGridProps<{ name: string }> {
  type: "DataGrid"
}
interface CropperEntity extends ImageCropperProps {
  type: "Cropper"
}
interface ListEntity extends VirtualListEntity {
  type: "List"
}
interface CounterEntity extends BaseEntity {
  type: "Counter"
  value: number
}

interface AppToastEntity extends ToastEntity {
  type: "Toast"
}

type AppEntity =
  GridEntity | CropperEntity | ListEntity | CounterEntity | AppToastEntity

interface AppState extends EntitiesState<AppEntity> {
  grid: GridEntity
  cropper: CropperEntity
  list: ListEntity
  counter: CounterEntity
  toasts: AppToastEntity
}

type AppApi = Api<AppEntity, AppState>

const Counter = {
  increment(entity) {
    entity.value++
  },
  render(entity, api) {
    // @ts-expect-error: the api is typed in render too
    api.getEntity("counter")?.nope
    return Button.render({
      color: "default",
      children: Chip.render({ children: String(entity.value) }),
      onClick: () => api.notify(`#${entity.id}:increment`),
    })
  },
} satisfies EntityType<CounterEntity, AppApi>

export const store = createStore<AppEntity, AppState>({
  types: {
    DataGrid,
    Cropper: ImageCropper,
    List: VirtualList,
    Counter,
    Toast,
  },
  entities: { counter: { type: "Counter", value: 0 } },
})
declare const toasts: AppToastEntity
Toast.show(toasts, { message: "Saved", color: "success", path: "/jobs" })
// @ts-expect-error: a toast has a message
Toast.show(toasts, { color: "success" })

export const transitioned = createStore<AppEntity, AppState>({
  types: { Counter },
  entities: { counter: { type: "Counter", value: 0 } },
  middlewares: [withTransitions({ routes: ["detail"] })],
})
// @ts-expect-error: routes are names or a predicate
withTransitions({ routes: 42 })
withTransitions({
  direction: ({ type, to }) => (to.route === "detail" ? "forward" : type),
})
// @ts-expect-error: a direction is forward, back or replace
withTransitions({ direction: () => "sideways" })
withTransitions({ direction: towardsTab([["inbox", "message"], "settings"]) })
// @ts-expect-error: tabs are routes, or lists of them
towardsTab([1, 2])

declare const api: AppApi
declare const grid: GridEntity
DataGrid.render(grid, api)
export const names: string[] = getRows(grid).map((row) => row.name)
export const editCount: number = getEditCount(grid)
export const saved: string[] = getEditedRows(grid).map((row) => row.name)
DataGrid.cellChange(grid, { rowId: "1", columnId: "name", value: "Ada" })
// @ts-expect-error: an edit names its column
DataGrid.cellChange(grid, { rowId: "1", value: "Ada" })
export const tabs = Tabs.render({ value: null })

declare const cropper: CropperEntity
export const cropped: Promise<Blob> = cropImage(new Blob(), cropper.rect, {
  aspectRatio: 1,
  maxWidth: 512,
})
// @ts-expect-error: a rect has all four sides
cropImage(new Blob(), { x: 0, y: 0 })

const icon = Button.render({ children: "x" })

export const flex = Flex.render({
  element: "form",
  className: "stack",
  style: "gap: 1rem",
  "data-tier": "gold",
  children: [icon, "text", 1, null],
  onClick: (event) => event.preventDefault(),
})
// @ts-expect-error: not a direction
Flex.render({ direction: "sideways" })
// @ts-expect-error: not an element
Flex.render({ element: "nope" })

export const iconButton = IconButton.render({
  icon,
  shape: "round",
  className: "fab",
  onClick: (event) => event.stopPropagation(),
})
// @ts-expect-error: primary is a color, not a variant
IconButton.render({ variant: "primary" })
// @ts-expect-error: primary is a color, not a variant
Button.render({ variant: "primary" })

export const input = Input.render({ icon, iconAfter: icon })
// @ts-expect-error: an icon is not a number
Input.render({ icon: 1 })

export const filtered = flattenOptions(
  filterOptions(["a", { label: "Group", options: ["b"] }], "a"),
).map(getOptionValue)
// @ts-expect-error: the term is a string
filterOptions(["a"], 1)

export const picker = ChipPicker.render({
  options: ["a", { value: 1, label: "One" }],
  value: [1],
  onToggle: (value: string | number) => value,
})
// @ts-expect-error: the picked values are a list
ChipPicker.render({ value: "a" })

export const confirm = ConfirmDialog.render({
  confirmLabel: "Delete",
  tone: "primary",
})
// @ts-expect-error: the confirm button needs a label
ConfirmDialog.render({ isOpen: true })

export const crop = CropDialog.render(
  { cropperId: "cropper", onApply: (rect) => rect.w },
  api,
)
// @ts-expect-error: it names the cropper it shows
CropDialog.render({}, api)

export const lightbox = Lightbox.render({
  images: ["/a.jpg", { src: "/b.jpg", alt: "B" }],
  onStep: (step) => step,
})
// @ts-expect-error: an image has a src
Lightbox.render({ images: [{ alt: "B" }] })

export const status = LoadStatus.render({ isEmpty: true, emptyText: "None" })

declare const combobox: Parameters<typeof Combobox.create>[0]
Combobox.valueSet(combobox, ["a"])
Combobox.optionSelect(combobox, "a", api)
export const fieldCombobox = {
  changeEvent: "#form:fieldChange",
  changePayload: { path: "country" },
} satisfies Parameters<typeof Combobox.create>[0]

export const consent = ConsentBanner.render({
  isOpen: true,
  title: "Your privacy",
  position: "bottom-center",
  onAccept: () => {},
  onReject: () => {},
})
// @ts-expect-error: it only sits at the bottom
ConsentBanner.render({ position: "top-right" })

export const accounts = ConnectedAccounts.render({
  title: "Connected accounts",
  accounts: [
    { id: "google", label: "Google", detail: "a@b.c", isConnected: true },
    { id: "github", label: "GitHub", isConnected: false, isDisabled: true },
  ],
  onConnect: (id: string) => id,
  onDisconnect: (id: string) => id,
})
// @ts-expect-error: every account says whether it is connected
ConnectedAccounts.render({ accounts: [{ id: "google", label: "Google" }] })

export const passkeys = PasskeyList.render({
  passkeys: [{ id: "a", name: null, createdAt: new Date() }],
  formatCreated: (date: Date) => date.toDateString(),
  isAdded: false,
  onAdd: () => {},
  onRemove: (id: string) => id,
})
// @ts-expect-error: a passkey has a creation date
PasskeyList.render({ passkeys: [{ id: "a" }] })

export const password = PasswordInput.render({
  id: "password",
  label: "Password",
  isVisible: true,
  onVisibilityToggle: (isVisible: boolean) => isVisible,
})
// @ts-expect-error: the toggle says whether to show it
PasswordInput.render({ onVisibilityToggle: (isVisible: string) => isVisible })

export const signInForm = SignInForm.render({
  title: "Welcome back",
  titleElement: "h2",
  onBack: () => {},
  actions: [{ label: "Forgot password?", onClick: () => {} }],
  onSubmit: (data: FormData) => data.get("password"),
})
// @ts-expect-error: an action does something
SignInForm.render({ actions: [{ label: "Resend" }] })

export const signInOptions = SignInOptions.render({
  providers: [{ id: "apple", label: "Apple", color: "contrast" }],
  onProvider: (id: string) => id,
  onPasskey: () => {},
})
// @ts-expect-error: a provider has an id
SignInOptions.render({ providers: [{ label: "Apple" }] })

export const prompt = PromptBar.render({
  message: "Turn on notifications?",
  position: "top-center",
  onAsk: () => {},
  onDecline: () => {},
})
// @ts-expect-error: it sits at a Snackbar's positions
PromptBar.render({ position: "middle" })

export const updateRequired = UpdateRequired.render({
  titleElement: "h2",
  onUpdate: () => {},
})
// @ts-expect-error: only an h1 or an h2
UpdateRequired.render({ titleElement: "h3" })

export const preferences = NotificationPreferences.render({
  channels: [{ id: "email", label: "Email" }],
  groups: [
    {
      id: "a",
      kinds: [{ id: "message", label: "Message", channels: ["email"] }],
    },
  ],
  muted: { email: ["all"] },
  onChange: ({ channel, kind, isOn }) => [channel, kind, isOn],
})
// @ts-expect-error: a group lists its kinds
NotificationPreferences.render({ groups: [{ id: "a" }] })

export const inbox = NotificationList.render({
  items: [{ id: "n1", title: "Hi", time: new Date(), isRead: false }],
  formatTime: (date: Date) => date.toISOString(),
  onOpen: (id: string) => id,
})
// @ts-expect-error: an item says whether it was read
NotificationList.render({ items: [{ id: "n1", title: "Hi" }] })

export const details = DescriptionList.render({
  items: [
    { label: "Site", value: "a.b", href: "https://a.b", isExternal: true },
  ],
})
// @ts-expect-error: a link's address is a string
DescriptionList.render({ items: [{ label: "Site", href: 1 }] })

export const stat = Stat.render({
  value: 3,
  label: "Orders",
  onClick: () => {},
})

export const row = Switch.render({ labelPlacement: "start", isFullWidth: true })
// @ts-expect-error: the label sits at the start or the end
Switch.render({ labelPlacement: "top" })

export const apple = Button.render({ color: "contrast", children: "Apple" })
