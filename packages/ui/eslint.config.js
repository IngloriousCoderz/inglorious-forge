// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import reactConfig from "@inglorious/eslint-config/react"
import storybookConfig from "@inglorious/eslint-config/storybook"
import typescriptConfig from "@inglorious/eslint-config/typescript"
import { defineConfig } from "eslint/config"
import storybook from "eslint-plugin-storybook"

export default defineConfig([
  ...reactConfig,
  ...storybookConfig,
  ...typescriptConfig,

  {
    files: ["**/*.js"],
    rules: {
      "no-magic-numbers": "off",
    },
  },

  {
    files: ["**/*.{jsx,tsx}"],
    rules: {
      "react/jsx-no-undef": "off",
    },
  },
  ...storybook.configs["flat/recommended"],
])
