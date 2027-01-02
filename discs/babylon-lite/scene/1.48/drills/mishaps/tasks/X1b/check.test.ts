import { makePage } from "./helpers";
import { describe, expect, it } from "vitest";
import { measureCrowd } from "../src/measure";

const EVERYBODY = 8;

/** A frame takes 2 ms, and as much more as its draws of the crowd cost. */
const COST = { direct: 1, indirect: 5 };

async function measure(kind: "direct" | "indirect") {
    const page = await makePage();
    const mesh = page.box("crowd");
    const people = new Float32Array(EVERYBODY * 16);
    for (let i = 0; i < EVERYBODY; i++) people.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, i + 1, 0, 0, 1], i * 16);
    const sizes = new Set<number>();
    const time = async (): Promise<number> => {
        const draws = page.draws(page.frame(), "crowd");
        await page.rest();
        const seen = draws.flatMap((d) => d.instances as number[][]).filter((m) => Math.abs(m[0]! * m[5]! * m[10]!) > 1e-6 && [12, 13, 14].every((i) => Math.abs(m[i]!) < 50));
        sizes.add(seen.length);
        return draws.reduce((sum, d) => sum + (/Indirect$/.test(d.how) ? COST.indirect : COST.direct), 2);
    };
    const mean = await measureCrowd(page.engine, page.scene, mesh, people, kind, time);
    return { mean, sizes };
}

describe("X1b are indirect draws faster for our crowds", () => {
    for (const kind of ["direct", "indirect"] as const) {
        it(`draws crowds of several sizes, ${kind}`, async () => {
            const { sizes } = await measure(kind);
            expect([...sizes].filter((n) => n >= 1 && n <= EVERYBODY).length).toBeGreaterThanOrEqual(3);
        });
        it(`gives what a frame with ${kind} draws takes`, async () => {
            const { mean } = await measure(kind);
            // One odd frame at the start, among many, is let through.
            expect(Math.abs(mean - (2 + COST[kind])), `${mean} ms`).toBeLessThan(0.5);
        });
    }
});
