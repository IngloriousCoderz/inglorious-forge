import RendererChooser from "../renderer-chooser.jsx"
import reactor from "./reactor.js"

export default {
  title: "Engine/ASCII",
  component: RendererChooser,
}

export const Reactor = {
  args: { config: reactor },
}
