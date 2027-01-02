import { makePage } from "./helpers";
import { addToScene, registerScene } from "@babylonjs/lite";
import { describe, expect, it } from "vitest";
import { makeCrowd } from "../src/crowd";

const EVERYBODY = 8;

/** Person i stands at x = i + 1. */
function everybody(): Float32Array {
    const people = new Float32Array(EVERYBODY * 16);
    for (let i = 0; i < EVERYBODY; i++) people.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, i + 1, 0, 0, 1], i * 16);
    return people;
}

/** Who is seen where they should stand, by the bytes that the draw read. Anyone with no size, or far away, is not. */
function seen(draws: any[]): number[] {
    return draws.flatMap((d) => d.instances as number[][])
        .filter((m) => Math.abs(m[0]! * m[5]! * m[10]!) > 1e-6 && Math.abs(m[13]!) < 50 && Math.abs(m[14]!) < 50 && Math.abs(m[12]!) < 50)
        .map((m) => m[12]!).sort((a, b) => a - b);
}

async function run(kind: "direct" | "indirect") {
    const page = await makePage();
    const mesh = page.box(kind);
    const crowd = makeCrowd(mesh, everybody(), kind);
    addToScene(page.scene, mesh);
    await registerScene(page.scene);
    await page.rest();
    page.frame();
    const frames = [];
    for (const n of [5, 8, 2, 7, 1, 8]) {
        crowd.setCount(n);
        for (const draws of [page.draws(page.frame(), kind), page.draws(page.frame(), kind)]) frames.push({ n, draws });
        await page.rest();
    }
    return frames;
}

describe("X1 two crowds to compare", () => {
    for (const kind of ["direct", "indirect"] as const) {
        it(`shows exactly the first n people, ${kind}`, async () => {
            for (const { n, draws } of await run(kind)) expect(seen(draws)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
        });
        it(`draws the ${kind} crowd with ${kind} draw calls in every frame`, async () => {
            for (const { n, draws } of await run(kind)) {
                expect(draws.length, `draws with ${n} people`).toBe(1);
                expect(/Indirect$/.test(draws[0].how) ? "indirect" : "direct", `with ${n} people`).toBe(kind);
            }
        });
    }
});
