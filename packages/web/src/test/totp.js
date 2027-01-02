const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
const LETTER_BITS = 5
const BYTE = /.{8}/g
const BINARY = 2
const NOT_LETTERS = /[\s=]/g
const COUNTER_BYTES = 8
const PERIOD_MS = 30_000
const LAST = -1
const LOW_BITS = 0x0f
const POSITIVE = 0x7fffffff
const DIGITS = 6
const DECIMAL = 10
const HMAC = { name: "HMAC", hash: "SHA-1" }

/**
 * The code an authenticator app shows for a secret (RFC 6238), for a test that
 * signs in with a second factor against a real backend.
 *
 * @param {string} secret In base32, as the backend gives it.
 * @param {number} [now] Milliseconds since the epoch.
 * @returns {Promise<string>}
 */
export async function totpCode(secret, now = Date.now()) {
  const counter = new DataView(new ArrayBuffer(COUNTER_BYTES))
  counter.setBigUint64(0, BigInt(Math.floor(now / PERIOD_MS)))
  const { subtle } = globalThis.crypto
  const key = await subtle.importKey("raw", decode(secret), HMAC, false, [
    "sign",
  ])
  const hash = new DataView(await subtle.sign("HMAC", key, counter.buffer))
  const offset = hash.getUint8(hash.byteLength + LAST) & LOW_BITS
  const number = hash.getUint32(offset) & POSITIVE
  return String(number % DECIMAL ** DIGITS).padStart(DIGITS, "0")
}

function decode(secret) {
  const bits = [...secret.replace(NOT_LETTERS, "").toUpperCase()]
    .map((letter) =>
      BASE32.indexOf(letter).toString(BINARY).padStart(LETTER_BITS, "0"),
    )
    .join("")
  return Uint8Array.from(bits.match(BYTE), (byte) => parseInt(byte, BINARY))
}
