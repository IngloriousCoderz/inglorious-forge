import Game from "../game.jsx"
import firstGame from "./first-game.js"
import helloWorld from "./hello-world.js"

export default {
  title: "Quick Start",
  component: Game,
}

export const HelloWorld = {
  args: { config: helloWorld },
}

export const FirstGame = {
  args: { config: firstGame },
}
