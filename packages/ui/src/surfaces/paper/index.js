/**
 * @typedef {import('../../../types/surfaces/paper').PaperProps} PaperProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { spread } from "@inglorious/web/directives/spread"

export const Paper = {
  /**
   * Renders a surface container with elevation, radius, and padding options.
   * Use it as a generic surface for grouping content.
   * @param {PaperProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const {
      type, // eslint-disable-line no-unused-vars
      element = "div",
      children,
      variant = "elevated",
      elevation = 1,
      radius = "md",
      padding = "md",
      className = "",
      ...rest
    } = props

    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return renderElement(
      element,
      {
        "iw-paper": true,
        [`iw-paper-${variant}`]: true,
        [`iw-paper-elevation-${Math.max(0, Math.min(4, elevation))}`]:
          variant === "elevated",
        [`iw-paper-padding-${padding}`]: true,
        [`iw-paper-radius-${radius}`]: radius !== "md",
        ...extraClasses,
      },
      rest,
      children,
    )
  },
}

function renderElement(element, classes, rest, children) {
  const classValue = classMap(classes)
  const spreadValue = spread(rest)

  switch (element) {
    case "section":
      return html`<section class=${classValue} ${spreadValue}>
        ${children}
      </section>`
    case "main":
      return html`<main class=${classValue} ${spreadValue}>${children}</main>`
    case "header":
      return html`<header class=${classValue} ${spreadValue}>
        ${children}
      </header>`
    case "footer":
      return html`<footer class=${classValue} ${spreadValue}>
        ${children}
      </footer>`
    case "nav":
      return html`<nav class=${classValue} ${spreadValue}>${children}</nav>`
    case "aside":
      return html`<aside class=${classValue} ${spreadValue}>${children}</aside>`
    case "article":
      return html`<article class=${classValue} ${spreadValue}>
        ${children}
      </article>`
    default:
      return html`<div class=${classValue} ${spreadValue}>${children}</div>`
  }
}
