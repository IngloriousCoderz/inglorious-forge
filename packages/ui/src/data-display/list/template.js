/**
 * @typedef {import('../../../types/data-display/list').ListProps} ListProps
 * @typedef {import('../../../types/data-display/list').ListItem} ListItem
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 * @typedef {{
 *   id: string | number,
 *   primary: TemplateResult | string | number,
 *   secondary?: TemplateResult | string | number,
 *   icon?: TemplateResult | string | number,
 *   action?: TemplateResult | string | number,
 *   isExpanded?: boolean,
 *   onToggle?: (item: ListItem, path: number[]) => void,
 *   isDisabled?: boolean,
 *   isSelected?: boolean,
 *   hasDivider?: boolean,
 *   onClick?: (item: ListItem, path: number[]) => void,
 *   children?: ListItem[] | TemplateResult | string | number | null,
 *   raw?: ListItem,
 * }} ListItemMeta
 */

import { html } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { repeat } from "@inglorious/web/directives/repeat"
import { spread } from "@inglorious/web/directives/spread"
import { when } from "@inglorious/web/directives/when"

import { IconButton } from "../../controls/icon-button/index.js"
import { Icon } from "../../data-display/icon/index.js"
import { Flex } from "../../layout/flex/index.js"

const PRETTY_INDEX = 1

export const template = {
  /**
   * Main entrypoint for the list component. It delegates to the base list renderer so overrides can reuse it.
   * Lists support ordered/unordered modes, nested items, and optional dividers.
   * @param {ListProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    return this.renderList(props)
  },

  /**
   * Renders the list container (ordered or unordered) and iterates items.
   * Each item is delegated to `renderItem` for customization.
   * @param {ListProps} props
   * @returns {TemplateResult}
   */
  renderList(props) {
    const {
      type, // eslint-disable-line no-unused-vars
      items = [],
      children,
      isOrdered = false,
      isDense = false,
      isDivided = false,
      isInset = false,
      hasWideLinks = false,
      padding = "none",
      path = [],
      className = "",
      toggleLabel, // eslint-disable-line no-unused-vars
      onItemClick, // eslint-disable-line no-unused-vars
      onItemToggle, // eslint-disable-line no-unused-vars
      ...rest
    } = props

    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    const classes = {
      "iw-list": true,
      "iw-list-ordered": isOrdered,
      "iw-list-dense": isDense,
      "iw-list-divided": isDivided,
      "iw-list-inset": isInset,
      "iw-list-wide-links": hasWideLinks,
      [`iw-list-padding-${padding}`]: padding !== "none",
      ...extraClasses,
    }

    const content =
      children ??
      repeat(
        items,
        (item, index) => item?.id ?? `${index}`,
        (item, index) => {
          const meta = getItemMeta(item, index)
          const shouldDivide =
            (isDivided || meta.hasDivider) && index < items.length - 1

          return html`${this.renderItem(props, {
            item,
            meta,
            index,
            path: [...path, index],
          })}${when(
            shouldDivide,
            () => html`<li class="iw-list-divider" role="separator"></li>`,
          )}`
        },
      )

    if (isOrdered) {
      return html`
        <ol class=${classMap(classes)} ${spread(rest)}>
          ${content}
        </ol>
      `
    }

    return html`
      <ul class=${classMap(classes)} ${spread(rest)}>
        ${content}
      </ul>
    `
  },

  /**
   * Renders a single list item, including icon, primary/secondary text, and actions.
   * Handles item click/toggle wiring and nested children.
   * @param {ListProps} props
   * @param {{
   * @returns {TemplateResult}
   */
  renderItem(props, { item, meta, path }) {
    const {
      primary,
      secondary,
      icon,
      isDisabled,
      isSelected,
      onClick,
      raw,
      children,
      action,
      isExpanded,
      onToggle,
    } = meta

    if (meta.title) {
      return html`<li class="iw-list-title iw-typography">${meta.title}</li>`
    }

    const isClickable = !!props.onItemClick || !!onClick
    const hasChildren = Array.isArray(children) && children.length
    const isExpandable = !!hasChildren
    const hasAction = !!action

    const listItemClassName = [
      "iw-list-item",
      "iw-typography",
      isClickable && "iw-list-item-clickable",
      isExpandable && "iw-list-item-expandable",
      isDisabled && "iw-list-item-disabled",
      isSelected && "iw-list-item-selected",
      props.isInset && !icon && "iw-list-item-inset",
    ]
      .filter(Boolean)
      .join(" ")

    return Flex.render({
      element: "li",
      padding: "sm",
      direction: "column",
      className: listItemClassName,
      "aria-disabled": isDisabled ? "true" : null,
      onClick: (event) => {
        if (isDisabled || !isOwnClick(event)) return

        if (isExpandable) {
          onToggle?.(raw ?? item, path)
          props.onItemToggle?.(raw ?? item, path)
          return
        }

        onClick?.(raw ?? item, path)
        props.onItemClick?.(raw ?? item, path)
      },
      children: [
        Flex.render({
          align: "center",
          gap: "sm",
          children: [
            when(icon, () =>
              Icon.render({
                size: "lg",
                color: "var(--iw-color-text-muted)",
                className: "iw-list-item-icon",
                children: icon,
              }),
            ),
            Flex.render({
              direction: "column",
              gap: "sm",
              className: "iw-list-item-content",
              children: [
                html`<div class="iw-list-item-primary">${primary}</div>`,
                when(
                  secondary,
                  () =>
                    html`<div class="iw-list-item-secondary">
                      ${secondary}
                    </div>`,
                ),
              ],
            }),
            when(
              isExpandable || hasAction,
              () =>
                html`<span class="iw-list-item-trailing">
                  ${when(isExpandable, () =>
                    IconButton.render({
                      variant: "ghost",
                      color: "secondary",
                      size: "sm",
                      shape: "square",
                      className: "iw-list-item-toggle",
                      isDisabled,
                      ariaLabel: props.toggleLabel ?? "Toggle section",
                      "aria-expanded": isExpanded,
                      onClick: () => {
                        if (isDisabled) return
                        onToggle?.(raw ?? item, path)
                        props.onItemToggle?.(raw ?? item, path)
                      },
                      icon: html`<span
                        class="iw-list-item-caret"
                        aria-hidden="true"
                        >❯</span
                      >`,
                      label: "",
                    }),
                  )}
                  ${when(
                    action,
                    () =>
                      html`<span class="iw-list-item-action">${action}</span>`,
                  )}
                </span>`,
            ),
          ],
        }),
        when(hasChildren, () =>
          when(isExpanded, () =>
            this.render({
              ...props,
              items: children,
              className: `${props.className ?? ""} iw-list-nested`.trim(),
              path,
            }),
          ),
        ),
      ],
    })
  },
}

/**
 * Whether a click belongs to the row itself, not to a nested item, the action or
 * the toggle. The click still bubbles: a router needs it to open links.
 */
function isOwnClick({ target, currentTarget }) {
  if (target.closest(".iw-list-item") !== currentTarget) return false

  const control = target.closest(".iw-list-item-action, .iw-list-item-toggle")
  return !currentTarget.contains(control)
}

function getItemMeta(item, index) {
  if (!item || typeof item !== "object") {
    return {
      id: `${index}`,
      primary: item ?? `${index + PRETTY_INDEX}`,
    }
  }

  const {
    id,
    label,
    primary,
    secondary,
    icon,
    title,
    isDisabled = false,
    isSelected = false,
    hasDivider = false,
    onClick,
    children,
    action,
    isExpanded = false,
    onToggle,
  } = item

  const hasNestedChildren = Array.isArray(children)
  const normalizedChildren = hasNestedChildren
    ? children
    : typeof children === "string" || typeof children === "number"
      ? children
      : null

  return {
    id: id ?? `${index}`,
    primary:
      primary ??
      label ??
      (hasNestedChildren ? "" : normalizedChildren) ??
      `${index + PRETTY_INDEX}`,
    secondary,
    icon,
    title,
    isDisabled,
    isSelected,
    hasDivider,
    onClick,
    children: hasNestedChildren ? children : normalizedChildren,
    action,
    isExpanded,
    onToggle,
    raw: item,
  }
}
