import RendererChooser from "../renderer-chooser.jsx"
import addAndRemove from "./add-and-remove.js"
import addEntity from "./add-entity.js"
import cutscene from "./cutscene.ijs"
import dynamicBehaviors from "./dynamic-behaviors.js"
import pausing from "./pausing.ijs"
import randomEntities from "./random-entities.js"
import removeEntity from "./remove-entity.js"

export default {
  title: "Engine/Recipes",
  component: RendererChooser,
}

export const RandomEntities = {
  args: { config: randomEntities },
}

export const AddEntity = {
  args: { config: addEntity },
}

export const RemoveEntity = {
  args: { config: removeEntity },
}

export const AddAndRemove = {
  args: { config: addAndRemove },
}

export const DynamicBehaviors = {
  args: { config: dynamicBehaviors },
}

export const Pausing = {
  args: { config: pausing },
}

export const Cutscene = {
  args: { config: cutscene },
}
