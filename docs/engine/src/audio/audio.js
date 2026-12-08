import { playSound } from "@inglorious/engine/behaviors/audio.js"
import { modernVelocity } from "@inglorious/engine/behaviors/controls/kinematic/modern.js"
import {
  controlTypes,
  createControlEntities,
} from "@inglorious/engine/behaviors/input/controls.js"
import { hover } from "@inglorious/engine/behaviors/input/hover.js"
import {
  createMouseEntity,
  mouse,
} from "@inglorious/engine/behaviors/input/mouse.js"
import { clamped } from "@inglorious/engine/behaviors/physics/clamped.js"
import { jumpable } from "@inglorious/engine/behaviors/physics/jumpable.js"
import { button, pressable } from "@inglorious/engine/behaviors/ui/button.js"
import { slider } from "@inglorious/engine/behaviors/ui/slider.js"
import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { renderMouse } from "@inglorious/renderer-2d/debug/mouse.js"
import { renderButton } from "@inglorious/renderer-2d/form/button.js"
import { renderSlider } from "@inglorious/renderer-2d/form/slider.js"
import { renderRectangle } from "@inglorious/renderer-2d/shapes/rectangle.js"
import { v } from "@inglorious/utils/v.js"

const VOLUME = "Volume"

export default {
  types: {
    ...controlTypes(),

    Mouse: [{ render: renderMouse }, mouse(), hover()],

    // The other entities say what happened; what it sounds like is decided here.
    // Each Audio entity plays only the sounds it has: music and effects have their
    // own volume and mute.
    Audio: {
      start(entity) {
        playSound(entity, "music")
      },

      characterJump(entity) {
        playSound(entity, "jump")
      },

      valueChange(entity, { entityId, value }, api) {
        if (entityId === entity.id + VOLUME)
          api.notify(`#${entity.id}:audioVolumeChange`, value)
      },

      muteToggle(entity, id, api) {
        if (id === entity.id)
          api.notify(`#${entity.id}:audioMutedChange`, !entity.muted)
      },
    },

    Slider: [slider(), { render: renderSlider }],

    MuteButton: [
      { render: renderButton },
      button(),
      pressable(),
      {
        muteToggle(entity, id) {
          if (id !== entity.payload) return
          entity.isMuted = !entity.isMuted
          entity.label = entity.isMuted ? "Unmute" : "Mute"
        },
      },
    ],

    Platform: [{ render: renderRectangle }],

    Character: [
      { render: renderCharacter },
      modernVelocity(),
      clamped({ depthAxis: "z" }),
      (type) => ({
        jump(entity, event, api) {
          type.jump?.(entity, event, api)

          if (entity.groundObject) {
            api.notify("characterJump")
          }
        },
      }),
      jumpable(),
    ],
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    mouse: createMouseEntity(),

    ...createControlEntities({
      ArrowLeft: "moveLeft",
      ArrowRight: "moveRight",
      Space: "jump",
      KeyA: "moveLeft",
      KeyD: "moveRight",
      Btn0: "jump",
      Btn14: "moveLeft",
      Btn15: "moveRight",
      Axis0: "moveLeftRight",
    }),

    // Streamed: it starts playing while it downloads, instead of being decoded whole first.
    music: {
      type: "Audio",
      sounds: {
        music: {
          url: "/sounds/music.mp3",
          loop: true,
          volume: 0.25,
          stream: true,
        },
      },
    },

    // Decoded whole: short, and jumps in quick succession overlap.
    effects: {
      type: "Audio",
      sounds: {
        jump: { url: "/sounds/jump.ogg" },
      },
    },

    musicVolume: {
      type: "Slider",
      position: v(300, 0, 560),
      size: v(200, 0, 20),
      label: "Music",
      value: 1,
      color: "#393664",
    },

    musicMute: {
      type: "MuteButton",
      position: v(520, 0, 560),
      size: v(100, 0, 32),
      label: "Mute",
      event: "muteToggle",
      payload: "music",
      color: "#393664",
      collisions: { hitbox: { shape: "rectangle" } },
    },

    effectsVolume: {
      type: "Slider",
      position: v(300, 0, 510),
      size: v(200, 0, 20),
      label: "Effects",
      value: 1,
      color: "#393664",
    },

    effectsMute: {
      type: "MuteButton",
      position: v(520, 0, 510),
      size: v(100, 0, 32),
      label: "Mute",
      event: "muteToggle",
      payload: "effects",
      color: "#393664",
      collisions: { hitbox: { shape: "rectangle" } },
    },

    ground: {
      type: "Platform",
      position: v(400, 24, 0),
      size: v(800, 48),
      backgroundColor: "green",
      collisions: {
        platform: { shape: "rectangle" },
      },
    },

    character: {
      type: "Character",
      layer: 1,
      position: v(200, 60, 0),
      collisions: {
        bounds: { shape: "circle", radius: 12 },
        platform: { shape: "circle", radius: 12 },
      },
    },
  },
}
