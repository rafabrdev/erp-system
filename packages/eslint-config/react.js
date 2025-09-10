import baseConfig from "./base.js";

/** @type {import("eslint").Linter.Config} */
const config = {
  ...baseConfig,
  parserOptions: {
    ...baseConfig.parserOptions,
    ecmaFeatures: {
      jsx: true
    }
  },
  extends: [
    ...baseConfig.extends,
    "plugin:react/recommended",
    "plugin:react-hooks/recommended",
    "plugin:jsx-a11y/recommended"
  ],
  plugins: [
    ...baseConfig.plugins,
    "react",
    "react-hooks",
    "react-refresh",
    "jsx-a11y"
  ],
  rules: {
    ...baseConfig.rules,
    "react/react-in-jsx-scope": "off",
    "react/prop-types": "off",
    "react-refresh/only-export-components": [
      "warn",
      { allowConstantExport: true }
    ]
  },
  settings: {
    react: {
      version: "detect"
    }
  }
};

export default config;
