import { render as serverRender } from "@lit-labs/ssr"
import { collectResult } from "@lit-labs/ssr/lib/render-result.js"
import { describe, expect, it } from "vitest"

import { Button } from "../controls/button/index.js"
import { Container } from "../layout/container/index.js"
import { Flex } from "../layout/flex/index.js"
import { Card } from "../surfaces/card/index.js"

const renderToString = (template) => collectResult(serverRender(template))

describe("extra props", () => {
  describe("on the server", () => {
    it("renders lowercase props as attributes", async () => {
      const markup = await renderToString(
        Flex.render({
          element: "a",
          href: "/about",
          "aria-label": "About us",
          "data-index": 2,
          children: "About",
        }),
      )

      expect(markup).toMatch(/href="\/about"/)
      expect(markup).toMatch(/aria-label="About us"/)
      expect(markup).toMatch(/data-index="2"/)
    })

    it("renders a true boolean as an empty attribute and drops a false one", async () => {
      const markup = await renderToString(
        Card.render({ hidden: true, inert: false, children: "Body" }),
      )

      expect(markup).toMatch(/\shidden[\s>]/)
      expect(markup).not.toMatch(/inert/)
    })

    it("leaves out nullish values, functions, objects and camelCase names", async () => {
      const markup = await renderToString(
        Container.render({
          title: null,
          onpointer: () => {},
          dataset: { a: "b" },
          tabIndex: 0,
          children: "Body",
        }),
      )

      expect(markup).not.toMatch(/title=|onpointer|dataset|tabindex/i)
    })

    it("renders the attributes of a button rendered as a link", async () => {
      const markup = await renderToString(
        Button.render({ href: "/x", download: "x.txt", children: "Get" }),
      )

      expect(markup).toMatch(/download="x.txt"/)
    })
  })
})
