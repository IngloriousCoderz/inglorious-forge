import { createAnalytics } from "@inglorious/web/analytics"

import { createEntityRender, createRender } from "../../stories/notify-story.js"
import { ConsentBanner } from "."

const MESSAGE =
  "This site works without tracking. With your permission, we'd like to count visits to see which pages are useful. Nothing is loaded until you say yes, and you can change your mind at any time."

export default {
  title: "Feedback/ConsentBanner",
  tags: ["autodocs"],
  render: createRender(ConsentBanner),
  argTypes: {
    isOpen: { control: "boolean" },
    title: { control: "text" },
    message: { control: "text" },
    position: {
      control: "select",
      options: ["bottom-left", "bottom-center", "bottom-right"],
    },
    onAccept: { action: "onAccept" },
    onReject: { action: "onReject" },
  },
}

export const Default = {
  args: {
    isOpen: true,
    title: "Your privacy, your choice",
    message: MESSAGE,
    position: "bottom-right",
  },
}

export const Localized = {
  args: {
    isOpen: true,
    title: "La tua privacy, la tua scelta",
    message:
      "Questo sito funziona senza tracciamento. Con il tuo permesso, vorremmo contare le visite per capire quali pagine sono utili.",
    acceptLabel: "Accetta",
    rejectLabel: "Rifiuta",
    closeLabel: "Chiudi e rifiuta",
    position: "bottom-center",
  },
}

/**
 * Driven by `createAnalytics`: the banner shows while the entity `isAsking`,
 * and its answer is `analyticsConsent`. A settings page brings it back with
 * `analyticsAsk`.
 */
export const WithAnalytics = {
  render: createEntityRender({
    Analytics: [
      createAnalytics({
        adapter: { setConsent() {}, pageView() {}, event() {} },
      }),
      {
        render(entity, api) {
          return ConsentBanner.render({
            isOpen: entity.isAsking,
            title: "Your privacy, your choice",
            message: MESSAGE,
            onAccept: () => api.notify(`#${entity.id}:analyticsConsent`, true),
            onReject: () => api.notify(`#${entity.id}:analyticsConsent`, false),
          })
        },
      },
    ],
  }),
  args: { id: "analytics", type: "Analytics" },
}
