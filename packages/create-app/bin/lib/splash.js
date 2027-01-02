import fs from "fs"
import path from "path"

const ROOT = '<div id="root"></div>'
const SPLASH = `${ROOT}
    <!-- On screen for as long as the root is empty (public/style.css). -->
    <div class="app-splash"><img src="/logo.png" alt="" /></div>`

const STYLES = `
/* The logo, until the app has something to show. */
.app-splash {
  display: none;
  position: fixed;
  inset: 0;
  place-items: center;
}

#root:empty + .app-splash {
  display: grid;
}

.app-splash img {
  width: 6rem;
  animation: app-splash 1.6s ease-in-out infinite;
}

@keyframes app-splash {
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-splash img {
    animation: none;
  }
}
`

/**
 * Shows the logo while the app starts: until its code has loaded and, with
 * sign-in, the saved session is read. It is plain HTML and CSS, outside the
 * bundle.
 *
 * @param {string} targetDir
 */
export function addSplash(targetDir) {
  const htmlPath = path.join(targetDir, "index.html")
  const stylePath = path.join(targetDir, "public/style.css")
  if (!fs.existsSync(htmlPath) || !fs.existsSync(stylePath)) return
  const page = fs.readFileSync(htmlPath, "utf-8")
  fs.writeFileSync(htmlPath, page.replace(ROOT, SPLASH))
  fs.appendFileSync(stylePath, STYLES)
}
