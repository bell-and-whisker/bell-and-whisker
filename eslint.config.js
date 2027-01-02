import babelParser from "@babel/eslint-parser";

const banRawRounding = [
  {
    selector: "MemberExpression[property.name=/^to(Fixed|Precision)$/]",
    message: "Route display rounding through src/format/number.ts.",
  },
  {
    selector: "MemberExpression[computed=true][property.value=/^to(Fixed|Precision)$/]",
    message: "Route display rounding through src/format/number.ts.",
  },
  {
    selector: "MemberExpression[property.name='toLocaleString']",
    message: "Route locale number formatting through src/format/number.ts.",
  },
  {
    selector: "MemberExpression[computed=true][property.value='toLocaleString']",
    message: "Route locale number formatting through src/format/number.ts.",
  },
  {
    selector: "NewExpression[callee.object.name='Intl'][callee.property.name='NumberFormat']",
    message: "Route locale number formatting through src/format/number.ts.",
  },
  {
    selector: "MemberExpression[object.name='Intl'][property.name='NumberFormat']",
    message: "Route locale number formatting through src/format/number.ts.",
  },
];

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
    ignores: ["src/format/**", "src/**/*.test.ts", "src/ui/a11y-text.ts"],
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
      "no-restricted-syntax": ["error", ...banRawRounding],
      "react-hooks/exhaustive-deps": "off",
    },
  },
];
