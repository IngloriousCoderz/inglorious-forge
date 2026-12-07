import Game from "../game.jsx"
import reactor from "./reactor.js"

export default {
  title: "Engine/ASCII",
  component: Game,
}

export const Reactor = {
  args: { config: reactor },
}
