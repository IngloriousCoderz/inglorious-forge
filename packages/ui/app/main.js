import "@inglorious/ui/themes/inglorious.css"
import "@inglorious/ui/themes/inglorious-fonts.css"
import "@inglorious/ui/themes/material-ui.css"
import "@inglorious/ui/themes/material-ui-fonts.css"
import "@inglorious/ui/themes/material-3.css"
import "@inglorious/ui/themes/material-3-fonts.css"
import "@inglorious/ui/themes/bootstrap.css"
import "@inglorious/ui/themes/ios-18.css"
import "@inglorious/ui/themes/ios-18-fonts.css"
import "@inglorious/ui/themes/ios-26.css"
import "@inglorious/ui/themes/ios-26-fonts.css"
import "@inglorious/ui/all.css"
import "../src/examples/dashboard/style.css"
import "./main.css"

import { Chart } from "@inglorious/charts"
import { createStore } from "@inglorious/store"
import { createDevtools } from "@inglorious/store/client/devtools.js"
import { mount } from "@inglorious/web"
import { Router, setRoutes } from "@inglorious/web/router"

import { AppDrawer } from "../src/examples/dashboard/app-drawer.js"
import { ComponentSection } from "../src/examples/dashboard/component-section.js"
import { Dashboard } from "../src/examples/dashboard/dashboard.js"
import { Mode } from "../src/examples/dashboard/mode.js"
import { Theme } from "../src/examples/dashboard/theme.js"
import { routes } from "./routes.js"

setRoutes(routes)

const store = createStore({
  types: {
    Router,
    Theme,
    Mode,
    AppDrawer,
    Dashboard,
    ComponentSection,
    area: Chart,
    bar: Chart,
    line: Chart,
  },
  autoCreateEntities: true,
  middlewares: [createDevtools().middleware],
})

const root = document.getElementById("app")
mount(store, (api) => api.render("dashboard"), root)
