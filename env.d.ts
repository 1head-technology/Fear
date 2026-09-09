/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_BASE_URL?: string;
}

// ECMA-402 v3 accepts decimal strings, which preserve precision that a number would lose.
// TypeScript's bundled libs still type the argument as number | bigint only.
declare namespace Intl {
    interface NumberFormat {
        format(value: string | number | bigint): string;
    }
}
