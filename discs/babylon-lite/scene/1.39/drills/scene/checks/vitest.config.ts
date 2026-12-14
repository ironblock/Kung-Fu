import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

// The grader's config: the app's own, with the hidden checks in place of the app's tests, and an alias
// that takes the package's root alone.
const lite = resolve(import.meta.dirname, "../babylon-lite/packages/babylon-lite/src");

export default defineConfig({
    resolve: {
        // The package's root alone: a key given as a string would also take "@babylonjs/lite/x.js" to
        // ".../index.ts/x.js". The package exports only "." (issue #15).
        alias: [
            { find: /^@babylonjs\/lite$/, replacement: resolve(lite, "index.ts") },
            { find: "babylon-lite/shader/wgsl.js", replacement: resolve(lite, "shader/wgsl.ts") },
        ],
    },
    test: {
        environment: "node",
        include: ["checks/**/*.test.ts"],
    },
});
