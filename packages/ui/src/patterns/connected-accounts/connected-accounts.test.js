import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { ConnectedAccounts } from "."

const ACCOUNTS = [
  {
    id: "google",
    label: "Google",
    detail: "giada@example.com",
    isConnected: true,
  },
  { id: "github", label: "GitHub", isConnected: false },
]

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(ConnectedAccounts.render(props), container)
  return container
}

describe("connected accounts", () => {
  it("is a section named by its title, with a switch for each account", () => {
    const container = show({ title: "Connected accounts", accounts: ACCOUNTS })

    const section = container.querySelector(".iw-connected-accounts")
    const title = container.querySelector(
      `#${section.getAttribute("aria-labelledby")}`,
    )
    expect(title.textContent.trim()).toBe("Connected accounts")
    const switches = container.querySelectorAll('[role="switch"]')
    expect([...switches].map((input) => input.checked)).toEqual([true, false])
    expect(container.textContent).toContain("giada@example.com")
    container.remove()
  })

  it("connects an account that is off and disconnects one that is on", () => {
    const onConnect = vi.fn()
    const onDisconnect = vi.fn()
    const container = show({ accounts: ACCOUNTS, onConnect, onDisconnect })

    const [google, github] = container.querySelectorAll('[role="switch"]')
    github.click()
    google.click()

    expect(onConnect).toHaveBeenCalledWith("github")
    expect(onDisconnect).toHaveBeenCalledWith("google")
    container.remove()
  })

  it("disables an account, or all of them", () => {
    const one = show({
      accounts: [{ ...ACCOUNTS[0], isDisabled: true }, ACCOUNTS[1]],
    })
    expect(
      [...one.querySelectorAll('[role="switch"]')].map(
        (input) => input.disabled,
      ),
    ).toEqual([true, false])
    one.remove()

    const all = show({ accounts: ACCOUNTS, isDisabled: true })
    expect(
      [...all.querySelectorAll('[role="switch"]')].every(
        (input) => input.disabled,
      ),
    ).toBe(true)
    all.remove()
  })

  it("has no label reference without a title", () => {
    const container = show({ accounts: ACCOUNTS })

    expect(
      container
        .querySelector(".iw-connected-accounts")
        .hasAttribute("aria-labelledby"),
    ).toBe(false)
    container.remove()
  })
})
