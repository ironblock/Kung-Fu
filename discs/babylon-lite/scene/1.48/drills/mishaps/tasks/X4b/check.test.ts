import { makePage } from "./helpers";
import { addToScene, registerScene } from "@babylonjs/lite";
import { describe, expect, it } from "vitest";
// @ts-ignore: it is a plain script
import { costOfEach } from "../src/costs.js";

const COST: Record<string, number> = { rug: 1, vase: 4, sofa: 9 };
const names = Object.keys(COST);

async function measure() {
    const page = await makePage();
    const things = names.map((n) => page.box(n));
    for (const m of things) addToScene(page.scene, m);
    await registerScene(page.scene);
    await page.rest();
    page.frame();
    await page.rest();
    // A frame takes 2 ms, and as much more as the things that it draws cost.
    const time = async (): Promise<number> => {
        const frame = page.frame();
        await page.rest();
        return names.reduce((sum, n) => sum + COST[n]! * page.draws(frame, n).length, 2);
    };
    const found = await costOfEach(page.scene, time);
    return { page, found };
}

describe("X4b what each thing costs", () => {
    it("finds what each thing costs", async () => {
        const { found } = await measure();
        expect([...found.keys()].sort()).toEqual([...names].sort());
        for (const n of names) expect(found.get(n), n).toBeCloseTo(COST[n]!, 6);
    });
    it("leaves every thing drawn as it was", async () => {
        const { page } = await measure();
        page.card.faults.length = 0;
        for (let i = 0; i < 3; i++) {
            const frame = page.frame();
            await page.rest();
            if (i) expect(names.map((n) => page.draws(frame, n).length)).toEqual([1, 1, 1]);
        }
        expect(page.card.faults).toEqual([]);
    });
});
