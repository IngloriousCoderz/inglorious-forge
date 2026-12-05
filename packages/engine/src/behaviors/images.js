export function images() {
  const imageCache = new Map()
  const loadingPromises = new Map()

  return {
    async init(entity) {
      const images = entity.images || {}

      await Promise.all(
        Object.entries(images).map(async ([id, { url }]) => {
          const img = await loadImage(url)
          img.id = id
          imageCache.set(id, img)
        }),
      )
    },

    async load(id, src) {
      if (imageCache.has(id)) {
        return imageCache.get(id)
      }

      if (loadingPromises.has(id)) {
        return loadingPromises.get(id)
      }

      const promise = loadImage(src).then((img) => {
        img.id = id
        imageCache.set(id, img)
        loadingPromises.delete(id)
        return img
      })

      loadingPromises.set(id, promise)
      return promise
    },

    get(id) {
      return imageCache.get(id)
    },

    // An image the game made rather than loaded: a canvas it painted, such as pixel art
    // baked by `@inglorious/renderer-2d/image/pixels.js`. It is kept here, by id, because an
    // entity can only name an image: the store copies entities with `structuredClone`,
    // which refuses canvases (MDN, "The structured clone algorithm":
    // https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm),
    // and a store holding one would copy its pixels on every change anyway.
    set(id, image) {
      image.id = id
      imageCache.set(id, image)
      loadingPromises.delete(id)
      return image
    },

    stop() {
      imageCache.clear()
      loadingPromises.clear()
    },
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`))
    img.src = src
  })
}
