/**
 * @typedef {import('../../../types/data-display/avatar').AvatarProps} AvatarProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { styleMap } from "@inglorious/web/directives/style-map"
import { when } from "@inglorious/web/directives/when"

export const Avatar = {
  /**
   * Renders an avatar with image, initials, or fallback content.
   * Supports size, shape, and automatic background color generation.
   * Without `initials`, they come from `name`: the first letters of its
   * first and last words.
   * @param {AvatarProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const {
      src,
      name,
      alt = name ?? "avatar",
      initials = initialsOf(name),
      size = "md",
      shape = "circle",
      color = "default",
      backgroundColor,
      textColor,
      children,
      onClick,
    } = props

    const hasCustomBackground = Boolean(backgroundColor)
    const resolvedColor =
      color === "auto" && !hasCustomBackground ? "default" : color
    const classes = {
      "iw-avatar": true,
      [`iw-avatar-${size}`]: true,
      [`iw-avatar-${shape}`]: shape !== "circle",
      [`iw-avatar-color-${resolvedColor}`]:
        resolvedColor !== "default" && !hasCustomBackground,
    }

    const styles = {}
    if (backgroundColor) {
      styles.background = backgroundColor
      styles.color = textColor || "var(--iw-color-white)"
    } else if (color === "auto") {
      const seed = getAutoSeed(initials, children)
      if (seed) {
        styles.background = hashToHsl(seed)
        styles.color = textColor || "var(--iw-color-white)"
      }
    } else if (textColor) {
      styles.color = textColor
    }

    const isImage = Boolean(src)
    const isHidden = !isImage && props.alt === ""
    const label = !isImage && (props.alt ?? name) ? (props.alt ?? name) : null

    return html`<span
      class=${classMap(classes)}
      style=${styleMap(styles)}
      role=${label ? "img" : nothing}
      aria-label=${label ?? nothing}
      aria-hidden=${isHidden ? "true" : nothing}
      @click=${onClick}
    >
      ${when(
        isImage,
        () => html`<img class="iw-avatar-img" src=${src} alt=${alt} />`,
        () => children ?? initials ?? "?",
      )}
    </span>`
  },
}

function initialsOf(name) {
  const words = String(name ?? "")
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return undefined
  const [first, ...rest] = words
  const last = rest.pop()
  return [first, last]
    .filter(Boolean)
    .map((word) => firstLetter(word))
    .join("")
    .toUpperCase()
}

function firstLetter(word) {
  const [letter] = Array.from(word)
  return letter
}

function getAutoSeed(initials, children) {
  return String(
    initials ??
      (typeof children === "string" || typeof children === "number"
        ? children
        : ""),
  ).trim()
}

function hashToHsl(seed) {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i)
    hash |= 0
  }

  const hue = Math.abs(hash) % 360
  return `oklch(50% 0.12 ${hue})`
}
