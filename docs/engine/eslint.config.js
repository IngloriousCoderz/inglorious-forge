// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import reactConfig from "@inglorious/eslint-config/react"
import storybookConfig from "@inglorious/eslint-config/storybook"
import { defineConfig } from "eslint/config"
import storybook from "eslint-plugin-storybook"

export default defineConfig([
  ...reactConfig,
  ...storybookConfig,

  {
    files: ["**/*.{js,ijs}"],
    rules: {
      "no-magic-numbers": "off",
    },
  },
  ...storybook.configs["flat/recommended"],
])
