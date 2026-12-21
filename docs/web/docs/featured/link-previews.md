---
title: Link Previews
description: Titles, descriptions and pictures for links to an app rendered in the browser, shared in chats and social networks
---

# Link Previews

WhatsApp, Telegram, Slack and the social networks preview a link by reading its page's meta tags, without running its scripts. An app rendered in the browser gives them the same empty page for every path, so every link previews alike. [SSX](https://inglorious.dev/ssx/) renders each page on the server, meta tags included; for an app that stays in the browser, answer the preview fetchers alone with a page of meta tags, and let everyone else through to the app.

`@inglorious/web/link-preview` has the two pieces that don't depend on your data: `isPreviewAgent(userAgent)` tells a preview fetcher from a browser, and `previewPage(preview)` writes the page, escaped, with `noindex` so search engines that fetch it leave it out.

```javascript
// middleware.js, at the root of a project on Vercel
import { isPreviewAgent, previewPage } from "@inglorious/web/link-preview"

export const config = { matcher: "/jobs/:id" }

export default async function middleware(request) {
  if (!isPreviewAgent(request.headers.get("user-agent"))) return // on to the app

  const url = new URL(request.url)
  const job = await fetchJob(url.pathname.split("/").pop())
  if (!job) return

  return new Response(
    previewPage({
      title: job.title,
      description: job.description, // collapsed and cut to 200 characters
      url: url.href,
      image: job.cover,
      siteName: "My App",
      locale: "en",
    }),
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  )
}
```

Read the data as a signed-out visitor would, with the public key and the same access rules, so a preview never shows more than the page does. Returning nothing lets the request through: a browser, a path that isn't a page of yours, or data that can't be read all get the app as usual.
