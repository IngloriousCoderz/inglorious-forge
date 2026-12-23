import buttonsAltOutline from "@iconify-icons/material-symbols/buttons-alt-outline"
import databaseOutline from "@iconify-icons/material-symbols/database-outline"
import exploreOutline from "@iconify-icons/material-symbols/explore-outline"
import gridViewOutline from "@iconify-icons/material-symbols/grid-view-outline"
import layersOutline from "@iconify-icons/material-symbols/layers-outline"
import notificationsOutline from "@iconify-icons/material-symbols/notifications-outline"
import speedOutline from "@iconify-icons/material-symbols/speed-outline"
import widgetsOutline from "@iconify-icons/material-symbols/widgets-outline"
import { html } from "@inglorious/web"

import { Avatar } from "../../data-display/avatar/index.js"
import { Badge } from "../../data-display/badge/index.js"
import { Icon } from "../../data-display/icon/index.js"
import { List } from "../../data-display/list/index.js"
import { Flex } from "../../layout/flex/index.js"
import { Drawer } from "../../navigation/drawer/index.js"

export const AppDrawer = {
  create(entity) {
    entity.items ??= getDefaultItems()
  },

  toggle(entity) {
    entity.isOpen = !entity.isOpen
    entity.isHidden = !entity.isHidden
  },

  collapseToggle(entity) {
    entity.isCollapsed = !entity.isCollapsed
  },

  itemToggle(entity, payload) {
    if (!payload?.path?.length) return
    entity.items = toggleItemByPath(
      entity.items ?? getDefaultItems(),
      payload.path,
    )
  },

  render(entity, api) {
    const items = mapItemsForRender(entity, entity.items ?? [], api)

    return Drawer.render({
      ...entity,
      anchor: "left",
      onClose: () => api.notify(`#${entity.id}:toggle`),
      onCollapseToggle: () => api.notify(`#${entity.id}:collapseToggle`),
      title: Flex.render({
        align: "center",
        gap: "sm",
        className: "iw-dashboard-brand",
        children: [
          Avatar.render({ src: "/transparent.png", shape: "square" }),
          html`<span class="iw-dashboard-brand-title iw-typography"
            >Inglorious UI</span
          >`,
        ],
      }),
      children: html`
        ${List.render({
          isInset: true,
          padding: "sm",
          items,
          onItemToggle: (_, path) => {
            api.notify(`#${entity.id}:itemToggle`, { path })
            if (entity.isCollapsed) {
              api.notify(`#${entity.id}:collapseToggle`)
            }
          },
        })}
      `,
    })
  },
}

function mapItemsForRender(entity, items, api) {
  const router = api.getEntity("router")

  return items.map((item) => {
    const mappedItem = { ...item }

    if (item.icon) {
      mappedItem.icon = Icon.render({ icon: item.icon, size: "lg" })
    }

    if (item.badge) {
      mappedItem.action = Badge.render(item.badge)
    }

    if (item.href) {
      mappedItem.onClick = () => {
        api.notify("#router:navigate", item.href)

        const isMobile = document.body.clientWidth < 64 * 16
        if (isMobile) {
          api.notify(`#${entity.id}:toggle`)
        }
      }
    }

    if (router?.path === item.href) {
      mappedItem.isSelected = true
    }

    if (Array.isArray(item.children)) {
      mappedItem.children = mapItemsForRender(entity, item.children, api)
    }

    return mappedItem
  })
}

function getDefaultItems() {
  return [
    {
      id: "dashboard",
      primary: "Dashboard",
      icon: speedOutline,
      href: "/",
      badge: {
        color: "info",
        children: "NEW",
        size: "sm",
      },
    },
    { id: "components-title", title: "Components" },
    {
      id: "layout",
      primary: "Layout",
      icon: gridViewOutline,
      children: [
        { id: "container", primary: "Container", href: "/layout/container" },
        { id: "flex", primary: "Flex", href: "/layout/flex" },
        { id: "grid", primary: "Grid", href: "/layout/grid" },
      ],
    },
    {
      id: "controls",
      primary: "Controls",
      icon: buttonsAltOutline,
      children: [
        { id: "button", primary: "Button", href: "/controls/button" },
        {
          id: "button-group",
          primary: "Button Group",
          href: "/controls/button-group",
        },
        { id: "checkbox", primary: "Checkbox", href: "/controls/checkbox" },
        {
          id: "chip-picker",
          primary: "Chip Picker",
          href: "/controls/chip-picker",
        },
        { id: "combobox", primary: "Combobox", href: "/controls/combobox" },
        { id: "fab", primary: "Fab", href: "/controls/fab" },
        {
          id: "icon-button",
          primary: "Icon Button",
          href: "/controls/icon-button",
        },
        {
          id: "image-cropper",
          primary: "Image Cropper",
          href: "/controls/image-cropper",
        },
        { id: "input", primary: "Input", href: "/controls/input" },
        {
          id: "password-input",
          primary: "Password Input",
          href: "/controls/password-input",
        },
        {
          id: "file-upload",
          primary: "File Upload",
          href: "/controls/file-upload",
        },
        { id: "textarea", primary: "Textarea", href: "/controls/textarea" },
        {
          id: "radio-group",
          primary: "Radio Group",
          href: "/controls/radio-group",
        },
        { id: "rating", primary: "Rating", href: "/controls/rating" },
        { id: "select", primary: "Select", href: "/controls/select" },
        { id: "slider", primary: "Slider", href: "/controls/slider" },
        { id: "switch", primary: "Switch", href: "/controls/switch" },
      ],
    },
    {
      id: "data-display",
      primary: "Data Display",
      icon: databaseOutline,
      children: [
        { id: "avatar", primary: "Avatar", href: "/data-display/avatar" },
        { id: "badge", primary: "Badge", href: "/data-display/badge" },
        {
          id: "before-after",
          primary: "Before / After",
          href: "/data-display/before-after",
        },
        { id: "carousel", primary: "Carousel", href: "/data-display/carousel" },
        { id: "chip", primary: "Chip", href: "/data-display/chip" },
        {
          id: "data-grid",
          primary: "Data Grid",
          href: "/data-display/data-grid",
        },
        {
          id: "description-list",
          primary: "Description List",
          href: "/data-display/description-list",
        },
        { id: "divider", primary: "Divider", href: "/data-display/divider" },
        { id: "icon", primary: "Icon", href: "/data-display/icon" },
        { id: "lightbox", primary: "Lightbox", href: "/data-display/lightbox" },
        { id: "list", primary: "List", href: "/data-display/list" },
        { id: "stat", primary: "Stat", href: "/data-display/stat" },
        { id: "table", primary: "Table", href: "/data-display/table" },
        { id: "tooltip", primary: "Tooltip", href: "/data-display/tooltip" },
        {
          id: "typography",
          primary: "Typography",
          href: "/data-display/typography",
        },
        {
          id: "virtual-list",
          primary: "Virtual List",
          href: "/data-display/virtual-list",
        },
      ],
    },
    {
      id: "feedback",
      primary: "Feedback",
      icon: notificationsOutline,
      children: [
        {
          id: "action-sheet",
          primary: "Action Sheet",
          href: "/feedback/action-sheet",
        },
        { id: "alert", primary: "Alert", href: "/feedback/alert" },
        { id: "backdrop", primary: "Backdrop", href: "/feedback/backdrop" },
        {
          id: "confirm-dialog",
          primary: "Confirm Dialog",
          href: "/feedback/confirm-dialog",
        },
        { id: "dialog", primary: "Dialog", href: "/feedback/dialog" },
        {
          id: "load-status",
          primary: "Load Status",
          href: "/feedback/load-status",
        },
        { id: "progress", primary: "Progress", href: "/feedback/progress" },
        {
          id: "pull-to-refresh",
          primary: "Pull to Refresh",
          href: "/feedback/pull-to-refresh",
        },
        { id: "skeleton", primary: "Skeleton", href: "/feedback/skeleton" },
        { id: "snackbar", primary: "Snackbar", href: "/feedback/snackbar" },
        { id: "toast", primary: "Toast", href: "/feedback/toast" },
      ],
    },
    {
      id: "navigation",
      primary: "Navigation",
      icon: exploreOutline,
      children: [
        {
          id: "bottom-navigation",
          primary: "Bottom Navigation",
          href: "/navigation/bottom-navigation",
        },
        {
          id: "breadcrumbs",
          primary: "Breadcrumbs",
          href: "/navigation/breadcrumbs",
        },
        { id: "drawer", primary: "Drawer", href: "/navigation/drawer" },
        { id: "link", primary: "Link", href: "/navigation/link" },
        { id: "menu", primary: "Menu", href: "/navigation/menu" },
        {
          id: "pagination",
          primary: "Pagination",
          href: "/navigation/pagination",
        },
        {
          id: "speed-dial",
          primary: "Speed Dial",
          href: "/navigation/speed-dial",
        },
        { id: "stepper", primary: "Stepper", href: "/navigation/stepper" },
        { id: "tabs", primary: "Tabs", href: "/navigation/tabs" },
      ],
    },
    {
      id: "patterns",
      primary: "Patterns",
      icon: widgetsOutline,
      children: [
        { id: "chat", primary: "Chat", href: "/patterns/chat" },
        {
          id: "connected-accounts",
          primary: "Connected Accounts",
          href: "/patterns/connected-accounts",
        },
        {
          id: "consent-banner",
          primary: "Consent Banner",
          href: "/patterns/consent-banner",
        },
        {
          id: "crop-dialog",
          primary: "Crop Dialog",
          href: "/patterns/crop-dialog",
        },
        {
          id: "notification-list",
          primary: "Notification List",
          href: "/patterns/notification-list",
        },
        {
          id: "notification-preferences",
          primary: "Notification Preferences",
          href: "/patterns/notification-preferences",
        },
        {
          id: "passkey-list",
          primary: "Passkey List",
          href: "/patterns/passkey-list",
        },
        {
          id: "prompt-bar",
          primary: "Prompt Bar",
          href: "/patterns/prompt-bar",
        },
        {
          id: "sign-in-form",
          primary: "Sign-in Form",
          href: "/patterns/sign-in-form",
        },
        {
          id: "sign-in-options",
          primary: "Sign-in Options",
          href: "/patterns/sign-in-options",
        },
        {
          id: "update-required",
          primary: "Update Required",
          href: "/patterns/update-required",
        },
      ],
    },
    {
      id: "surfaces",
      primary: "Surfaces",
      icon: layersOutline,
      children: [
        { id: "accordion", primary: "Accordion", href: "/surfaces/accordion" },
        { id: "app-bar", primary: "App Bar", href: "/surfaces/app-bar" },
        { id: "card", primary: "Card", href: "/surfaces/card" },
        { id: "paper", primary: "Paper", href: "/surfaces/paper" },
      ],
    },
  ]
}

function toggleItemByPath(items, path) {
  if (!Array.isArray(items) || path.length === 0) return items

  const [index, ...rest] = path
  return items.map((item, itemIndex) => {
    if (itemIndex !== index || !item || typeof item !== "object") return item

    if (rest.length === 0) {
      const isExpanded = !!item.isExpanded
      return { ...item, isExpanded: !isExpanded }
    }

    const children = Array.isArray(item.children)
      ? toggleItemByPath(item.children, rest)
      : item.children

    return { ...item, children }
  })
}
