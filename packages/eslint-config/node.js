import baseConfig from "./base.js";

/** @type {import("eslint").Linter.Config} */
const config = {
  ...baseConfig,
  env: {
    node: true,
    es2022: true
  },
  rules: {
    ...baseConfig.rules,
    "no-console": ["warn", { allow: ["warn", "error", "info"] }]
  }
};

export default config;
