import { html } from "@inglorious/web"
import { expect, fn } from "storybook/test"

import { Input } from "../../controls/input/index.js"
import { PasswordInput } from "../../controls/password-input/index.js"
import { createRender } from "../../stories/notify-story.js"
import { SignInForm } from "."

const EMAIL = "giada@example.com"

const emailField = Input.render({
  id: "sign-in-email",
  name: "email",
  label: "Email",
  inputType: "email",
  value: EMAIL,
  autocomplete: "email",
  isRequired: true,
  isFullWidth: true,
})

const passwordField = PasswordInput.render({
  id: "sign-in-password",
  name: "password",
  label: "Password",
  autocomplete: "current-password",
  isRequired: true,
  isFullWidth: true,
  onVisibilityToggle: () => {},
})

const codeField = Input.render({
  id: "sign-in-code",
  name: "code",
  label: "Code",
  inputmode: "numeric",
  autocomplete: "one-time-code",
  isRequired: true,
  isFullWidth: true,
})

export default {
  title: "Patterns/SignInForm",
  tags: ["autodocs"],
  render: createRender(SignInForm),
  argTypes: {
    title: { control: "text" },
    message: { control: "text" },
    error: { control: "text" },
    submitLabel: { control: "text" },
    busyLabel: { control: "text" },
    isBusy: { control: "boolean" },
  },
  args: { onSubmit: fn(), onBack: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "One step of signing in, signing up or resetting a password: its title, a message with a way back, the fields as `children`, the error, the submit button and the other actions. `onSubmit` receives the form's data; checking it is the app's.",
      },
    },
  },
}

export const Email = {
  args: {
    title: "Welcome",
    message: "Sign in or create an account with your email.",
    onBack: undefined,
    children: emailField,
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
    await expect(args.onSubmit).toHaveBeenCalled()
    await expect(args.onSubmit.mock.calls[0][0].get("email")).toBe(EMAIL)
  },
}

export const Password = {
  args: {
    title: "Welcome back",
    message: html`Signing in as <strong>${EMAIL}</strong>`,
    children: passwordField,
    submitLabel: "Sign in",
    actions: [
      { label: "Email me a code instead", onClick: fn() },
      { label: "Forgot password?", onClick: fn() },
    ],
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Change" }))
    await expect(args.onBack).toHaveBeenCalled()
    await userEvent.click(
      canvas.getByRole("button", { name: "Forgot password?" }),
    )
    await expect(args.actions[1].onClick).toHaveBeenCalled()
  },
}

export const Code = {
  args: {
    title: "Check your inbox",
    message: html`We sent a code to <strong>${EMAIL}</strong>`,
    backLabel: "Change email",
    children: codeField,
    actions: [{ label: "Send it again", onClick: fn() }],
  },
}

export const Busy = {
  args: {
    title: "Welcome back",
    message: html`Signing in as <strong>${EMAIL}</strong>`,
    children: passwordField,
    submitLabel: "Sign in",
    busyLabel: "Signing in…",
    isBusy: true,
    actions: [{ label: "Forgot password?", onClick: fn() }],
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Signing in…" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("button", { name: "Forgot password?" }),
    ).toBeDisabled()
  },
}

export const ErrorState = {
  name: "Error",
  args: {
    title: "Welcome back",
    message: html`Signing in as <strong>${EMAIL}</strong>`,
    children: passwordField,
    submitLabel: "Sign in",
    error: "The email or the password is wrong.",
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("The email or the password is wrong."),
    ).toBeVisible()
  },
}

export const Localized = {
  args: {
    title: "Bentornata",
    titleElement: "h2",
    message: html`Accedi come <strong>${EMAIL}</strong>`,
    backLabel: "Cambia",
    children: passwordField,
    submitLabel: "Accedi",
    actions: [{ label: "Password dimenticata?", onClick: fn() }],
  },
}
