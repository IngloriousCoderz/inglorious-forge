import Game from "../game.jsx"
import controls from "./controls.js"
import mouse from "./mouse.js"
import touch from "./touch.js"

export default {
  title: "Engine/Input",
  component: Game,
}

export const Mouse = {
  args: { config: mouse },
}

export const Touch = {
  parameters: { layout: "fullscreen" },
  args: { config: touch },
}

export const Controls = {
  args: { config: controls },
}
