---
title: Maps
description: Show an interactive map with Leaflet, with its view and markers in an entity
---

# Maps

Inglorious UI has no map component, but any JavaScript map library works in a type: mount it with `ref`, keep its view and markers in the entity, and dispose of it in `destroy`. This recipe uses [Leaflet](https://leafletjs.com/).

```bash
pnpm add leaflet
```

## The type

```js
// src/app/location-map/index.js
import "leaflet/dist/leaflet.css"

import { html } from "@inglorious/web"
import { ref } from "@inglorious/web/directives/ref"
import L from "leaflet"
import iconUrl from "leaflet/dist/images/marker-icon.png"

const DEFAULT_ZOOM = 13
const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

const icon = L.icon({ iconUrl, iconSize: [25, 41], iconAnchor: [12, 41] })
const instances = new Map()

export const LocationMap = {
  create(entity) {
    entity.zoom ??= DEFAULT_ZOOM
    entity.markers ??= []
  },

  viewChange(entity, { center, zoom }) {
    entity.center = center
    entity.zoom = zoom
  },

  markerClick(entity, markerId) {
    entity.selectedMarker = markerId
  },

  render(entity, api) {
    return html`<div
      style="height: 400px"
      ${ref((el) => el && sync(el, entity, api))}
    ></div>`
  },

  destroy(entity) {
    dispose(entity.id)
  },
}

function sync(el, entity, api) {
  if (instances.get(entity.id)?.el !== el) {
    dispose(entity.id)
    instances.set(entity.id, mountMap(el, entity, api))
  }

  const instance = instances.get(entity.id)
  syncView(instance, entity)
  syncMarkers(instance, entity, api)
}

function mountMap(el, entity, api) {
  const map = L.map(el).setView(entity.center, entity.zoom)
  L.tileLayer(TILES, { attribution: ATTRIBUTION }).addTo(map)

  const observer = new ResizeObserver(() => map.invalidateSize())
  observer.observe(el)

  const instance = {
    el,
    map,
    observer,
    layer: L.layerGroup().addTo(map),
    view: viewKey(entity),
  }

  map.on("moveend", () => {
    if (instance.isSyncing) return
    const { lat, lng } = map.getCenter()
    const view = { center: [lat, lng], zoom: map.getZoom() }
    instance.view = viewKey(view)
    api.notify(`#${entity.id}:viewChange`, view)
  })

  return instance
}

function syncView(instance, { center, zoom }) {
  const view = viewKey({ center, zoom })
  if (view === instance.view) return

  instance.view = view
  instance.isSyncing = true
  instance.map.setView(center, zoom, { animate: false })
  instance.isSyncing = false
}

function syncMarkers(instance, { id, markers }, api) {
  if (markers === instance.markers) return

  instance.markers = markers
  instance.layer.clearLayers()
  for (const marker of markers) {
    L.marker(marker.position, { icon, title: marker.title })
      .on("click", () => api.notify(`#${id}:markerClick`, marker.id))
      .addTo(instance.layer)
  }
}

function viewKey({ center, zoom }) {
  return [...center, zoom].join()
}

function dispose(id) {
  const instance = instances.get(id)
  if (!instance) return
  instance.observer.disconnect()
  instance.map.remove()
  instances.delete(id)
}
```

## The entity

```js
export const entities = {
  shops: {
    type: "LocationMap",
    center: [45.0703, 7.6869],
    markers: [{ id: "center", title: "Our shop", position: [45.0703, 7.6869] }],
  },
}
```

Dragging or zooming the map updates `center` and `zoom`. To move it from the app, notify the same event:

```js
api.notify("#shops:viewChange", { center: [41.9028, 12.4964], zoom: 12 })
```

## How it works

- The Leaflet instance stays out of the entity, in a `Map` keyed by entity id, so the entity stays serializable.
- `ref` runs on every render. It creates the map the first time, then applies only what changed in the entity.
- `isSyncing` skips the events Leaflet fires while the entity is being applied to the map.
- The `ResizeObserver` gives Leaflet its size once the element is in the page, and again whenever it changes.

OpenStreetMap's tile server has a [usage policy](https://operations.osmfoundation.org/policies/tiles/): for an app with real traffic, choose a tile provider.

Leaflet needs a browser as soon as it is imported, so on a pre-rendered site load it with a dynamic `import()` on the client.

To choose an address rather than a point on the map, see [Places](./places.md). A ready-made component is [open to contributions](https://github.com/IngloriousCoderz/inglorious-forge/issues/125).
