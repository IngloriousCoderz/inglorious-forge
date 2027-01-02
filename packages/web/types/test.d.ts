export { createMockApi, trigger } from "@inglorious/store/test.js"
export { render } from "lit-html"

/**
 * The code an authenticator app shows for a base32 secret (RFC 6238), for a
 * test that signs in with a second factor against a real backend.
 * @param now Milliseconds since the epoch. Defaults to the current time.
 */
export declare function totpCode(secret: string, now?: number): Promise<string>
