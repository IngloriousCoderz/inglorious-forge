import fs from "fs"
import path from "path"
import { describe, expect, it } from "vitest"

const TEMPLATES = path.join(import.meta.dirname, "../../templates")

const templates = fs
  .readdirSync(TEMPLATES)
  .filter((name) => fs.existsSync(path.join(TEMPLATES, name, "package.json")))

describe("the templates", () => {
  it.each(templates)("leave the license to whoever uses them: %s", (name) => {
    const dir = path.join(TEMPLATES, name)
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json")))

    expect(pkg.license).toBe("UNLICENSED")
    expect(fs.existsSync(path.join(dir, "LICENSE"))).toBe(false)
  })
})
