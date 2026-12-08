const G4 = 392
const C5 = 523.25
const E5 = 659.25
const G5 = 783.99
const C6 = 1046.5
const NOTES = [C5, E5, G5, C6, G5, E5, C5, G4]

const SAMPLE_RATE = 22050
const NOTE_SECONDS = 0.5
const VOLUME = 0.4
const FULL = 1
const TURN = Math.PI + Math.PI
const MAX_AMPLITUDE = 0x7fff

const BYTES_PER_SAMPLE = 2
const BITS_PER_SAMPLE = 16
const HEADER_BYTES = 44
const BYTES_AFTER_SIZE = 36
const FMT_BYTES = 16
const PCM = 1
const MONO = 1
const UINT16_BYTES = 2
const UINT32_BYTES = 4

/**
 * A short melody as a WAV file made in the page: a file the app has, not a URL.
 */
export function chime() {
  const samplesPerNote = Math.round(SAMPLE_RATE * NOTE_SECONDS)
  const samples = samplesPerNote * NOTES.length
  const dataBytes = samples * BYTES_PER_SAMPLE
  const view = new DataView(new ArrayBuffer(HEADER_BYTES + dataBytes))

  const writer = createWriter(view)
  writer.text("RIFF")
  writer.uint32(BYTES_AFTER_SIZE + dataBytes)
  writer.text("WAVE")
  writer.text("fmt ")
  writer.uint32(FMT_BYTES)
  writer.uint16(PCM)
  writer.uint16(MONO)
  writer.uint32(SAMPLE_RATE)
  writer.uint32(SAMPLE_RATE * BYTES_PER_SAMPLE)
  writer.uint16(BYTES_PER_SAMPLE)
  writer.uint16(BITS_PER_SAMPLE)
  writer.text("data")
  writer.uint32(dataBytes)

  for (const frequency of NOTES) {
    for (let i = 0; i < samplesPerNote; i++) {
      const fade = FULL - i / samplesPerNote
      const wave = Math.sin((TURN * frequency * i) / SAMPLE_RATE)
      writer.int16(wave * fade * VOLUME * MAX_AMPLITUDE)
    }
  }

  return new Blob([view], { type: "audio/wav" })
}

function createWriter(view) {
  let offset = 0

  return {
    text(value) {
      for (const char of value) {
        view.setUint8(offset++, char.codePointAt())
      }
    },
    uint16(value) {
      view.setUint16(offset, value, true)
      offset += UINT16_BYTES
    },
    uint32(value) {
      view.setUint32(offset, value, true)
      offset += UINT32_BYTES
    },
    int16(value) {
      view.setInt16(offset, value, true)
      offset += BYTES_PER_SAMPLE
    },
  }
}
