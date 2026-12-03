import { html } from "@inglorious/web"
import { when } from "@inglorious/web/directives/when"

import { Typography } from "../../data-display/typography/index.js"
import { Container } from "../../layout/container/index.js"
import { Flex } from "../../layout/flex/index.js"
import { Grid } from "../../layout/grid/index.js"
import { Card } from "../../surfaces/card/index.js"
import { getComponentContent } from "./component-content.js"

export const ComponentSection = {
  render(entity, api) {
    const router = api?.getEntity?.("router")
    const content = getComponentContent(router?.path, entity)
    const name = content?.name ?? "Component"
    const category = content?.category ?? ""
    const summary = content?.summary
    const description = content?.description
    const useCases = content?.useCases ?? []
    const example = content?.example
    const exampleCode = example?.code
    const examplePreview =
      typeof example?.preview === "function"
        ? example.preview()
        : example?.preview
    const showEmpty = !content

    return Container.render({
      maxWidth: "xl",
      padding: "lg",
      className: "iw-dashboard-container",
      children: Flex.render({
        direction: "column",
        gap: "lg",
        children: [
          Flex.render({
            direction: "column",
            gap: "xs",
            children: [
              Typography.render({
                variant: "h4",
                children: showEmpty ? "Choose a Component" : name,
              }),
              when(category, () =>
                Typography.render({
                  variant: "body2",
                  color: "secondary",
                  children: `Category: ${category}`,
                }),
              ),
              when(summary, () =>
                Typography.render({
                  variant: "body1",
                  color: "secondary",
                  children: summary,
                }),
              ),
            ],
          }),
          Card.render({
            padding: "xl",
            children: Flex.render({
              align: "center",
              justify: "center",
              padding: "xl",
              className: "iw-component-placeholder",
              children: html`
                <div style="text-align: center;">
                  ${Typography.render({
                    variant: "h6",
                    children: showEmpty
                      ? "Pick a component from the drawer to see details."
                      : `Documentation for ${name}`,
                  })}
                  ${Typography.render({
                    variant: "body1",
                    children:
                      description ??
                      "This section is wired for per-component docs and examples.",
                  })}
                  ${when(
                    useCases.length,
                    () => html`
                      <div style="margin-top: 16px; text-align: left;">
                        ${Typography.render({
                          variant: "body2",
                          color: "secondary",
                          children: "Common use cases",
                        })}
                        <ul style="margin: 8px 0 0; padding-left: 20px;">
                          ${useCases.map(
                            (useCase) => html`<li>${useCase}</li>`,
                          )}
                        </ul>
                      </div>
                    `,
                  )}
                </div>
              `,
            }),
          }),
          when(!showEmpty, () =>
            Card.render({
              padding: "xl",
              className: "iw-component-example",
              children: Flex.render({
                direction: "column",
                gap: "md",
                children: [
                  Typography.render({
                    variant: "h6",
                    children: "Example",
                  }),
                  Grid.render({
                    minColumnWidth: "18rem",
                    gap: "lg",
                    children: [
                      Flex.render({
                        direction: "column",
                        gap: "sm",
                        children: [
                          Typography.render({
                            variant: "body2",
                            color: "secondary",
                            children: "Code",
                          }),
                          html`<pre class="iw-component-code"><code>${
                            exampleCode ?? "// Example coming soon."
                          }</code></pre>`,
                        ],
                      }),
                      Flex.render({
                        direction: "column",
                        gap: "sm",
                        children: [
                          Typography.render({
                            variant: "body2",
                            color: "secondary",
                            children: "Result",
                          }),
                          html`<div class="iw-component-preview">
                            ${
                              examplePreview ??
                              html`<div class="iw-component-preview-empty">
                                Preview coming soon.
                              </div>`
                            }
                          </div>`,
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            }),
          ),
        ],
      }),
    })
  },
}
