import { render as serverRender } from "@lit-labs/ssr"
import { collectResult } from "@lit-labs/ssr/lib/render-result.js"
import { describe, expect, it } from "vitest"

import { spread } from "../../directives/spread.js"
import { html, svg } from "../../index.js"
import { staticHtml, unsafeStatic } from "../static.js"

const renderToString = (template) => collectResult(serverRender(template))

describe("spread on the server", () => {
  it("renders lowercase props as attributes", async () => {
    const markup = await renderToString(
      html`<a
        class="link"
        ${spread({ href: "/about", "aria-label": "About", "data-index": 2 })}
        >About</a
      >`,
    )

    expect(markup).toMatch(/href="\/about"/)
    expect(markup).toMatch(/aria-label="About"/)
    expect(markup).toMatch(/data-index="2"/)
  })

  it("renders a true boolean as an empty attribute and drops a false one", async () => {
    const markup = await renderToString(
      html`<div ${spread({ hidden: true, inert: false })}></div>`,
    )

    expect(markup).toMatch(/\shidden[\s>]/)
    expect(markup).not.toMatch(/inert/)
  })

  it("leaves out nullish values, functions, objects and camelCase names", async () => {
    const markup = await renderToString(
      html`<div
        ${spread({
          title: null,
          onpointer: () => {},
          dataset: { a: "b" },
          tabIndex: 0,
        })}
      ></div>`,
    )

    expect(markup).not.toMatch(/title=|onpointer|dataset|tabindex/i)
  })

  it("doesn't bind an attribute the element already binds", async () => {
    const markup = await renderToString(
      html`<div
        class="own"
        role="group"
        ${spread({ role: "list", id: "x" })}
      ></div>`,
    )

    expect(markup.match(/role=/g)).toHaveLength(1)
    expect(markup).toMatch(/role="group"/)
    expect(markup).toMatch(/id="x"/)
  })

  it("works on a tag chosen at run time", async () => {
    const tag = unsafeStatic("nav")
    const markup = await renderToString(
      staticHtml`<${tag} class="menu" ${spread({ "aria-label": "Main" })}></${tag}>`,
    )

    expect(markup).toMatch(/<nav[^>]*aria-label="Main"/)
  })

  it("works in an svg template", async () => {
    const markup = await renderToString(
      svg`<circle r="4" ${spread({ fill: "red", "aria-hidden": "true" })}></circle>`,
    )

    expect(markup).toMatch(/fill="red"/)
  })
})
