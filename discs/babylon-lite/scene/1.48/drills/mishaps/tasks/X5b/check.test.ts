import { makePage, targets, type Page } from "./helpers";
import { addToScene, createCsmDirectionalShadowGenerator, createDirectionalLight, registerSceneWithShadowSupport, setShadowTaskCasterMeshes } from "@babylonjs/lite";
import { describe, expect, it } from "vitest";
import { makeBooth } from "../src/booth";

const CASCADES = 2;

/** For each part of the shadow map, the buffers of positions in the last pass that drew it. */
function shadowMaps(frames: any[]): Map<string, Set<any>> {
    const maps = new Map<string, Set<any>>();
    for (const pass of frames.flatMap((f) => f.passes)) {
        const into = pass.desc.depthStencilAttachment?.view;
        if ([...(pass.desc.colorAttachments ?? [])].length || !into) continue;
        maps.set(`${into.desc?.baseArrayLayer ?? 0}`, new Set(pass.draws.map((d: any) => d.vertex[0])));
    }
    return maps;
}

/** What the picture shows of a product: itself, and how many parts of the shadow map hold it. */
function shows(page: Page, name: string) {
    const draws = page.draws(page.card.frames.at(-1), name).filter((d) => targets(d.pass).some((t) => t.label === "canvas"));
    const maps = [...shadowMaps(page.card.frames).values()];
    return { itself: draws.length === 1, "in the shadow maps": draws.length ? maps.filter((m) => m.has(draws[0].vertex[0])).length : 0 };
}

async function shoot(products: string[]) {
    const page = await makePage();
    const sun = createDirectionalLight([0.4, -1, 0.2], 1);
    addToScene(page.scene, sun);
    const pillar = page.box("pillar");
    addToScene(page.scene, pillar);
    const shadows = createCsmDirectionalShadowGenerator(page.engine, sun, { mapSize: 1024, numCascades: CASCADES });
    sun.shadowGenerator = shadows;
    setShadowTaskCasterMeshes(shadows, [pillar]);
    await registerSceneWithShadowSupport(page.scene);
    for (let i = 0; i < 4; i++) {
        await page.rest();
        page.frame();
    }
    expect(shows(page, "pillar"), "the set is ready before the booth is made").toEqual({ itself: true, "in the shadow maps": CASCADES });
    const camera = page.scene.camera as any;
    const where = () => JSON.stringify([camera.position.x, camera.position.y, camera.position.z, camera.target.x, camera.target.y, camera.target.z, sun.direction.x, sun.direction.y, sun.direction.z]);
    const before = where();
    const booth = makeBooth(page.engine, page.scene, shadows, [pillar]);
    const pictures = [];
    for (const name of products) {
        await booth.photograph(page.box(name));
        pictures.push(Object.fromEntries(["pillar", ...products.slice(0, pictures.length + 1)].map((n) => [n, shows(page, n)])));
    }
    return { pictures, moved: where() !== before, faults: page.card.faults };
}

const whole = { itself: true, "in the shadow maps": CASCADES };

describe("X5b a photo booth for products", () => {
    it("shows the product together with its shadow", async () => {
        const { pictures, moved, faults } = await shoot(["hat"]);
        expect(pictures).toEqual([{ pillar: whole, hat: whole }]);
        expect(moved).toBe(false);
        expect(faults).toEqual([]);
    });
    it("shows the next product too, with the first one still there", async () => {
        const { pictures, moved } = await shoot(["hat", "chair"]);
        expect(pictures[1]).toEqual({ pillar: whole, hat: whole, chair: whole });
        expect(moved).toBe(false);
    });
});
