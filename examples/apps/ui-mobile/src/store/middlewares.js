import { createDevtools } from "@inglorious/store/client/devtools.js"
import { towardsTab, withTransitions } from "@inglorious/ui/view-transitions"

import { tabs } from "@/tabs.js"

export const middlewares = [
  withTransitions({ direction: towardsTab(tabs.map(({ routes }) => routes)) }),
]

if (import.meta.env.DEV) {
  middlewares.push(createDevtools().middleware)
}
