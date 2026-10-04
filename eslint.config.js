import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import globals from "globals";
import tseslint from "typescript-eslint";
import vue from "eslint-plugin-vue";

export default tseslint.config(
    {
        ignores: [
            ".agents/**",
            ".claude/**",
            ".codex/**",
            ".impeccable/**",
            "agent/**",
            "dist/**",
            "node_modules/**",
            "Design System/**",
            "docs/**",
            "**/*.css",
            "env.d.ts",
        ],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    ...vue.configs["flat/recommended"],
    {
        files: ["eslint.config.js", "vite.config.ts", "tests/**/*.mjs"],
        languageOptions: {
            globals: globals.node,
        },
    },
    {
        files: ["src/**/*.{js,ts,vue}", "public/**/*.js"],
        languageOptions: {
            globals: globals.browser,
        },
    },
    {
        files: [
            "eslint.config.js",
            "src/**/*.{js,ts,vue}",
            "public/**/*.js",
            "vite.config.ts",
            "tests/**/*.mjs",
        ],
        plugins: {
            "@stylistic": stylistic,
        },
        rules: {
            "@stylistic/quotes": ["error", "double", { avoidEscape: true }],
            "@stylistic/semi": ["error", "always"],
        },
    },
    {
        files: ["src/**/*.{js,ts}", "public/**/*.js", "vite.config.ts", "tests/**/*.mjs"],
        rules: {
            "@stylistic/indent": ["error", 4, { SwitchCase: 1 }],
        },
    },
    {
        files: ["src/**/*.vue"],
        languageOptions: {
            parserOptions: {
                parser: tseslint.parser,
            },
        },
        rules: {
            "vue/html-indent": ["error", 4],
            "vue/html-quotes": ["error", "double"],
            "vue/script-indent": ["error", 4, { baseIndent: 1, switchCase: 1 }],
            "vue/singleline-html-element-content-newline": ["warn", {
                ignores: [
                    "pre", "textarea", "RouterLink",
                    "a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "dfn", "em", "i",
                    "kbd", "label", "mark", "q", "s", "samp", "small", "span", "strong",
                    "sub", "sup", "time", "u", "var",
                ],
            }],
        },
    },
);
