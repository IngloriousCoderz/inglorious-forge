import RendererChooser from "../../renderer-chooser.jsx"
import curves from "./easing-curves.js"

export default {
  title: "Utils/Math/Easing",
  component: RendererChooser,
}

export const Curves = {
  args: { config: curves },
}
