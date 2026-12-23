import apple from "@iconify-icons/fa7-brands/apple"
import github from "@iconify-icons/fa7-brands/github"
import google from "@iconify-icons/fa7-brands/google"
import { html } from "@inglorious/web"
import { expect, fn } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
import { SignInOptions } from "."

const PROVIDERS = [
  { id: "google", label: "Continue with Google", icon: google },
  {
    id: "apple",
    label: "Continue with Apple",
    icon: apple,
    variant: "default",
    color: "contrast",
  },
  { id: "github", label: "Continue with GitHub", icon: github },
]

const TERMS = html`By continuing you accept the <a href="#terms">terms</a> and
  the <a href="#privacy">privacy policy</a>.`

export default {
  title: "Patterns/SignInOptions",
  tags: ["autodocs"],
  render: createRender(SignInOptions),
  argTypes: {
    dividerLabel: { control: "text" },
    passkeyLabel: { control: "text" },
    hasDivider: { control: "boolean" },
    isDisabled: { control: "boolean" },
  },
  args: { onProvider: fn(), onPasskey: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "The ways to sign in besides a form: a button for each provider and one for a passkey. The app decides what each does, so it fits any sign-in backend.",
      },
    },
  },
}

export const Default = {
  args: { providers: PROVIDERS, children: TERMS },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /Continue with Apple/ }),
    )
    await expect(args.onProvider).toHaveBeenCalledWith("apple")
    await userEvent.click(
      canvas.getByRole("button", { name: "Sign in with a passkey" }),
    )
    await expect(args.onPasskey).toHaveBeenCalled()
  },
}

/** Without `onPasskey`, there is no passkey button. */
export const ProvidersOnly = {
  args: { providers: PROVIDERS, onPasskey: undefined },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Sign in with a passkey" }),
    ).toBeNull()
  },
}

export const PasskeyOnly = {
  args: { providers: [] },
}

export const WithoutDivider = {
  args: { providers: PROVIDERS, hasDivider: false },
}

export const Busy = {
  args: { providers: PROVIDERS, isDisabled: true },
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole("button")) {
      await expect(button).toBeDisabled()
    }
  },
}

export const Localized = {
  args: {
    dividerLabel: "oppure",
    passkeyLabel: "Accedi con una passkey",
    providers: PROVIDERS.map((provider) => ({
      ...provider,
      label: provider.label.replace("Continue with", "Continua con"),
    })),
  },
}
