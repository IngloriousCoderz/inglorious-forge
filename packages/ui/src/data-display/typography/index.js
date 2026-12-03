/**
 * @typedef {import('../../../types/data-display/typography').TypographyProps} TypographyProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { spread } from "@inglorious/web/directives/spread"

export const Typography = {
  /**
   * Renders styled text with semantic variants such as headings, body, and caption.
   * Supports alignment, weight, color, and gutter spacing.
   * @param {TypographyProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const {
      children,
      variant = "body",
      align = "left",
      weight,
      color,
      isNoWrap = false,
      hasGutterBottom = false,
      className = "",
      ...rest
    } = props

    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    const classes = {
      "iw-typography": true,
      [`iw-typography-${variant}`]: variant !== "body",
      [`iw-typography-align-${align}`]: align !== "left",
      "iw-typography-nowrap": isNoWrap,
      "iw-typography-gutter-bottom": hasGutterBottom,
      ...extraClasses,
    }

    return renderTag(variant, classes, children, { weight, color, rest })
  },
}

function renderTag(variant, classes, children, options) {
  const { weight, color, rest } = options

  if (variant === "h1") {
    return html`<h1
      class=${classMap(classes)}
      style=${buildStyle(weight, color)}
      ${spread(rest)}
    >
      ${children}
    </h1>`
  }

  if (variant === "h2") {
    return html`<h2
      class=${classMap(classes)}
      style=${buildStyle(weight, color)}
      ${spread(rest)}
    >
      ${children}
    </h2>`
  }

  if (variant === "h3") {
    return html`<h3
      class=${classMap(classes)}
      style=${buildStyle(weight, color)}
      ${spread(rest)}
    >
      ${children}
    </h3>`
  }

  if (variant === "caption" || variant === "overline") {
    return html`<span
      class=${classMap(classes)}
      style=${buildStyle(weight, color)}
      ${spread(rest)}
    >
      ${children}
    </span>`
  }

  return html`<p
    class=${classMap(classes)}
    style=${buildStyle(weight, color)}
    ${spread(rest)}
  >
    ${children}
  </p>`
}

function buildStyle(weight, color) {
  const parts = []

  if (weight) {
    parts.push(`font-weight: ${weight};`)
  }

  if (color) {
    parts.push(`color: ${color};`)
  }

  return parts.join(" ")
}
