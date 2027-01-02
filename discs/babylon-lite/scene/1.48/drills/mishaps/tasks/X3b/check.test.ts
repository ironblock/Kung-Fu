import { makePage, targets, type Page } from "./helpers";
import { addToScene, registerScene } from "@babylonjs/lite";
import { describe, expect, it } from "vitest";
import { makePreview } from "../src/preview";

const PARTS = ["cup", "plate"];

async function visit() {
    const page = await makePage();
    addToScene(page.scene, page.box("floor"));
    const preview = makePreview(page.engine, page.scene, PARTS.map((n) => page.box(n)));
    await registerScene(page.scene);
    await page.rest();
    for (let i = 0; i < 3; i++) {
        page.frame();
        await page.rest();
    }
    return { page, preview };
}

const compiled = (page: Page): any[] => page.card.compiled.filter((p: any) => PARTS.some((n) => p.label === `${n}-pipeline`));

/** How often a frame draws each part into the preview's texture. */
const drawn = (page: Page, frame: any, texture: any): number[] =>
    PARTS.map((n) => page.draws(frame, n).filter((d) => targets(d.pass).some((t) => t === texture.texture && t.width === 256 && t.height === 256)).length);

/** Open it while the page's loop goes on. */
async function open(page: Page, preview: { show(): Promise<void> }): Promise<void> {
    let done = false;
    const shown = preview.show().then(() => void (done = true));
    for (let i = 0; i < 100 && !done; i++) {
        await new Promise((next) => setTimeout(next, 16));
        if (!done) page.frame();
    }
    expect(done, "the promise of show() has resolved").toBe(true);
    await shown;
}

describe("X3b a preview that few people open", () => {
    it("compiles nothing for a visitor who never opens it", async () => {
        const { page } = await visit();
        expect(compiled(page).map((p) => p.label)).toEqual([]);
    });
    it("draws all the parts into its texture when show() has resolved", async () => {
        const { page, preview } = await visit();
        await open(page, preview);
        expect(drawn(page, page.frame(), preview.texture)).toEqual([1, 1]);
        expect(drawn(page, page.frame(), preview.texture)).toEqual([1, 1]);
    });
    it("lets no frame wait for a compile as it opens", async () => {
        const { page, preview } = await visit();
        const before = compiled(page).length;
        await open(page, preview);
        page.frame();
        await page.rest();
        page.frame();
        const now = compiled(page).slice(before);
        expect(now.filter((p) => p.how === "at once").map((p) => p.label)).toEqual([]);
        expect(drawn(page, page.frame(), preview.texture)).toEqual([1, 1]);
    });
    it("stops drawing them after hide(), and opens again", async () => {
        const { page, preview } = await visit();
        await open(page, preview);
        page.frame();
        preview.hide();
        expect(PARTS.flatMap((n) => page.draws(page.frame(), n))).toEqual([]);
        await open(page, preview);
        expect(drawn(page, page.frame(), preview.texture)).toEqual([1, 1]);
    });
});
