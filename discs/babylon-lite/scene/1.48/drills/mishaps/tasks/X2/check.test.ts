import { makePage, targets, type Page } from "./helpers";
import { addToScene, registerScene, resizeEngine, whenSceneBuildsComplete } from "@babylonjs/lite";
import { describe, expect, it } from "vitest";
import { makeFeed } from "../src/feed";

async function room() {
    const page = await makePage();
    const subjects = [page.box("door"), page.box("desk")];
    for (const m of subjects) addToScene(page.scene, m);
    const screen = (name: string) => page.box(name, { samplers: ["feed"] });
    const feed = makeFeed(page.engine, page.scene, subjects);
    for (const name of ["one", "two"]) {
        const m = screen(name);
        feed.showOn(m);
        addToScene(page.scene, m);
    }
    await registerScene(page.scene);
    await page.rest();
    page.frame();
    await page.rest();
    return { page, feed, screen };
}

/** What is wrong with each screen in a frame. Empty when each shows this frame's picture, at the canvas's size. */
function wrong(page: Page, frame: any, names: string[], width: number): string[] {
    const passes = frame.passes.filter((p: any) => p.kind === "render");
    return names.flatMap((name) => {
        const draws = page.draws(frame, name);
        if (!draws.length) return [`${name} is not drawn`];
        return draws.flatMap((d) => {
            const shown = d.reads[0];
            if (!shown) return [`${name} shows nothing`];
            if (shown.width !== width) return [`${name} shows a picture ${shown.width} wide, and the canvas is ${width} wide`];
            if (shown.gone) return [`${name} shows a destroyed texture`];
            const into = passes.filter((p: any) => targets(p).includes(shown));
            const drawn = new Set(into.flatMap((p: any) => p.draws.map((x: any) => x.pipe.label)));
            const order = frame.passes.indexOf(into[0]) < frame.passes.indexOf(d.pass);
            return [...drawn].sort().join() === "desk-pipeline,door-pipeline" && order ? [] : [`${name} shows a texture that this frame drew with: ${[...drawn].join() || "nothing"}`];
        });
    });
}

const resize = (page: Page, width: number) => {
    page.canvas.clientWidth = width;
    resizeEngine(page.engine);
};

describe("X2 security monitors", () => {
    it("shows the live picture on each screen", async () => {
        const { page } = await room();
        expect(wrong(page, page.frame(), ["one", "two"], 800)).toEqual([]);
        expect(page.card.faults).toEqual([]);
    });
    it("shows it in the first frame after a resize", async () => {
        const { page } = await room();
        for (const width of [1000, 640]) {
            resize(page, width);
            expect(wrong(page, page.frame(), ["one", "two"], width)).toEqual([]);
            await page.rest();
        }
    });
    it("shows it in the later frames after a resize", async () => {
        const { page } = await room();
        resize(page, 1000);
        for (let i = 0; i < 3; i++) {
            page.frame();
            await page.rest();
        }
        expect(wrong(page, page.frame(), ["one", "two"], 1000)).toEqual([]);
    });
    it("shows it on a screen that is hung while the app runs, also after a resize", async () => {
        const { page, feed, screen } = await room();
        const late = screen("late");
        feed.showOn(late);
        addToScene(page.scene, late);
        await whenSceneBuildsComplete(page.scene);
        await page.rest();
        page.frame();
        await page.rest();
        expect(wrong(page, page.frame(), ["one", "two", "late"], 800)).toEqual([]);
        resize(page, 1200);
        expect(wrong(page, page.frame(), ["one", "two", "late"], 1200)).toEqual([]);
    });
});
