import "@inglorious/ui/all.css"
import "@inglorious/ui/themes/bootstrap.css"
import "./style.css"

import { mount } from "@inglorious/web"

import { app } from "./app.js"
import { chime } from "./chime.js"
import { store } from "./store/index.js"

const FIRST_TRACK = 0

mount(store, app.render, document.getElementById("root"))

store.notify("#player:trackAdd", {
  title: "Chime",
  artist: "Made in the page, played as a blob: URL",
  src: URL.createObjectURL(chime()),
})

// Before any tap: the browser refuses, and the player says so with isBlocked.
store.notify("#player:trackSelect", FIRST_TRACK)
