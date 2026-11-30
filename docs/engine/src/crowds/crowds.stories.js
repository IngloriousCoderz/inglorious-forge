import RendererChooser from "../renderer-chooser.jsx"
import entities from "./entities.js"
import particles from "./particles.js"
import pool from "./pool.js"

export default {
  title: "Engine/Crowds",
  component: RendererChooser,
}

export const Entities = {
  args: { config: entities },
}

export const Pool = {
  args: { config: pool },
}

export const Particles = {
  args: { config: particles },
}
