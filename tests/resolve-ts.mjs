import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
            const candidate = new URL(`${specifier}.ts`, context.parentURL);

            if (existsSync(fileURLToPath(candidate))) {
                return { url: candidate.href, shortCircuit: true };
            }

            const index = new URL(`${specifier}/index.ts`, context.parentURL);

            if (existsSync(fileURLToPath(index))) {
                return { url: index.href, shortCircuit: true };
            }
        }

        return nextResolve(specifier, context);
    },
});
