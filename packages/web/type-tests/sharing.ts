import { appUrl } from "../types/app"
import { createShare } from "../types/device/share"
import { isPreviewAgent, previewPage } from "../types/link-preview"

const url: string = appUrl("/jobs/1", "https://example.com")

createShare({
  onResult(result, api) {
    if (result === "copied") api.notify("#toasts:show", { message: url })
  },
  onError(error) {
    const known: "unsupported" | "failed" = error
    return known
  },
})

// @ts-expect-error: a result the share never reports
createShare({ onResult: (result: "opened") => result })

const isBot: boolean = isPreviewAgent("WhatsApp/2")
const page: string = previewPage({
  title: "Job",
  url,
  description: isBot ? "For a preview" : undefined,
})
// @ts-expect-error: a preview needs its page's address
previewPage({ title: "Job" })

export { page }
