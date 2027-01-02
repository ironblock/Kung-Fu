import { defineConfig } from "vitest/config";

// The grader's config: the hidden checks in place of the app's tests. The library is the published package,
// from the runner's node_modules, as a student has it.
export default defineConfig({
    test: {
        environment: "node",
        include: ["checks/**/*.test.ts"],
    },
});
