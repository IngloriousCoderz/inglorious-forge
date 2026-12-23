import gamepad from "@iconify-icons/fa7-solid/gamepad"
import barChartOutline from "@iconify-icons/material-symbols/bar-chart-outline"
import boltOutline from "@iconify-icons/material-symbols/bolt-outline"
import checkCircleOutline from "@iconify-icons/material-symbols/check-circle-outline"
import contentCopyOutline from "@iconify-icons/material-symbols/content-copy-outline"
import deleteOutline from "@iconify-icons/material-symbols/delete-outline"
import editOutline from "@iconify-icons/material-symbols/edit-outline"
import favoriteOutline from "@iconify-icons/material-symbols/favorite-outline"
import homeOutline from "@iconify-icons/material-symbols/home-outline"
import menuOutline from "@iconify-icons/material-symbols/menu-outline"
import pauseOutline from "@iconify-icons/material-symbols/pause-outline"
import personOutline from "@iconify-icons/material-symbols/person-outline"
import searchOutline from "@iconify-icons/material-symbols/search-outline"
import settingsOutline from "@iconify-icons/material-symbols/settings-outline"
import shareOutline from "@iconify-icons/material-symbols/share-outline"
import speedOutline from "@iconify-icons/material-symbols/speed-outline"
import { createStore } from "@inglorious/store"
import { html, mount } from "@inglorious/web"

import { Button } from "../../controls/button/index.js"
import { ButtonGroup } from "../../controls/button-group/index.js"
import { Checkbox } from "../../controls/checkbox/index.js"
import { ChipPicker } from "../../controls/chip-picker/index.js"
import { Combobox } from "../../controls/combobox/index.js"
import { Fab } from "../../controls/fab/index.js"
import { FileUpload } from "../../controls/file-upload/index.js"
import { IconButton } from "../../controls/icon-button/index.js"
import { ImageCropper } from "../../controls/image-cropper/index.js"
import { Input } from "../../controls/input/index.js"
import { PasswordInput } from "../../controls/password-input/index.js"
import { RadioGroup } from "../../controls/radio-group/index.js"
import { Rating } from "../../controls/rating/index.js"
import { Select } from "../../controls/select/index.js"
import { Slider } from "../../controls/slider/index.js"
import { Switch } from "../../controls/switch/index.js"
import { Textarea } from "../../controls/textarea/index.js"
import { Avatar } from "../../data-display/avatar/index.js"
import { Badge } from "../../data-display/badge/index.js"
import { BeforeAfter } from "../../data-display/before-after/index.js"
import { Carousel } from "../../data-display/carousel/index.js"
import { Chip } from "../../data-display/chip/index.js"
import { DataGrid } from "../../data-display/data-grid/index.js"
import { DescriptionList } from "../../data-display/description-list/index.js"
import { Divider } from "../../data-display/divider/index.js"
import { Icon } from "../../data-display/icon/index.js"
import { Lightbox } from "../../data-display/lightbox/index.js"
import { List } from "../../data-display/list/index.js"
import { Stat } from "../../data-display/stat/index.js"
import { Table } from "../../data-display/table/index.js"
import { Tooltip } from "../../data-display/tooltip/index.js"
import { Typography } from "../../data-display/typography/index.js"
import { VirtualList } from "../../data-display/virtual-list/index.js"
import { ActionSheet } from "../../feedback/action-sheet/index.js"
import { Alert } from "../../feedback/alert/index.js"
import { Backdrop } from "../../feedback/backdrop/index.js"
import { ConfirmDialog } from "../../feedback/confirm-dialog/index.js"
import { Dialog } from "../../feedback/dialog/index.js"
import { LoadStatus } from "../../feedback/load-status/index.js"
import { Progress } from "../../feedback/progress/index.js"
import { PullToRefresh } from "../../feedback/pull-to-refresh/index.js"
import { Skeleton } from "../../feedback/skeleton/index.js"
import { Snackbar } from "../../feedback/snackbar/index.js"
import { Toast } from "../../feedback/toast/index.js"
import { Container } from "../../layout/container/index.js"
import { Flex } from "../../layout/flex/index.js"
import { Grid } from "../../layout/grid/index.js"
import { BottomNavigation } from "../../navigation/bottom-navigation/index.js"
import { Breadcrumbs } from "../../navigation/breadcrumbs/index.js"
import { Drawer } from "../../navigation/drawer/index.js"
import { Link } from "../../navigation/link/index.js"
import { Menu } from "../../navigation/menu/index.js"
import { Pagination } from "../../navigation/pagination/index.js"
import { SpeedDial } from "../../navigation/speed-dial/index.js"
import { Stepper } from "../../navigation/stepper/index.js"
import { Tabs } from "../../navigation/tabs/index.js"
import { Chat } from "../../patterns/chat/index.js"
import { ConnectedAccounts } from "../../patterns/connected-accounts/index.js"
import { ConsentBanner } from "../../patterns/consent-banner/index.js"
import { CropDialog } from "../../patterns/crop-dialog/index.js"
import { NotificationList } from "../../patterns/notification-list/index.js"
import { NotificationPreferences } from "../../patterns/notification-preferences/index.js"
import { PasskeyList } from "../../patterns/passkey-list/index.js"
import { PromptBar } from "../../patterns/prompt-bar/index.js"
import { SignInForm } from "../../patterns/sign-in-form/index.js"
import { SignInOptions } from "../../patterns/sign-in-options/index.js"
import { UpdateRequired } from "../../patterns/update-required/index.js"
import { Accordion } from "../../surfaces/accordion/index.js"
import { AppBar } from "../../surfaces/app-bar/index.js"
import { Card } from "../../surfaces/card/index.js"
import { Paper } from "../../surfaces/paper/index.js"
import { beforeAfterImages } from "./before-after-data.js"

const categoryMeta = {
  layout: {
    label: "Layout",
    summary:
      "Layout components define structure, spacing, and responsive flow.",
    verb: "structuring pages and layouts",
    useCases: [
      "Scaffold page sections",
      "Control spacing and alignment",
      "Build responsive grids",
    ],
  },
  controls: {
    label: "Controls",
    summary: "Controls capture user input and trigger actions.",
    verb: "capturing user input and actions",
    useCases: ["Primary actions", "Form inputs", "State toggles"],
  },
  "data-display": {
    label: "Data Display",
    summary:
      "Data display components present information, status, and metrics.",
    verb: "presenting data and status",
    useCases: ["Show metrics", "Summarize status", "Structure dense data"],
  },
  feedback: {
    label: "Feedback",
    summary: "Feedback components communicate system state and validation.",
    verb: "communicating system state and validation",
    useCases: ["Surface errors", "Indicate progress", "Confirm system actions"],
  },
  navigation: {
    label: "Navigation",
    summary:
      "Navigation components help users move between views and sections.",
    verb: "moving between views and sections",
    useCases: ["App-level navigation", "In-page navigation", "Wayfinding"],
  },
  surfaces: {
    label: "Surfaces",
    summary: "Surfaces group content and provide visual hierarchy.",
    verb: "grouping and layering content",
    useCases: [
      "Content containment",
      "Elevation and hierarchy",
      "Section organization",
    ],
  },
}

const REFRESH_DEMO_MS = 1500

const livePreviews = new Map()

const carouselSlides = [
  "#22d3ee",
  "#4f46e5",
  "#f59e0b",
  "#10b981",
  "#ef4444",
].map(
  (color, index) =>
    html`<div
      style="display:grid;place-items:center;height:14rem;border-radius:0.5rem;
             background:${color};color:#fff;font:700 2rem sans-serif;"
    >
      ${index + 1}
    </div>`,
)

const componentDetailsByPath = {
  "/layout/container": {
    summary: "Constrains content width and applies consistent gutters.",
    description:
      "Container is the primary boundary component for predictable line length and horizontal rhythm.",
    useCases: [
      "Page shell sections",
      "Readable content columns",
      "Consistent guttering",
    ],
    example: {
      code: `import { Container } from "@inglorious/ui/container"
import { Typography } from "@inglorious/ui/typography"

Container.render({
  maxWidth: "md",
  padding: "lg",
  children: Typography.render({
    variant: "h6",
    children: "Content width locked to md"
  })
})`,
      preview: () =>
        Container.render({
          maxWidth: "md",
          padding: "lg",
          children: Typography.render({
            variant: "h6",
            children: "Content width locked to md",
          }),
        }),
    },
  },
  "/layout/flex": {
    summary: "Row/column layout with alignment, gap, and wrapping control.",
    description:
      "Flex composes horizontal and vertical stacks without custom CSS rules for spacing and alignment.",
    useCases: ["Toolbar rows", "Form stacks", "Inline actions"],
    example: {
      code: `import { Flex } from "@inglorious/ui/flex"
import { Paper } from "@inglorious/ui/paper"

Flex.render({
  align: "center",
  gap: "sm",
  children: [
    Paper.render({ padding: "sm", children: "Left" }),
    Paper.render({ padding: "sm", children: "Right" })
  ]
})`,
      preview: () =>
        Flex.render({
          align: "center",
          gap: "sm",
          children: [
            Paper.render({ padding: "sm", children: "Left" }),
            Paper.render({ padding: "sm", children: "Right" }),
          ],
        }),
    },
  },
  "/layout/grid": {
    summary: "Responsive grid with consistent spacing and auto-wrapping.",
    description:
      "Grid is ideal for dashboards and card layouts where column count varies by viewport.",
    useCases: ["Card galleries", "Metric grids", "Dashboard panels"],
    example: {
      code: `import { Grid } from "@inglorious/ui/grid"
import { Paper } from "@inglorious/ui/paper"

Grid.render({
  minColumnWidth: "10rem",
  gap: "sm",
  children: [
    Paper.render({ padding: "sm", children: "A" }),
    Paper.render({ padding: "sm", children: "B" }),
    Paper.render({ padding: "sm", children: "C" }),
    Paper.render({ padding: "sm", children: "D" })
  ]
})`,
      preview: () =>
        Grid.render({
          minColumnWidth: "10rem",
          gap: "sm",
          children: [
            Paper.render({ padding: "sm", children: "A" }),
            Paper.render({ padding: "sm", children: "B" }),
            Paper.render({ padding: "sm", children: "C" }),
            Paper.render({ padding: "sm", children: "D" }),
          ],
        }),
    },
  },
  "/data-display/carousel": {
    summary: "Scroll-snapping carousel with arrows and pagination dots.",
    description:
      "Carousel lays items out in a scroll-snapping viewport: swiping, momentum and snapping come from the browser, while the current page is the only piece of entity state. Arrows and indicators are overridable sub-renders.",
    useCases: ["Image galleries", "Feature tours", "Onboarding slides"],
    example: {
      code: `import { Carousel } from "@inglorious/ui/carousel"

Carousel.render({
  id: "demo",
  label: "Example carousel",
  items: [slideOne, slideTwo, slideThree],
  page: 0,
  gap: "md",
  isFullWidth: true
})`,
      preview: () =>
        livePreview(
          { Carousel },
          {
            id: "carousel",
            type: "Carousel",
            label: "Example carousel",
            items: carouselSlides,
            page: 0,
            gap: "md",
            isInfinite: true,
            isFullWidth: true,
          },
        ),
    },
  },
  "/controls/button": {
    summary: "Action trigger with variants, colors, and shapes.",
    description:
      "Button exposes stateful styles for primary, secondary, and destructive actions.",
    useCases: ["Primary CTAs", "Dialog actions", "Toolbar commands"],
    example: {
      code: `import { Button } from "@inglorious/ui/button"

Button.render({
  variant: "default",
  color: "primary",
  children: "Save changes"
})`,
      preview: () =>
        previewRow([
          Button.render({
            variant: "default",
            color: "primary",
            children: "Primary",
          }),
          Button.render({
            variant: "outline",
            color: "primary",
            children: "Outline",
          }),
          Button.render({
            variant: "ghost",
            color: "secondary",
            children: "Ghost",
          }),
        ]),
    },
  },
  "/controls/button-group": {
    summary: "Grouped buttons for segmented or multi-select actions.",
    description:
      "Button Group handles selection state while keeping controls visually attached.",
    useCases: ["Segmented filters", "Mode switches", "Batch actions"],
    example: {
      code: `import { ButtonGroup } from "@inglorious/ui/button-group"

ButtonGroup.render({
  value: "week",
  buttons: [
    { id: "day", label: "Day" },
    { id: "week", label: "Week" },
    { id: "month", label: "Month" }
  ]
})`,
      preview: () =>
        ButtonGroup.render({
          value: "week",
          buttons: [
            { id: "day", label: "Day" },
            { id: "week", label: "Week" },
            { id: "month", label: "Month" },
          ],
        }),
    },
  },
  "/controls/checkbox": {
    summary: "Binary choice with optional indeterminate state.",
    description:
      "Checkboxes allow multi-select within lists and forms while staying compact.",
    useCases: ["Bulk selection", "Settings toggles", "Agreement fields"],
    example: {
      code: `import { Checkbox } from "@inglorious/ui/checkbox"

Checkbox.render({
  label: "Send weekly report",
  isChecked: true
})`,
      preview: () =>
        previewColumn([
          Checkbox.render({
            label: "Send weekly report",
            isChecked: true,
          }),
          Checkbox.render({
            label: "Email notifications",
            isChecked: false,
          }),
        ]),
    },
  },
  "/controls/chip-picker": {
    name: "Chip Picker",
    summary: "Toggle chips for picking several options at once.",
    description:
      "Chip Picker lays out options as toggle chips in a labelled fieldset. Every chip shows its state at a glance, which suits short option sets better than a dropdown.",
    useCases: ["Interests and tags", "Quick filters", "Short multi-choice"],
    example: {
      code: `import { ChipPicker } from "@inglorious/ui/chip-picker"

ChipPicker.render({
  label: "Interests",
  hint: "Pick as many as you like.",
  options: ["Design", "Music", "Sports", "Travel", "Cooking"],
  value: ["Design", "Travel"],
  onToggle: (value) => api.notify("#interests:toggle", value)
})`,
      preview: () =>
        livePreview(
          {
            ChipPickerDemo: {
              toggle(entity, option) {
                entity.value = entity.value.includes(option)
                  ? entity.value.filter((value) => value !== option)
                  : [...entity.value, option]
              },
              render(entity, api) {
                return ChipPicker.render({
                  label: "Interests",
                  hint: "Pick as many as you like.",
                  options: ["Design", "Music", "Sports", "Travel", "Cooking"],
                  value: entity.value,
                  onToggle: (option) =>
                    api.notify(`#${entity.id}:toggle`, option),
                })
              },
            },
          },
          {
            id: "chipPicker",
            type: "ChipPickerDemo",
            value: ["Design", "Travel"],
          },
        ),
    },
  },
  "/data-display/before-after": {
    name: "Before / After",
    summary: "Drag-to-compare slider for two overlaid images.",
    description:
      "Before/After overlays two images and reveals the top one with a draggable divider. The reveal is pure CSS (clip-path) and the divider position is the only piece of entity state; the divider and handle follow the active theme and color mode.",
    useCases: ["Image comparisons", "Before/after edits", "Visual diffs"],
    example: {
      code: `import { BeforeAfter } from "@inglorious/ui/before-after"

BeforeAfter.render({
  id: "demo",
  before: { src: "before.jpg", alt: "Before" },
  after: { src: "after.jpg", alt: "After" },
  position: 50,
  isFullWidth: true
})`,
      preview: () =>
        livePreview(
          { BeforeAfter },
          {
            id: "beforeAfter",
            type: "BeforeAfter",
            before: beforeAfterImages.before,
            after: beforeAfterImages.after,
            position: 50,
            isFullWidth: true,
          },
        ),
    },
  },
  "/controls/combobox": {
    summary: "Searchable dropdown with multi-select and tag support.",
    description:
      "Combobox facilitates selection from large option sets with autocomplete, tag-based multi-select, and custom filtering.",
    useCases: ["Tag selection", "Data filtering", "Complex forms"],
    example: {
      code: `import { Combobox } from "@inglorious/ui/combobox"

Combobox.render({
  label: "Frameworks",
  placeholder: "Select frameworks...",
  isMulti: true,
  isSearchable: true,
  isClearable: true,
  options: [
    { label: "React", value: "react" },
    { label: "Angular", value: "angular" },
    { label: "Vue", value: "vue" },
    { label: "Svelte", value: "svelte" },
    { label: "Inglorious", value: "inglorious" }
  ],
  selectedValue: ["inglorious"]
})`,
      preview: () =>
        livePreview(
          { Combobox },
          {
            id: "combobox",
            type: "Combobox",
            label: "Frameworks",
            placeholder: "Select frameworks...",
            isMulti: true,
            isSearchable: true,
            isClearable: true,
            options: [
              { label: "React", value: "react" },
              { label: "Angular", value: "angular" },
              { label: "Vue", value: "vue" },
              { label: "Svelte", value: "svelte" },
              { label: "Inglorious", value: "inglorious" },
            ],
            selectedValue: ["inglorious"],
          },
        ),
    },
  },
  "/controls/fab": {
    summary: "Floating action button for dominant, contextual actions.",
    description:
      "FABs emphasize the most important action in a view, especially on mobile.",
    useCases: ["Create actions", "Quick add", "Contextual primary"],
    example: {
      code: `import { Fab } from "@inglorious/ui/fab"

Fab.render({
  isExtended: true,
  children: "Create"
})`,
      preview: () =>
        previewRow([
          Fab.render({ children: "+" }),
          Fab.render({ isExtended: true, children: "Create" }),
        ]),
    },
  },
  "/controls/icon-button": {
    summary: "Compact icon-only button with optional label.",
    description:
      "Icon Button is optimized for toolbars and dense control clusters.",
    useCases: ["Toolbar controls", "Inline actions", "Overflow triggers"],
    example: {
      code: `import { IconButton } from "@inglorious/ui/icon-button"
import { Icon } from "@inglorious/ui/icon"
import settingsOutline from "@iconify-icons/material-symbols/settings-outline"
import shareOutline from "@iconify-icons/material-symbols/share-outline"

IconButton.render({
  icon: Icon.render({ icon: settingsOutline }),
  label: "Settings",
  variant: "ghost"
})`,
      preview: () =>
        previewRow([
          IconButton.render({
            icon: Icon.render({ icon: settingsOutline }),
            label: "Settings",
            variant: "ghost",
          }),
          IconButton.render({
            icon: Icon.render({ icon: favoriteOutline }),
            label: "Favorite",
            variant: "ghost",
          }),
        ]),
    },
  },
  "/controls/image-cropper": {
    name: "Image Cropper",
    summary: "Movable, resizable crop frame over a whole image.",
    description:
      "Image Cropper shows the whole image with a frame the user moves, resizes, pinches and scrolls, freely or locked to an aspect ratio. The frame is kept in image fractions, and cropImage turns it into an encoded Blob in the browser.",
    useCases: [
      "Profile photos",
      "Cover images",
      "Uploads framed before saving",
    ],
    example: {
      code: `import { cropImage, ImageCropper } from "@inglorious/ui/image-cropper"

ImageCropper.render({
  id: "demo",
  src: URL.createObjectURL(file),
  aspectRatio: 1
})

// Later, with the entity's rect:
const blob = await cropImage(file, entity.rect, { maxWidth: 512, maxHeight: 512 })`,
      preview: () =>
        livePreview(
          { ImageCropper },
          {
            id: "imageCropper",
            type: "ImageCropper",
            label: "Crop the photo",
            src: beforeAfterImages.after.src,
            aspectRatio: 1,
          },
        ),
    },
  },
  "/controls/input": {
    summary: "Text input with labeling, validation, and helper text.",
    description:
      "Input exposes states for errors and hints while keeping layout consistent.",
    useCases: ["Forms", "Search fields", "Inline editing"],
    example: {
      code: `import { Input } from "@inglorious/ui/input"

Input.render({
  label: "Email",
  inputType: "email",
  placeholder: "name@company.com",
  hint: "We will not share your email"
})`,
      preview: () =>
        previewColumn([
          Input.render({
            label: "Email",
            inputType: "email",
            placeholder: "name@company.com",
            hint: "We will not share your email",
            value: "",
          }),
          Input.render({
            label: "Password",
            inputType: "password",
            placeholder: "••••••••",
            value: "",
          }),
        ]),
    },
  },
  "/controls/password-input": {
    summary: "Password field with a button that shows it as text.",
    description:
      "Password Input is an Input whose button shows the password while isVisible, keeping the caret in the field.",
    useCases: ["Sign-in", "Sign-up", "Password changes"],
    example: {
      code: `import { PasswordInput } from "@inglorious/ui/password-input"

PasswordInput.render({
  label: "Password",
  autocomplete: "current-password",
  isVisible: entity.isPasswordVisible,
  onVisibilityToggle: (isVisible) =>
    api.notify("#form:passwordShow", isVisible)
})`,
      preview: () =>
        PasswordInput.render({
          label: "Password",
          value: "correct horse",
          onVisibilityToggle: () => {},
        }),
    },
  },
  "/controls/file-upload": {
    summary:
      "File selection area for uploads, attachments, and drag-and-drop flows.",
    description:
      "FileUpload wraps the native file input in a clearer interaction area while preserving validation, hints, and selected file summaries.",
    useCases: ["Attachments", "Bulk upload", "Resume and invoice submissions"],
    example: {
      code: `import { FileUpload } from "@inglorious/ui/file-upload"

FileUpload.render({
  label: "Resume",
  accept: ".pdf,.doc,.docx",
  selectedFiles: ["resume.pdf"],
  hint: "PDF or DOCX up to 5MB"
})`,
      preview: () =>
        previewColumn([
          FileUpload.render({
            label: "Resume",
            accept: ".pdf,.doc,.docx",
            selectedFiles: ["resume.pdf"],
            hint: "PDF or DOCX up to 5MB",
          }),
          FileUpload.render({
            label: "Attachments",
            isMultiple: true,
            selectedFiles: ["brief.pdf", "notes.md"],
          }),
        ]),
    },
  },
  "/controls/textarea": {
    summary: "Multi-line text entry with validation and auto-sizing support.",
    description:
      "Textarea is built for longer responses and keeps its height aligned with the content while supporting helper text and validation states.",
    useCases: [
      "Message bodies",
      "Long-form notes",
      "Descriptions and feedback",
    ],
    example: {
      code: `import { Textarea } from "@inglorious/ui/textarea"

Textarea.render({
  label: "Project details",
  placeholder: "Describe the scope and constraints",
  rows: 4,
  hint: "A few sentences are enough"
})`,
      preview: () =>
        previewColumn([
          Textarea.render({
            label: "Project details",
            placeholder: "Describe the scope and constraints",
            rows: 4,
            hint: "A few sentences are enough",
            value: "",
          }),
          Textarea.render({
            label: "Notes",
            value:
              "The migration is nearly complete and we're validating the edge cases.",
            error: "Please keep it under 280 characters.",
          }),
        ]),
    },
  },
  "/controls/radio-group": {
    summary: "Single-choice selection among visible options.",
    description:
      "Radio Group ensures mutual exclusivity with explicit option labels.",
    useCases: ["Plan selection", "Single-choice forms", "Mode switching"],
    example: {
      code: `import { RadioGroup } from "@inglorious/ui/radio-group"

RadioGroup.render({
  label: "Billing",
  value: "annual",
  options: [
    { label: "Monthly", value: "monthly" },
    { label: "Annual", value: "annual" }
  ]
})`,
      preview: () =>
        RadioGroup.render({
          label: "Billing",
          value: "annual",
          options: [
            { label: "Monthly", value: "monthly" },
            { label: "Annual", value: "annual" },
          ],
        }),
    },
  },
  "/controls/rating": {
    summary: "Discrete rating control with custom symbols.",
    description:
      "Rating captures qualitative feedback with a numeric value backing it.",
    useCases: ["Reviews", "Quality scoring", "Satisfaction"],
    example: {
      code: `import { Rating } from "@inglorious/ui/rating"

Rating.render({
  value: 4,
  max: 5
})`,
      preview: () => Rating.render({ value: 4, max: 5 }),
    },
  },
  "/controls/select": {
    summary: "Dropdown selection for compact option lists.",
    description:
      "Select keeps forms tight while preserving clear option labels.",
    useCases: ["Filters", "Country selectors", "Form fields"],
    example: {
      code: `import { Select } from "@inglorious/ui/select"

Select.render({
  value: "active",
  options: [
    { value: "active", label: "Active" },
    { value: "paused", label: "Paused" },
    { value: "archived", label: "Archived" }
  ]
})`,
      preview: () =>
        Select.render({
          value: "active",
          options: [
            { value: "active", label: "Active" },
            { value: "paused", label: "Paused" },
            { value: "archived", label: "Archived" },
          ],
        }),
    },
  },
  "/controls/slider": {
    summary: "Continuous range input with numeric feedback.",
    description:
      "Slider is ideal for approximate values like volume or thresholds.",
    useCases: ["Range filters", "Preference tuning", "Threshold settings"],
    example: {
      code: `import { Slider } from "@inglorious/ui/slider"

Slider.render({
  label: "Volume",
  value: 32,
  min: 0,
  max: 100
})`,
      preview: () =>
        Slider.render({ label: "Volume", value: 32, min: 0, max: 100 }),
    },
  },
  "/controls/switch": {
    summary: "Binary toggle with immediate state feedback.",
    description:
      "Switches represent live state and can be flipped without confirmation.",
    useCases: ["Feature flags", "Settings", "Live states"],
    example: {
      code: `import { Switch } from "@inglorious/ui/switch"

Switch.render({
  label: "Auto-sync",
  isChecked: true
})`,
      preview: () =>
        previewColumn([
          Switch.render({ label: "Auto-sync", isChecked: true }),
          Switch.render({ label: "Offline mode", isChecked: false }),
        ]),
    },
  },
  "/data-display/avatar": {
    summary: "Identity marker with image, initials, or fallback content.",
    description:
      "Avatar supports automatic color hashing and multiple shapes/sizes.",
    useCases: ["User lists", "Assignees", "Account menus"],
    example: {
      code: `import { Avatar } from "@inglorious/ui/avatar"

Avatar.render({
  initials: "JD",
  color: "auto"
})`,
      preview: () =>
        previewRow([
          Avatar.render({ initials: "JD", color: "auto" }),
          Avatar.render({ src: "/transparent.png", shape: "square" }),
        ]),
    },
  },
  "/data-display/badge": {
    summary: "Compact label for status, counts, or metadata.",
    description: "Badges are lightweight chips for quick semantic emphasis.",
    useCases: ["Status tags", "Counts", "Category labels"],
    example: {
      code: `import { Badge } from "@inglorious/ui/badge"

Badge.render({
  color: "success",
  children: "LIVE"
})`,
      preview: () =>
        previewRow([
          Badge.render({ color: "success", children: "LIVE" }),
          Badge.render({ color: "warning", children: "BETA" }),
          Badge.render({ color: "info", children: "NEW" }),
        ]),
    },
  },
  "/data-display/chip": {
    summary: "Compact token for filters, tags, or selections.",
    description: "Chips are best for quick filters or removable selections.",
    useCases: ["Tag lists", "Filter pills", "Multi-select"],
    example: {
      code: `import { Chip } from "@inglorious/ui/chip"

Chip.render({
  children: "Priority: High",
  color: "warning"
})`,
      preview: () =>
        previewRow([
          Chip.render({ children: "Priority: High", color: "warning" }),
          Chip.render({ children: "Assigned", color: "success" }),
          Chip.render({ children: "Blocked", color: "error" }),
        ]),
    },
  },
  "/data-display/data-grid": {
    summary: "Feature-rich data grid with sorting, filtering, and paging.",
    description:
      "Data Grid supports structured datasets with built-in pagination and search hooks.",
    useCases: ["Admin tables", "Operational dashboards", "Data exports"],
    example: {
      code: `import { DataGrid } from "@inglorious/ui/data-grid"

DataGrid.render({
  rowId: "id",
  columns: [
    { id: "id", title: "ID", type: "number", isSortable: true },
    { id: "name", title: "Name" },
    { id: "status", title: "Status" }
  ],
  rows: [
    { id: 1, name: "Alpha", status: "Active" },
    { id: 2, name: "Beta", status: "Paused" },
    { id: 3, name: "Gamma", status: "Active" }
  ],
  filters: {},
  sorts: [],
  selection: [],
  pagination: { page: 0, pageSize: 3, pageSizes: [3, 6] }
})`,
      preview: () =>
        livePreview(
          { DataGrid },
          {
            id: "dataGrid",
            type: "DataGrid",
            rowId: "id",
            columns: [
              { id: "id", title: "ID", type: "number", isSortable: true },
              { id: "name", title: "Name" },
              { id: "status", title: "Status" },
            ],
            rows: [
              { id: 1, name: "Alpha", status: "Active" },
              { id: 2, name: "Beta", status: "Paused" },
              { id: 3, name: "Gamma", status: "Active" },
            ],
            filters: {},
            sorts: [],
            selection: [],
            pagination: { page: 0, pageSize: 3, pageSizes: [3, 6] },
          },
        ),
    },
  },
  "/data-display/description-list": {
    summary: "Labels and their values, such as a profile's details.",
    description:
      "Description List pairs each label with its value in a dl, links a value with href and shows emptyValue for an empty one.",
    useCases: ["Profile details", "Order summaries", "Settings overviews"],
    example: {
      code: `import { DescriptionList } from "@inglorious/ui/description-list"

DescriptionList.render({
  items: [
    { label: "Email", value: user.email },
    { label: "Website", value: user.site, href: user.siteUrl, isExternal: true }
  ]
})`,
      preview: () =>
        DescriptionList.render({
          items: [
            { label: "Email", value: "ada@example.com" },
            { label: "City", value: "Turin" },
            { label: "Phone", value: "" },
          ],
        }),
    },
  },
  "/data-display/divider": {
    summary: "Lightweight separator between content groups.",
    description:
      "Divider adds visual rhythm without introducing heavy borders.",
    useCases: ["Section boundaries", "List grouping", "Sidebars"],
    example: {
      code: `import { Divider } from "@inglorious/ui/divider"

Divider.render({ orientation: "horizontal" })`,
      preview: () =>
        previewColumn([
          Typography.render({ variant: "body2", children: "Section A" }),
          Divider.render({ orientation: "horizontal" }),
          Typography.render({ variant: "body2", children: "Section B" }),
        ]),
    },
  },
  "/data-display/icon": {
    summary: "Icons from any Iconify set, drawn as inline SVG.",
    description:
      "Icon draws an icon from Material Symbols, Font Awesome or any other Iconify set at the size of the text, or wraps a glyph.",
    useCases: ["Inline cues", "Status indicators", "UI affordances"],
    example: {
      code: `import { Icon } from "@inglorious/ui/icon"
import boltOutline from "@iconify-icons/material-symbols/bolt-outline"
import gamepad from "@iconify-icons/fa7-solid/gamepad"

Icon.render({ icon: boltOutline, size: "lg" })
Icon.render({ icon: gamepad, size: "lg" })
Icon.render({ children: "★", size: "lg" })`,
      preview: () =>
        previewRow([
          Icon.render({ icon: boltOutline, size: "lg" }),
          Icon.render({ icon: gamepad, size: "lg" }),
          Icon.render({ size: "lg", children: "★" }),
        ]),
    },
  },
  "/data-display/list": {
    summary: "Structured lists with optional icons and secondary text.",
    description:
      "List supports nested items, selection state, and action affordances.",
    useCases: ["Navigation menus", "Activity feeds", "Result lists"],
    example: {
      code: `import { List } from "@inglorious/ui/list"

List.render({
  items: [
    { id: "alpha", primary: "Alpha", secondary: "Ready" },
    { id: "beta", primary: "Beta", secondary: "Paused" }
  ]
})`,
      preview: () =>
        List.render({
          isInset: true,
          items: [
            {
              id: "alpha",
              primary: "Alpha",
              secondary: "Ready",
              icon: Icon.render({ icon: boltOutline, size: "sm" }),
            },
            {
              id: "beta",
              primary: "Beta",
              secondary: "Paused",
              icon: Icon.render({ icon: pauseOutline, size: "sm" }),
            },
          ],
        }),
    },
  },
  "/data-display/stat": {
    summary: "A figure with its label, optionally a button.",
    description:
      "Stat shows a count or a value with what it counts under it; with onClick it opens what it counts.",
    useCases: ["Profile counters", "Dashboard figures", "Filters by status"],
    example: {
      code: `import { Stat } from "@inglorious/ui/stat"

Stat.render({
  value: stats.orders,
  label: "Orders",
  onClick: () => api.notify("#router:navigate", "/orders")
})`,
      preview: () =>
        Flex.render({
          direction: "row",
          gap: "sm",
          children: [
            Stat.render({ value: 4, label: "Open", onClick: () => {} }),
            Stat.render({ value: 27, label: "Reviews", onClick: () => {} }),
          ],
        }),
    },
  },
  "/data-display/table": {
    summary: "Lightweight table for structured data.",
    description:
      "Table is a minimal data layout when you do not need full grid features.",
    useCases: ["Reports", "Billing summaries", "Audit tables"],
    example: {
      code: `import { Table } from "@inglorious/ui/table"

Table.render({
  isStriped: true,
  columns: [
    { id: "name", label: "Name" },
    { id: "role", label: "Role" }
  ],
  rows: [
    { id: 1, name: "Alex", role: "Owner" },
    { id: 2, name: "Sam", role: "Editor" }
  ]
})`,
      preview: () =>
        Table.render({
          isStriped: true,
          columns: [
            { id: "name", label: "Name" },
            { id: "role", label: "Role" },
          ],
          rows: [
            { id: 1, name: "Alex", role: "Owner" },
            { id: 2, name: "Sam", role: "Editor" },
          ],
        }),
    },
  },
  "/data-display/tooltip": {
    summary: "On-hover or focus help text for dense UIs.",
    description:
      "Tooltip keeps interfaces clean while still exposing contextual help.",
    useCases: ["Icon explanations", "Truncated labels", "Inline hints"],
    example: {
      code: `import { Tooltip } from "@inglorious/ui/tooltip"

Tooltip.render({
  isOpen: true,
  content: "Copy to clipboard",
  children: "Hover me"
})`,
      preview: () =>
        Tooltip.render({
          isOpen: true,
          content: "Copy to clipboard",
          children: IconButton.render({
            icon: Icon.render({ icon: contentCopyOutline }),
            label: "Copy",
            variant: "ghost",
          }),
        }),
    },
  },
  "/data-display/typography": {
    summary: "Text styles for hierarchy and consistent rhythm.",
    description:
      "Typography tokens enforce consistent sizing, weight, and color across surfaces.",
    useCases: ["Headings", "Body text", "Meta labels"],
    example: {
      code: `import { Typography } from "@inglorious/ui/typography"

Typography.render({
  variant: "h5",
  children: "Section title"
})`,
      preview: () =>
        previewColumn([
          Typography.render({ variant: "h5", children: "Section title" }),
          Typography.render({
            variant: "body1",
            children: "Body text uses a readable line height.",
          }),
          Typography.render({
            variant: "body2",
            color: "secondary",
            children: "Secondary metadata label",
          }),
        ]),
    },
  },
  "/patterns/chat": {
    summary: "Conversation log with a composer for the next message.",
    description:
      "Chat keeps the messages and the draft; the app answers by handling messageSend and adds replies with messageAdd, replyStart and replyEnd. Enter sends, Shift+Enter starts a new line.",
    useCases: ["Assistants", "Support conversations", "Guided input"],
    example: {
      code: `import { Chat } from "@inglorious/ui/chat"

const store = createStore({
  types: { Chat },
  entities: {
    chat: {
      type: "Chat",
      messages: [
        { id: "m1", role: "user", content: "Where did my money go?" },
        { id: "m2", role: "assistant", content: "Rent took most of it." }
      ]
    }
  }
})`,
      preview: () =>
        html`<div class="iw-component-preview-chat">
          ${livePreview(
            {
              Chat: {
                ...Chat,
                messageSend(entity, text) {
                  const count = entity.messages.length
                  Chat.messageSend(entity, text)
                  if (entity.messages.length === count) return
                  Chat.messageAdd(entity, {
                    content: "Thanks! Food came second, at €173 this month.",
                  })
                },
              },
            },
            {
              id: "chat",
              type: "Chat",
              messages: [
                {
                  id: "m1",
                  role: "user",
                  content: "Where did my money go this month?",
                },
                {
                  id: "m2",
                  role: "assistant",
                  content: "Rent took €900 of the €1,076 you spent.",
                },
              ],
            },
          )}
        </div>`,
    },
  },
  "/data-display/lightbox": {
    summary: "Full-screen image viewer with swipe and arrow navigation.",
    description:
      "Lightbox shows images one at a time in a modal dialog. Arrows, the arrow keys and a horizontal swipe step through them; Esc, the close button and a press outside the image close it.",
    useCases: ["Photo galleries", "Product images", "Attachments"],
    example: {
      code: `import { Lightbox } from "@inglorious/ui/lightbox"

Lightbox.render({
  isOpen: true,
  images: [{ src: "before.jpg", alt: "Before" }, { src: "after.jpg", alt: "After" }],
  index: 0,
  onStep: (step) => api.notify("#gallery:step", step),
  onClose: () => api.notify("#gallery:close")
})`,
      preview: () =>
        overlayPreview("lightbox", "Open photos", (entity, handlers) =>
          Lightbox.render({
            isOpen: entity.isOpen,
            images: [beforeAfterImages.before, beforeAfterImages.after],
            index: entity.step,
            onStep: handlers.onStep,
            onClose: handlers.onClose,
          }),
        ),
    },
  },
  "/data-display/virtual-list": {
    name: "Virtual List",
    summary: "Scrolling list that only mounts the items in view.",
    description:
      "Virtual List renders thousands of rows by keeping only the visible ones, plus a buffer, in the DOM. It measures the first item and recomputes the visible range on scroll; the type's renderItem draws each row.",
    useCases: ["Long feeds", "Logs", "Large result sets"],
    example: {
      code: `import { VirtualList } from "@inglorious/ui/virtual-list"

const Orders = {
  ...VirtualList,
  renderItem(entity, { item }) {
    return html\`<div class="order">\${item.name}</div>\`
  }
}

// entity: { type: "Orders", items, viewportHeight: 240 }`,
      preview: () =>
        html`<div class="iw-component-preview-fill">
          ${livePreview(
            {
              Orders: {
                ...VirtualList,
                renderItem(entity, { item }) {
                  return html`<div class="iw-component-preview-list-item">
                    ${item.name}
                  </div>`
                },
              },
            },
            {
              id: "virtualList",
              type: "Orders",
              viewportHeight: 240,
              items: Array.from({ length: 10000 }, (_, index) => ({
                id: index,
                name: `Order #${index + 1}`,
              })),
            },
          )}
        </div>`,
    },
  },
  "/feedback/alert": {
    summary: "Inline status messaging with severity and variants.",
    description:
      "Alert surfaces contextual feedback without interrupting the flow.",
    useCases: ["Validation errors", "Success banners", "System warnings"],
    example: {
      code: `import { Alert } from "@inglorious/ui/alert"

Alert.render({
  title: "Payment failed",
  description: "Card expired on 04/24",
  severity: "error"
})`,
      preview: () =>
        Alert.render({
          title: "Payment failed",
          description: "Card expired on 04/24",
          severity: "error",
        }),
    },
  },
  "/feedback/backdrop": {
    summary: "Blocking overlay to focus attention or indicate loading.",
    description:
      "Backdrop dims the app surface and optionally displays a loading cue.",
    useCases: ["Blocking operations", "Modal focus", "Loading states"],
    example: {
      code: `import { Backdrop } from "@inglorious/ui/backdrop"

Backdrop.render({
  isOpen: true,
  children: "Processing..."
})`,
      preview: () =>
        Backdrop.render({
          isOpen: true,
          children: "Processing...",
        }),
    },
  },
  "/feedback/dialog": {
    summary: "Modal dialog for confirmations and focused tasks.",
    description:
      "Dialog interrupts flow for explicit confirmation or data entry.",
    useCases: ["Destructive actions", "Confirmations", "Focused forms"],
    example: {
      code: `import { Dialog } from "@inglorious/ui/dialog"
import { Button } from "@inglorious/ui/button"

Dialog.render({
  isOpen: true,
  title: "Delete record",
  description: "This action cannot be undone.",
  actions: Button.render({ children: "Confirm" })
})`,
      preview: () =>
        Dialog.render({
          isOpen: true,
          isModal: false,
          title: "Delete record",
          description: "This action cannot be undone.",
          actions: previewRow([
            Button.render({
              variant: "ghost",
              color: "secondary",
              children: "Cancel",
            }),
            Button.render({
              variant: "default",
              color: "error",
              children: "Delete",
            }),
          ]),
        }),
    },
  },
  "/feedback/progress": {
    summary: "Linear or circular progress indicators.",
    description:
      "Progress communicates activity for async or long-running operations.",
    useCases: ["Uploads", "Background tasks", "Step completion"],
    example: {
      code: `import { Progress } from "@inglorious/ui/progress"

Progress.render({
  variant: "linear",
  value: 45
})`,
      preview: () =>
        previewColumn([
          Progress.render({ variant: "linear", value: 45 }),
          Progress.render({ variant: "circular", value: 72, size: 48 }),
        ]),
    },
  },
  "/feedback/skeleton": {
    summary: "Placeholder surfaces to reduce perceived loading time.",
    description: "Skeleton preserves layout while content is still loading.",
    useCases: ["Card placeholders", "List loading", "Async fetches"],
    example: {
      code: `import { Skeleton } from "@inglorious/ui/skeleton"

Skeleton.render({
  variant: "text",
  lines: 3
})`,
      preview: () =>
        previewColumn([
          Skeleton.render({ variant: "text", lines: 3 }),
          Skeleton.render({ variant: "rect", height: 80 }),
        ]),
    },
  },
  "/feedback/snackbar": {
    summary: "Transient notification with optional action.",
    description: "Snackbar provides quick feedback without blocking the user.",
    useCases: ["Save confirmations", "Undo prompts", "Background updates"],
    example: {
      code: `import { Snackbar } from "@inglorious/ui/snackbar"

Snackbar.render({
  isOpen: true,
  message: "Saved",
  action: "Undo"
})`,
      preview: () =>
        Snackbar.render({
          isOpen: true,
          message: "Saved",
          action: Link.render({ href: "#", children: "Undo" }),
        }),
    },
  },
  "/feedback/action-sheet": {
    name: "Action Sheet",
    summary: "Sheet of choices about one thing, with cancel set apart.",
    description:
      "Action Sheet offers actions such as Share, Edit or Delete for one item. Picking an action runs it and closes the sheet. On narrow screens it rises from the bottom edge and can be dragged away; wider, it is a small centred dialog.",
    useCases: ["Item menus on mobile", "Share options", "Contextual actions"],
    example: {
      code: `import { ActionSheet } from "@inglorious/ui/action-sheet"

ActionSheet.render({
  isOpen: true,
  title: "Photo",
  actions: [
    { label: "Share", icon: Icon.render({ icon: shareOutline }) },
    { label: "Edit", icon: Icon.render({ icon: editOutline }) },
    { label: "Delete", color: "error", icon: Icon.render({ icon: deleteOutline }) }
  ],
  onClose: () => api.notify("#photoActions:close")
})`,
      preview: () =>
        overlayPreview("actionSheet", "Photo options", (entity, handlers) =>
          ActionSheet.render({
            isOpen: entity.isOpen,
            title: "Photo",
            actions: [
              { label: "Share", icon: Icon.render({ icon: shareOutline }) },
              { label: "Edit", icon: Icon.render({ icon: editOutline }) },
              {
                label: "Delete",
                color: "error",
                icon: Icon.render({ icon: deleteOutline }),
              },
            ],
            onClose: handlers.onClose,
          }),
        ),
    },
  },
  "/feedback/confirm-dialog": {
    name: "Confirm Dialog",
    summary: "Asks to confirm an action before it runs.",
    description:
      "Confirm Dialog is a sheet with the confirm button first. A danger tone marks destructive actions, and while busy it cannot be dismissed and shows its busy label.",
    useCases: ["Deleting records", "Signing out", "Irreversible changes"],
    example: {
      code: `import { ConfirmDialog } from "@inglorious/ui/confirm-dialog"

ConfirmDialog.render({
  isOpen: true,
  message: "Delete this job? Applicants will be notified.",
  confirmLabel: "Delete",
  busyLabel: "Deleting…",
  onConfirm: () => api.notify("#job:delete"),
  onCancel: () => api.notify("#deleteJob:close")
})`,
      preview: () =>
        overlayPreview("confirmDialog", "Delete job", (entity, handlers) =>
          ConfirmDialog.render({
            isOpen: entity.isOpen,
            message: "Delete this job? Applicants will be notified.",
            confirmLabel: "Delete",
            onConfirm: handlers.onClose,
            onCancel: handlers.onClose,
          }),
        ),
    },
  },
  "/patterns/consent-banner": {
    name: "Consent Banner",
    summary: "Non-blocking banner asking for consent, without nudging.",
    description:
      "Consent Banner asks for consent, such as to cookies or analytics. Accept and reject look the same, and closing it rejects. Pair it with createAnalytics from @inglorious/web/analytics, whose entity's isAsking opens it.",
    useCases: ["Cookie consent", "Analytics opt-in", "Privacy choices"],
    example: {
      code: `import { ConsentBanner } from "@inglorious/ui/consent-banner"

ConsentBanner.render({
  isOpen: analytics.isAsking,
  title: "Help us improve",
  message: "May we count visits anonymously?",
  onAccept: () => api.notify("#analytics:analyticsConsent", true),
  onReject: () => api.notify("#analytics:analyticsConsent", false)
})`,
      preview: () =>
        overlayPreview("consentBanner", "Ask for consent", (entity, handlers) =>
          ConsentBanner.render({
            id: "dashboard-consent-banner",
            isOpen: entity.isOpen,
            title: "Help us improve",
            message: "May we count visits anonymously?",
            onAccept: handlers.onClose,
            onReject: handlers.onClose,
          }),
        ),
    },
  },
  "/patterns/crop-dialog": {
    name: "Crop Dialog",
    summary: "Image Cropper in a dialog, with cancel and apply.",
    description:
      "Crop Dialog renders an Image Cropper entity between cancel and apply buttons. Apply stays disabled until the image has loaded, then passes the cropper's rect; a load error shows inline.",
    useCases: ["Avatar uploads", "Cover photos", "Framing before saving"],
    example: {
      code: `import { CropDialog } from "@inglorious/ui/crop-dialog"

CropDialog.render(
  {
    isOpen: true,
    cropperId: "avatarCropper",
    title: "Crop your photo",
    onCancel: () => api.notify("#avatar:cropCancel"),
    onApply: (rect) => api.notify("#avatar:cropApply", rect)
  },
  api
)`,
      preview: () =>
        overlayPreview(
          "cropDialog",
          "Crop photo",
          (entity, handlers, api) =>
            CropDialog.render(
              {
                isOpen: entity.isOpen,
                cropperId: "cropDialogCropper",
                title: "Crop your photo",
                onCancel: handlers.onClose,
                onApply: handlers.onClose,
              },
              api,
            ),
          {
            types: { ImageCropper },
            entities: {
              cropDialogCropper: {
                type: "ImageCropper",
                label: "Crop the photo",
                src: beforeAfterImages.after.src,
                aspectRatio: 1,
              },
            },
          },
        ),
    },
  },
  "/feedback/load-status": {
    name: "Load Status",
    summary: "Error, loader or empty message in place of loaded content.",
    description:
      "Load Status renders where a load stands instead of what it loads: an error, a loader or an empty message, in that order. Otherwise it renders content, a function that runs only once there is something to show.",
    useCases: ["Fetched lists", "Search results", "Lazy panels"],
    example: {
      code: `import { LoadStatus } from "@inglorious/ui/load-status"

LoadStatus.render({
  isLoading: orders.status === "loading",
  isError: orders.status === "error",
  error: "Couldn't load your orders.",
  isEmpty: !orders.items.length,
  emptyText: "No orders yet.",
  content: () => renderOrders(orders.items)
})`,
      preview: () =>
        previewRow([
          LoadStatus.render({ isLoading: true }),
          LoadStatus.render({ isEmpty: true, emptyText: "No orders yet." }),
          LoadStatus.render({
            isError: true,
            error: "Couldn't load your orders.",
          }),
        ]),
    },
  },
  "/feedback/pull-to-refresh": {
    name: "Pull to Refresh",
    summary: "Refreshes scrolling content when pulled down from the top.",
    description:
      "Pull to Refresh wraps scrolling content as in mobile apps. Past the threshold it ticks, and letting go calls onRefresh; the spinner stays while refreshing. It is touch only, so offer a button on desktop too.",
    useCases: ["Feeds", "Inboxes", "Mobile lists"],
    example: {
      code: `import { PullToRefresh } from "@inglorious/ui/pull-to-refresh"

PullToRefresh.render({
  isRefreshing: inbox.isRefreshing,
  onRefresh: () => api.notify("#inbox:refresh"),
  children: renderMessages(inbox.messages)
})`,
      preview: () =>
        livePreview(
          {
            InboxDemo: {
              refresh(entity, payload, api) {
                if (entity.isRefreshing) return
                entity.isRefreshing = true
                const { id } = entity
                setTimeout(
                  () => api.notify(`#${id}:refreshEnd`),
                  REFRESH_DEMO_MS,
                )
              },
              refreshEnd(entity) {
                entity.isRefreshing = false
                entity.refreshCount += 1
              },
              render(entity, api) {
                const onRefresh = () => api.notify(`#${entity.id}:refresh`)
                return previewColumn([
                  PullToRefresh.render({
                    isRefreshing: entity.isRefreshing,
                    onRefresh,
                    children: List.render({
                      items: [
                        {
                          id: "status",
                          primary: `Refreshes: ${entity.refreshCount}`,
                          secondary: "Pull down on a touch screen",
                        },
                        { id: "invoice", primary: "Invoice #1042 paid" },
                        { id: "welcome", primary: "Welcome aboard" },
                      ],
                    }),
                  }),
                  Button.render({
                    variant: "outline",
                    isDisabled: entity.isRefreshing,
                    children: "Refresh",
                    onClick: onRefresh,
                  }),
                ])
              },
            },
          },
          {
            id: "pullToRefresh",
            type: "InboxDemo",
            isRefreshing: false,
            refreshCount: 0,
          },
        ),
    },
  },
  "/feedback/toast": {
    summary: "Stack of self-dismissing notifications in a screen corner.",
    description:
      "Toast is an entity holding a stack: show adds one on top and drops the oldest beyond max. Each toast closes itself after its duration, and hovering or focusing it pauses the countdown.",
    useCases: ["Background events", "Save confirmations", "Incoming updates"],
    example: {
      code: `import { Toast } from "@inglorious/ui/toast"

// entity: { type: "Toast", position: "top-right" }
api.notify("#toasts:show", {
  title: "Saved",
  message: "Your profile is up to date",
  color: "success",
  icon: checkCircleOutline
})`,
      preview: () =>
        livePreview(
          {
            Toast: {
              ...Toast,
              render(entity, api) {
                return html`${Button.render({
                  children: "Show toast",
                  onClick: () =>
                    api.notify(`#${entity.id}:show`, {
                      title: "Saved",
                      message: "Your profile is up to date",
                      color: "success",
                      icon: checkCircleOutline,
                    }),
                })}${Toast.render.call(this, entity, api)}`
              },
            },
          },
          { id: "toast", type: "Toast" },
        ),
    },
  },
  "/navigation/bottom-navigation": {
    summary: "Compact mobile navigation with icon labels.",
    description:
      "Bottom Navigation keeps primary destinations reachable on small screens.",
    useCases: ["Mobile apps", "Primary sections", "Quick switching"],
    example: {
      code: `import { BottomNavigation } from "@inglorious/ui/bottom-navigation"

BottomNavigation.render({
  value: 1,
  actions: [
    { label: "Home", icon: "home" },
    { label: "Search", icon: "search" },
    { label: "Profile", icon: "person" }
  ]
})`,
      preview: () =>
        BottomNavigation.render({
          value: 1,
          actions: [
            { label: "Home", icon: Icon.render({ icon: homeOutline }) },
            { label: "Search", icon: Icon.render({ icon: searchOutline }) },
            { label: "Profile", icon: Icon.render({ icon: personOutline }) },
          ],
        }),
    },
  },
  "/navigation/breadcrumbs": {
    summary: "Hierarchy trail for deep navigation.",
    description:
      "Breadcrumbs communicate location and allow quick jumps to parent levels.",
    useCases: ["Nested pages", "Content hierarchies", "Admin paths"],
    example: {
      code: `import { Breadcrumbs } from "@inglorious/ui/breadcrumbs"

Breadcrumbs.render({
  items: [
    { label: "Projects", href: "/projects" },
    { label: "Atlas" },
    { label: "Settings" }
  ]
})`,
      preview: () =>
        Breadcrumbs.render({
          items: [
            { label: "Projects", href: "/projects" },
            { label: "Atlas" },
            { label: "Settings" },
          ],
        }),
    },
  },
  "/navigation/drawer": {
    summary: "Sidebar navigation with collapsible sections.",
    description:
      "Drawer anchors large navigation trees and can collapse for density.",
    useCases: ["Admin navigation", "Settings menus", "Content trees"],
    example: {
      code: `import { Drawer } from "@inglorious/ui/drawer"
import { List } from "@inglorious/ui/list"

Drawer.render({
  isOpen: true,
  title: "Navigation",
  children: List.render({ items: [
    { id: "home", primary: "Dashboard" },
    { id: "reports", primary: "Reports" }
  ] })
})`,
      preview: () =>
        Drawer.render({
          variant: "permanent",
          title: "Navigation",
          children: List.render({
            items: [
              {
                id: "home",
                primary: "Dashboard",
                icon: Icon.render({ icon: speedOutline }),
              },
              {
                id: "reports",
                primary: "Reports",
                icon: Icon.render({ icon: barChartOutline }),
              },
            ],
          }),
        }),
    },
  },
  "/navigation/link": {
    summary: "Inline navigation with consistent theme styling.",
    description:
      "Link standardizes color and underline behavior across surfaces.",
    useCases: ["Inline navigation", "Help links", "Secondary actions"],
    example: {
      code: `import { Link } from "@inglorious/ui/link"

Link.render({
  href: "/docs",
  children: "Read documentation"
})`,
      preview: () =>
        previewRow([
          Link.render({ href: "#", children: "Read documentation" }),
          Link.render({
            href: "#",
            children: "Release notes",
            underline: "always",
          }),
        ]),
    },
  },
  "/navigation/menu": {
    summary: "Context menu for grouped actions.",
    description:
      "Menu surfaces grouped actions without cluttering the main UI.",
    useCases: ["Overflow menus", "Context actions", "Quick picks"],
    example: {
      code: `import { Menu } from "@inglorious/ui/menu"

Menu.render({
  id: "record-actions",
  trigger: "Actions",
  items: [
    { label: "Edit" },
    { label: "Duplicate" },
    { hasDivider: true },
    { label: "Archive" }
  ]
})`,
      preview: () =>
        Menu.render({
          id: "record-actions",
          trigger: "Actions",
          items: [
            { label: "Edit" },
            { label: "Duplicate" },
            { hasDivider: true },
            { label: "Archive" },
          ],
        }),
    },
  },
  "/navigation/pagination": {
    summary: "Page controls for long lists or tables.",
    description: "Pagination keeps dataset navigation fast and accessible.",
    useCases: ["Search results", "Data tables", "Archives"],
    example: {
      code: `import { Pagination } from "@inglorious/ui/pagination"

Pagination.render({
  page: 2,
  count: 6
})`,
      preview: () => Pagination.render({ page: 2, count: 6 }),
    },
  },
  "/navigation/speed-dial": {
    summary: "Expandable action cluster for quick commands.",
    description:
      "Speed Dial groups floating actions and reveals them on interaction.",
    useCases: ["Mobile shortcuts", "Create actions", "Context tools"],
    example: {
      code: `import { SpeedDial } from "@inglorious/ui/speed-dial"

SpeedDial.render({
  actions: [
    { label: "Add", icon: "+" },
    { label: "Share", icon: "↗" }
  ]
})`,
      preview: () =>
        SpeedDial.render({
          actions: [
            { label: "Add", icon: "+" },
            { label: "Share", icon: "↗" },
          ],
        }),
    },
  },
  "/navigation/stepper": {
    summary: "Step-based navigation for multi-stage flows.",
    description:
      "Stepper communicates progress and ordering in multi-step tasks.",
    useCases: ["Checkout", "Onboarding", "Wizard flows"],
    example: {
      code: `import { Stepper } from "@inglorious/ui/stepper"

Stepper.render({
  activeStep: 1,
  steps: [
    { label: "Details" },
    { label: "Billing" },
    { label: "Confirm" }
  ]
})`,
      preview: () =>
        Stepper.render({
          activeStep: 1,
          steps: [
            { label: "Details" },
            { label: "Billing" },
            { label: "Confirm" },
          ],
        }),
    },
  },
  "/navigation/tabs": {
    summary: "Horizontal content switching with panels.",
    description:
      "Tabs keep related content in one location with explicit selection state.",
    useCases: ["Detail views", "Settings", "Section switches"],
    example: {
      code: `import { Tabs } from "@inglorious/ui/tabs"

Tabs.render({
  value: 0,
  items: [
    { label: "Overview", panel: "Overview content" },
    { label: "Details", panel: "Details content" }
  ]
})`,
      preview: () =>
        Tabs.render({
          value: 0,
          items: [
            {
              label: "Overview",
              panel: Typography.render({
                variant: "body2",
                children: "Overview content",
              }),
            },
            {
              label: "Details",
              panel: Typography.render({
                variant: "body2",
                children: "Details content",
              }),
            },
          ],
        }),
    },
  },
  "/surfaces/accordion": {
    summary: "Collapsible sections for dense content.",
    description:
      "Accordion reveals details on demand while keeping layouts compact.",
    useCases: ["FAQs", "Settings groups", "Detail panels"],
    example: {
      code: `import { Accordion } from "@inglorious/ui/accordion"

Accordion.render({
  items: [
    { title: "Usage", content: "How to use it", isExpanded: true },
    { title: "API", content: "Props and handlers" }
  ]
})`,
      preview: () =>
        Accordion.render({
          items: [
            {
              title: "Usage",
              content: "How to use it",
              isExpanded: true,
            },
            { title: "API", content: "Props and handlers" },
          ],
        }),
    },
  },
  "/surfaces/app-bar": {
    summary: "Top app bar with title, actions, and optional metadata.",
    description:
      "App Bar anchors navigation and global actions in a consistent header.",
    useCases: ["App headers", "Section titles", "Global actions"],
    example: {
      code: `import { AppBar } from "@inglorious/ui/app-bar"
import { Button } from "@inglorious/ui/button"

AppBar.render({
  title: "Project Ops",
  subtitle: "SLA dashboard",
  trailing: Button.render({ children: "Share" })
})`,
      preview: () =>
        AppBar.render({
          title: "Project Ops",
          subtitle: "SLA dashboard",
          leading: Icon.render({ icon: menuOutline }),
          trailing: Button.render({
            variant: "ghost",
            color: "secondary",
            children: "Share",
          }),
        }),
    },
  },
  "/surfaces/card": {
    summary: "Elevated container for grouped content and actions.",
    description:
      "Card provides a flexible surface with optional header and footer sections.",
    useCases: ["Dashboard panels", "Content previews", "Summary blocks"],
    example: {
      code: `import { Card } from "@inglorious/ui/card"

Card.render({
  title: "Weekly report",
  subtitle: "Updated 2h ago",
  children: "View metrics and KPIs"
})`,
      preview: () =>
        Card.render({
          title: "Weekly report",
          subtitle: "Updated 2h ago",
          children: Typography.render({
            variant: "body2",
            children: "View metrics and KPIs",
          }),
        }),
    },
  },
  "/patterns/connected-accounts": {
    summary: "Outside accounts to sign in with, each a switch.",
    description:
      "Connected Accounts lists the accounts a person signs in with, such as Google or GitHub, each on while connected. The app decides what connecting means, so it fits any sign-in backend.",
    useCases: ["Account settings", "Ways to sign in", "Linked services"],
    example: {
      code: `import { ConnectedAccounts } from "@inglorious/ui/connected-accounts"

ConnectedAccounts.render({
  title: "Connected accounts",
  accounts: [
    { id: "google", label: "Google", detail: "giada@example.com", isConnected: true },
    { id: "github", label: "GitHub", isConnected: false }
  ],
  onConnect: (id) => api.notify("#auth:identityLink", id),
  onDisconnect: (id) => api.notify("#auth:identityUnlink", id)
})`,
      preview: () =>
        ConnectedAccounts.render({
          title: "Connected accounts",
          accounts: [
            {
              id: "google",
              label: "Google",
              detail: "giada@example.com",
              isConnected: true,
            },
            { id: "github", label: "GitHub", isConnected: false },
          ],
        }),
    },
  },
  "/patterns/notification-list": {
    summary: "An inbox of notifications, unread ones marked.",
    description:
      "Notification List shows each notification's icon, text and time with a dot while unread, opens one with onOpen and marks all read with onMarkAllRead.",
    useCases: ["Inboxes", "Activity feeds", "Notification panels"],
    example: {
      code: `import { NotificationList } from "@inglorious/ui/notification-list"

NotificationList.render({
  items: entity.items,
  onOpen: (id) => api.notify("#inbox:open", id),
  onMarkAllRead: () => api.notify("#inbox:readAll")
})`,
      preview: () =>
        NotificationList.render({
          items: [
            {
              id: "n1",
              title: "Ada replied to you",
              time: "2026-12-22T10:00:00Z",
              isRead: false,
            },
            {
              id: "n2",
              title: "Your order shipped",
              time: "2026-12-21T16:30:00Z",
              isRead: true,
            },
          ],
          onOpen: () => {},
          onMarkAllRead: () => {},
        }),
    },
  },
  "/patterns/notification-preferences": {
    summary: "Which notifications arrive on which channel.",
    description:
      "Notification Preferences is a table of kinds by channels with a row that mutes a whole channel; the app keeps the muted kinds and changes them in onChange.",
    useCases: ["Email and push settings", "Per-topic opt-outs"],
    example: {
      code: `import { NotificationPreferences } from "@inglorious/ui/notification-preferences"

NotificationPreferences.render({
  channels: [{ id: "email", label: "Email" }, { id: "push", label: "Push" }],
  groups: [{ id: "messages", label: "Messages", kinds: [{ id: "message", label: "New message" }] }],
  muted: entity.muted,
  onChange: (change) => api.notify("#preferences:notificationToggle", change)
})`,
      preview: () =>
        NotificationPreferences.render({
          channels: [
            { id: "email", label: "Email" },
            { id: "push", label: "Push" },
          ],
          groups: [
            {
              id: "messages",
              label: "Messages",
              kinds: [{ id: "message", label: "New message" }],
            },
          ],
          muted: { email: [], push: ["message"] },
          onChange: () => {},
        }),
    },
  },
  "/patterns/passkey-list": {
    summary: "An account's passkeys, removable, and a button to add one.",
    description:
      "Passkey List shows when each passkey was added, removes one with onRemove and adds one from this device with onAdd, with whatever backend keeps them.",
    useCases: ["Account security", "Passwordless sign-in", "Device keys"],
    example: {
      code: `import { PasskeyList } from "@inglorious/ui/passkey-list"

PasskeyList.render({
  title: "Passkeys",
  passkeys: auth.passkeys,
  isAdded: auth.isPasskeyAdded,
  onAdd: () => api.notify("#auth:passkeyAdd"),
  onRemove: (id) => api.notify("#auth:passkeyRemove", id)
})`,
      preview: () =>
        PasskeyList.render({
          title: "Passkeys",
          passkeys: [
            { id: "a1", name: "Laptop", createdAt: "2026-11-03T10:00:00Z" },
          ],
          onAdd: () => {},
          onRemove: () => {},
        }),
    },
  },
  "/patterns/prompt-bar": {
    summary: "A question in a Snackbar, answered yes or not now.",
    description:
      "Prompt Bar asks without blocking the page, such as whether to turn on push notifications, and leaves each answer to onAsk and onDecline.",
    useCases: ["Push notifications", "Location access", "Feature opt-ins"],
    example: {
      code: `import { PromptBar } from "@inglorious/ui/prompt-bar"

PromptBar.render({
  isOpen: entity.isOpen,
  message: "Turn on notifications?",
  askLabel: "Notify me",
  onAsk: () => api.notify("#pushPrompt:pushAsk"),
  onDecline: () => api.notify("#pushPrompt:pushDecline")
})`,
      preview: () =>
        PromptBar.render({
          message: "Turn on notifications?",
          askLabel: "Notify me",
          position: "top-center",
          onAsk: () => {},
          onDecline: () => {},
        }),
    },
  },
  "/patterns/sign-in-form": {
    summary: "One step of signing in, signing up or resetting a password.",
    description:
      "Sign-in Form lays out a step's title, message, fields, error, submit button and other actions, and hands the form's data to onSubmit.",
    useCases: ["Email step", "Password or code step", "Password reset"],
    example: {
      code: `import { SignInForm } from "@inglorious/ui/sign-in-form"

SignInForm.render({
  title: "Welcome back",
  message: auth.email,
  onBack: () => api.notify("#auth:back"),
  children: PasswordInput.render({ name: "password", label: "Password" }),
  submitLabel: "Sign in",
  isBusy: auth.status === "loading",
  actions: [{ label: "Forgot password?", onClick: () => api.notify("#auth:resetRequest") }],
  onSubmit: (data) => api.notify("#auth:signInSubmit", data.get("password"))
})`,
      preview: () =>
        SignInForm.render({
          title: "Welcome back",
          message: "giada@example.com",
          onBack: () => {},
          children: PasswordInput.render({
            name: "password",
            label: "Password",
            onVisibilityToggle: () => {},
          }),
          submitLabel: "Sign in",
          actions: [{ label: "Forgot password?", onClick: () => {} }],
        }),
    },
  },
  "/patterns/sign-in-options": {
    summary: "Provider and passkey buttons beside a sign-in form.",
    description:
      "Sign-in Options shows a button for each provider and one for a passkey under an or divider, and leaves signing in to onProvider and onPasskey.",
    useCases: ["Social sign-in", "Passkey sign-in", "Sign-up terms"],
    example: {
      code: `import { SignInOptions } from "@inglorious/ui/sign-in-options"

SignInOptions.render({
  providers: [{ id: "google", label: "Continue with Google", icon: googleLogo }],
  onProvider: (id) => api.notify("#auth:providerSignIn", id),
  onPasskey: () => api.notify("#auth:passkeySignIn")
})`,
      preview: () =>
        SignInOptions.render({
          providers: [
            { id: "google", label: "Continue with Google" },
            { id: "github", label: "Continue with GitHub" },
          ],
          onProvider: () => {},
          onPasskey: () => {},
        }),
    },
  },
  "/patterns/update-required": {
    summary: "The page that stands in for an app too old to run.",
    description:
      "Update Required says the version is no longer supported and updates it with onUpdate, such as by opening the store page.",
    useCases: ["Mandatory native updates", "Retired API versions"],
    example: {
      code: `import { UpdateRequired } from "@inglorious/ui/update-required"

UpdateRequired.render({
  logo: Logo.render(),
  onUpdate: entity.storeUrl
    ? () => api.notify("#nativeUpdate:nativeUpdateApply")
    : undefined
})`,
      preview: () => UpdateRequired.render({ onUpdate: () => {} }),
    },
  },
  "/surfaces/paper": {
    summary: "Low-elevation surface with configurable padding.",
    description:
      "Paper is the base surface component for sections and layout regions.",
    useCases: ["Section backgrounds", "Inset panels", "Content blocks"],
    example: {
      code: `import { Paper } from "@inglorious/ui/paper"

Paper.render({
  padding: "md",
  children: "Surface content"
})`,
      preview: () =>
        Paper.render({
          padding: "md",
          children: Typography.render({
            variant: "body2",
            children: "Surface content",
          }),
        }),
    },
  },
}

const componentPaths = Object.keys(componentDetailsByPath)

export const componentContentByPath = componentPaths.reduce((acc, path) => {
  acc[path] = buildContentForPath(path)
  return acc
}, {})

export function getComponentContent(path, entity) {
  if (path && componentContentByPath[path]) {
    return componentContentByPath[path]
  }

  if (path) {
    const inferred = buildContentForPath(path)
    if (inferred) return inferred
  }

  if (entity?.name || entity?.category) {
    return {
      name: entity?.name ?? "Component",
      category: entity?.category ?? "",
      summary: entity?.summary ?? "",
      description: entity?.description ?? "",
      useCases: entity?.useCases ?? [],
      example: entity?.example ?? null,
    }
  }

  return null
}

function buildContentForPath(path) {
  const parts = path?.split("/").filter(Boolean)
  if (!parts || parts.length < 2) return null

  const [categoryKey, nameKey] = parts
  const meta = categoryMeta[categoryKey]
  if (!meta) return null

  const details = componentDetailsByPath[path] ?? {}
  const name = details.name ?? toTitleCase(nameKey)
  const category = meta.label

  return {
    name,
    category,
    summary: details.summary ?? meta.summary,
    description:
      details.description ??
      `${name} is a ${category} component for ${meta.verb}.`,
    useCases: details.useCases ?? meta.useCases,
    example: details.example ?? null,
  }
}

function toTitleCase(slug) {
  if (!slug) return ""
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

/**
 * Entity-driven components render their controls from state, so a preview
 * without a store freezes: a carousel arrow would recompute from the same page
 * forever, and a dragged divider would never move. Give each one its own store,
 * created once and reused on every re-render so the preview keeps its state.
 * @param {Object.<string, any>} types
 * @param {Object.<string, any>} entity
 * @param {Object.<string, any>} [entities] other entities the preview reads
 * @returns {HTMLElement}
 */
function livePreview(types, entity, entities = {}) {
  if (!livePreviews.has(entity.id)) {
    const container = document.createElement("div")
    container.style.display = "contents"

    const store = createStore({
      types,
      entities: { ...entities, [entity.id]: entity },
    })
    mount(store, (api) => api.render(entity.id), container)
    livePreviews.set(entity.id, container)
  }

  return livePreviews.get(entity.id)
}

/**
 * Overlays cover the whole page, so their preview is a button that opens them.
 * @param {string} id
 * @param {string} label
 * @param {(entity: Object.<string, any>, handlers: { onClose: () => void, onStep: (step: number) => void }, api: import('@inglorious/web').Api) => any} renderOverlay
 * @param {{ types?: Object.<string, any>, entities?: Object.<string, any> }} [extra]
 * @returns {HTMLElement}
 */
function overlayPreview(id, label, renderOverlay, extra = {}) {
  return livePreview(
    {
      ...extra.types,
      OverlayDemo: {
        open(entity) {
          entity.isOpen = true
        },
        close(entity) {
          entity.isOpen = false
        },
        step(entity, step) {
          entity.step += step
        },
        render(entity, api) {
          return html`${Button.render({
            children: label,
            onClick: () => api.notify(`#${entity.id}:open`),
          })}${renderOverlay(
            entity,
            {
              onClose: () => api.notify(`#${entity.id}:close`),
              onStep: (step) => api.notify(`#${entity.id}:step`, step),
            },
            api,
          )}`
        },
      },
    },
    { id, type: "OverlayDemo", isOpen: false, step: 0 },
    extra.entities,
  )
}

function previewRow(children) {
  return html`<div class="iw-component-preview-row">${children}</div>`
}

function previewColumn(children) {
  return html`<div class="iw-component-preview-column">${children}</div>`
}
