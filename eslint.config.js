import babelParser from "@babel/eslint-parser";

const banRawRounding = {
  selector: "CallExpression[callee.property.name='toFixed'], CallExpression[callee.property.name='toPrecision']",
  message: "Route display rounding through src/format/number.ts.",
};

const reactHooks = {
  rules: {
    "exhaustive-deps": {
      meta: { type: "problem", schema: [] },
      create() {
        return {};
      },
    },
  },
};

export default [
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/format/number.ts", "src/**/*.test.ts"],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          presets: ["@babel/preset-typescript", ["@babel/preset-react", { runtime: "automatic" }]],
        },
      },
      ecmaVersion: 2022,
      sourceType: "module",
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    linterOptions: {
      reportUnusedDisableDirectives: "off",
    },
    rules: {
      "no-restricted-syntax": ["error", banRawRounding],
      "react-hooks/exhaustive-deps": "off",
    },
  },
];

