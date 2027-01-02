import path from "path"

import { ICON_PACKS } from "./features.js"

export const LINE_WIDTH = 80

/**
 * The parts of the app the components draw: the pages (with sign-in, a
 * profile page too), the icons on the tabs (from the first icon pack) and one
 * icon from each pack for the home page.
 */
export function appModel(app) {
  const [navPack] = app.icons
  const hasProfile = app.auth && app.routing
  const pages = [
    { path: "/", key: "nav.home", text: "Home", id: "home" },
    { path: "/about", key: "nav.about", text: "About", id: "about" },
    ...(hasProfile
      ? [
          {
            path: "/profile",
            key: "auth.profile",
            text: "Profile",
            id: "profile",
          },
        ]
      : []),
  ]
  const packIcons = app.tabs && navPack ? ICON_PACKS[navPack].nav : null
  const navIcons = packIcons
    ? Object.fromEntries(pages.map((page) => [page.id, packIcons[page.id]]))
    : null
  return {
    navIcons,
    pages: pages.map(({ id, ...page }) => ({ ...page, icon: navIcons?.[id] })),
    showcase: app.icons.map((key) => ICON_PACKS[key].showcase),
  }
}

/**
 * Where each part of a generated app lives. The shell and its own pieces are
 * in src/app; routed screens are in src/views, and without routing the one
 * screen is a piece of the shell. A piece lives with what renders it, so the
 * messages live in the home screen's folder.
 */
export function layout(app) {
  const screens = app.routing ? "src/views" : "src/app"
  return {
    app: "src/app",
    shell: "src/app/shell",
    home: `${screens}/home`,
    about: "src/views/about",
    notFound: "src/views/not-found",
    message: `${screens}/home/message`,
    analytics: "src/app/analytics",
    pushPrompt: "src/app/push-prompt",
    nativeUpdate: "src/app/native-update",
    auth: "src/app/auth",
    profile: "src/views/profile",
    preferences: "src/views/preferences",
    waysIn: "src/views/ways-in",
  }
}

/**
 * The import specifier from a folder to a path in src, both relative to the
 * project: relative within the folder, from `@/` (src) outside it.
 */
export function importPath(fromDir, to) {
  const specifier = path.posix.relative(fromDir, to)
  if (specifier.startsWith("..")) return `@/${path.posix.relative("src", to)}`
  return `./${specifier}`
}

export function call(name, args, indent, trailing) {
  const line = `${indent}${name}(${args.join(", ")})${trailing}`
  if (line.length <= LINE_WIDTH) return line
  return `${indent}${name}(
${args.map((arg) => argument(arg, `${indent}  `)).join("\n")}
${indent})${trailing}`
}

// Prettier moves an arrow function's body to its own line when it would not fit.
function argument(arg, indent) {
  const line = `${indent}${arg},`
  const arrow = arg.match(/^(\([^)]*\) =>) (.*)$/s)
  if (line.length <= LINE_WIDTH || !arrow) return line
  const [, head, body] = arrow
  return `${indent}${head}\n${indent}  ${body},`
}

export function union(name, members) {
  const line = `export type ${name} = ${members.join(" | ")}`
  if (line.length <= LINE_WIDTH) return line
  const secondLine = `  ${members.join(" | ")}`
  if (secondLine.length <= LINE_WIDTH)
    return `export type ${name} =\n${secondLine}`
  return `export type ${name} =\n${members.map((member) => `  | ${member}`).join("\n")}`
}

export function indent(block, spaces) {
  const pad = " ".repeat(spaces)
  return block
    .split("\n")
    .map((line) => (line ? pad + line : line))
    .join("\n")
}

// `if (condition) return value`, the value on a line of its own if too long.
export function ifReturn(condition, value) {
  const oneLine = `  if (${condition}) return ${value}`
  if (oneLine.length <= LINE_WIDTH) return oneLine
  return `  if (${condition})\n    return ${value}`
}

// `import { a, b } from "x"`, one name per line when it doesn't fit.
export function namedImport(names, from) {
  const oneLine = `import { ${names.join(", ")} } from "${from}"`
  if (oneLine.length <= LINE_WIDTH) return oneLine
  return `import {
${names.map((name) => `  ${name},`).join("\n")}
} from "${from}"`
}

// An element as Prettier lays it out: on one line if it fits, then with its
// content on lines of its own, then with one attribute per line.
export function element(indent, tag, attributes, content) {
  const open = `<${[tag, ...attributes].join(" ")}>`
  const oneLine = `${indent}${open}${content}</${tag}>`
  if (oneLine.length <= LINE_WIDTH) return oneLine
  const tagLine = `${indent}${open}`
  const head =
    tagLine.length <= LINE_WIDTH
      ? tagLine
      : `${indent}<${tag}
${attributes.map((attribute) => `${indent}  ${attribute}`).join("\n")}
${indent}>`
  return `${head}
${indent}  ${content}
${indent}</${tag}>`
}

export function voidElement(indent, tag, attributes) {
  const oneLine = `${indent}<${tag} ${attributes.join(" ")} />`
  if (oneLine.length <= LINE_WIDTH) return oneLine
  return `${indent}<${tag}
${attributes.map((attribute) => `${indent}  ${attribute}`).join("\n")}
${indent}/>`
}

// `return html\`<tag>...</tag>\`` in a function body, laid out as Prettier does.
export function returnHtml(tag, attributes, content) {
  const prefix = "  return html`"
  const open = `<${tag} ${attributes.join(" ")}>`
  const oneLine = `${prefix}${open}${content}</${tag}>\``
  if (oneLine.length <= LINE_WIDTH) return oneLine
  const tagLine = `${prefix}${open}`
  const head =
    tagLine.length <= LINE_WIDTH
      ? tagLine
      : `${prefix}<${tag}
${attributes.map((attribute) => `    ${attribute}`).join("\n")}
  >`
  return `${head}
    ${content}
  </${tag}>\``
}

/**
 * A component's render call, on one line if it fits with the comma after it.
 *
 * @param {string} name
 * @param {string[]} props - Such as `variant: "h1"`.
 * @param {string} indent - Of the line it is on.
 * @param {string} [lead] - What comes before it on the line.
 */
export function renderCall(name, props, indent, lead = "") {
  const oneLine = `${name}.render({ ${props.join(", ")} })`
  if (
    !oneLine.includes("\n") &&
    `${indent}${lead}${oneLine}`.length < LINE_WIDTH
  ) {
    return oneLine
  }
  return `${name}.render({
${props.map((line) => `${indent}  ${line},`).join("\n")}
${indent}})`
}

/** A page's column, which the components with Inglorious UI make up. */
export function uiColumn(children) {
  return `Flex.render({
      direction: "column",
      align: "start",
      gap: "md",
      children: [
${children.map((child) => `        ${child},`).join("\n")}
      ],
    })`
}

// Prettier moves a value to its own line when the property would not fit.
export function prop(name, value, indent) {
  const line = `${indent}${name}: ${value},`
  if (line.length <= LINE_WIDTH) return line
  return `${indent}${name}:\n${indent}  ${value},`
}

// A property whose value depends on a condition, laid out as Prettier does.
export function choice(name, condition, yes, no, indent) {
  const line = `${indent}${name}: ${condition} ? ${yes} : ${no},`
  if (line.length <= LINE_WIDTH) return line
  return `${indent}${name}:
${indent}  ${condition}
${indent}    ? ${yes}
${indent}    : ${no},`
}

/**
 * Template expressions in a row, as Prettier fills lines with them.
 *
 * @param {string[]} expressions - Such as `errorMessage(entity)`.
 * @param {string} indent
 */
export function fill(expressions, indent) {
  const [first, ...rest] = expressions.map((name) => `\${${name}}`)
  const lines = []
  let line = `${indent}${first}`
  for (const expression of rest) {
    const longer = `${line} ${expression}`
    if (longer.length <= LINE_WIDTH) {
      line = longer
    } else {
      lines.push(line)
      line = `${indent}${expression}`
    }
  }
  return [...lines, line].join("\n")
}
