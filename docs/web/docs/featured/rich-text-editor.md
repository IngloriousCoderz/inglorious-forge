---
title: Rich Text Editor
description: Edit rich text with Tiptap, with its content in an entity
---

# Rich Text Editor

Inglorious UI has no rich text editor, but any JavaScript editor works in a type: mount it with `ref`, keep its content in the entity, and dispose of it in `destroy`. This recipe uses [Tiptap](https://tiptap.dev/), whose core needs no framework.

```bash
pnpm add @tiptap/core @tiptap/pm @tiptap/starter-kit
```

## The type

```js
// src/app/rich-text/index.js
import { html } from "@inglorious/web"
import { ref } from "@inglorious/web/directives/ref"
import { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"

const instances = new Map()

export const RichText = {
  create(entity) {
    entity.content ??= ""
  },

  contentChange(entity, content) {
    entity.content = content
  },

  boldToggle(entity) {
    focusedChain(entity.id)?.toggleBold().run()
  },

  bulletListToggle(entity) {
    focusedChain(entity.id)?.toggleBulletList().run()
  },

  render(entity, api) {
    return html`
      <div role="toolbar" aria-label="Formatting">
        <button
          type="button"
          @click=${() => api.notify(`#${entity.id}:boldToggle`)}
        >
          Bold
        </button>
        <button
          type="button"
          @click=${() => api.notify(`#${entity.id}:bulletListToggle`)}
        >
          List
        </button>
      </div>
      <div ${ref((el) => el && sync(el, entity, api))}></div>
    `
  },

  destroy(entity) {
    dispose(entity.id)
  },
}

function sync(el, entity, api) {
  if (instances.get(entity.id)?.el !== el) {
    dispose(entity.id)
    instances.set(entity.id, mountEditor(el, entity, api))
  }

  const instance = instances.get(entity.id)
  if (entity.content === instance.content) return
  instance.content = entity.content
  instance.editor.commands.setContent(entity.content, { emitUpdate: false })
}

function mountEditor(el, entity, api) {
  const instance = { el, content: entity.content }

  instance.editor = new Editor({
    element: el,
    extensions: [StarterKit],
    content: entity.content,
    onUpdate({ editor }) {
      instance.content = editor.getHTML()
      api.notify(`#${entity.id}:contentChange`, instance.content)
    },
  })

  return instance
}

function focusedChain(id) {
  return instances.get(id)?.editor.chain().focus()
}

function dispose(id) {
  instances.get(id)?.editor.destroy()
  instances.delete(id)
}
```

## The entity

```js
export const entities = {
  notes: { type: "RichText", content: "<p>Hello <strong>world</strong></p>" },
}
```

Typing updates `content`. To replace the text from the app, such as when a document loads, notify the same event:

```js
api.notify("#notes:contentChange", "<p>Another document</p>")
```

## How it works

- The editor stays out of the entity, in a `Map` keyed by entity id, so the entity stays serializable.
- `ref` runs on every render. It creates the editor the first time, then replaces the text only when the entity holds something the editor didn't write.
- The toolbar's events are ordinary handlers that run [Tiptap commands](https://tiptap.dev/docs/editor/api/commands).

`content` is HTML. Sanitize it, for example with [DOMPurify](https://github.com/cure53/DOMPurify), before you show it outside the editor with `unsafeHTML`.

A ready-made component is [open to contributions](https://github.com/IngloriousCoderz/inglorious-forge/issues/124).
