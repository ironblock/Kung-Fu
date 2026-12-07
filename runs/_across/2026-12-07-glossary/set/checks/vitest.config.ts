import { defineConfig } from "vitest/config";

// The grader's config: the hidden checks, and nothing of a library. A check reads one file the subject wrote.
export default defineConfig({
    test: {
        environment: "node",
        include: ["checks/**/*.test.ts"],
    },
});
