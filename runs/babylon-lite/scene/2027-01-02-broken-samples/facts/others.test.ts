// Runs each fact of others.toml on the published package. Copied beside the set's helpers by `trial.py facts`.
import { makePage } from "./helpers";
import * as L from "@babylonjs/lite";
import { expect, it } from "vitest";
/* eslint-disable @typescript-eslint/no-explicit-any */
const people = (n: number) => { const a = new Float32Array(n * 16); for (let i = 0; i < n; i++) a.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, i + 1, 0, 0, 1], i * 16); return a; };
const near = (m: any) => [...m].slice(12, 15).map((v: number) => Math.round(v * 1000) / 1000);

async function shadowPasses(register: (s: L.SceneContext) => Promise<unknown>) {
    const page = await makePage();
    const sun = L.createDirectionalLight([0.4, -1, 0.2], 1);
    L.addToScene(page.scene, sun);
    const box = page.box("box");
    L.addToScene(page.scene, box);
    const sg = L.createCsmDirectionalShadowGenerator(page.engine, sun, { mapSize: 64, numCascades: 9 });
    sun.shadowGenerator = sg;
    L.setShadowTaskCasterMeshes(sg, [box]);
    await register(page.scene);
    for (let i = 0; i < 4; i++) { await page.rest(); page.frame(); }
    const layers = new Set(page.card.frames.flatMap((f: any) => f.passes).filter((p: any) => p.kind === "render" && ![...(p.desc.colorAttachments ?? [])].length).map((p: any) => p.desc.depthStencilAttachment.view.desc?.baseArrayLayer ?? 0));
    return layers.size;
}
it("n03, n26", async () => {
    expect(await shadowPasses(L.registerScene)).toBe(0);
    expect(await shadowPasses(L.registerSceneWithShadowSupport)).toBe(4);
});
it("n05, n06, n04", async () => {
    const { scene, box } = await makePage();
    const holder = L.createTransformNode("holder"), child = box("child"), other = box("other");
    (holder.children as any[]).push(child);
    L.addToScene(scene, holder);
    expect([scene.meshes.includes(child), child.parent === holder]).toEqual([true, true]);
    L.removeFromScene(scene, holder);
    expect([scene.meshes.includes(child), child.parent, holder.children.length]).toEqual([false, null, 1]);
    const p = L.createTransformNode("p");
    p.position.x = 5;
    other.position.x = 1;
    (other as any).parent = p;
    expect([p.children.includes(other), other.position.x, near(other.worldMatrix)[0]]).toEqual([false, 1, 6]);
    const third = box("third");
    third.position.x = 1;
    L.setParent(third, p);
    expect([p.children.includes(third), near(third.worldMatrix)[0]]).toEqual([true, 1]);
});
it("n12, n13", async () => {
    const page = await makePage();
    const order: number[] = [];
    for (const i of [1, 2, 3]) L.onBeforeRender(page.scene, () => void order.push(i));
    const camera = L.createFreeCamera({ x: 0, y: 0, z: -9 }, { x: 0, y: 0, z: 0 });
    L.addToScene(page.scene, camera);
    expect(page.scene.camera).toBe(camera);
    await L.registerScene(page.scene);
    page.frame();
    expect(order.slice(0, 3)).toEqual([3, 2, 1]);
    L.removeFromScene(page.scene, camera);
    expect(page.scene.camera).toBe(null);
});
it("n14, n15", async () => {
    const { box } = await makePage();
    const a = box("a"), p = L.createTransformNode("p");
    L.setParent(a, p);
    p.position.x = 3;
    expect(near(a.worldMatrix)[0]).toBe(3);
    a.rotation.y = 1;
    expect(a.rotationQuaternion.y).toBeCloseTo(Math.sin(0.5), 5);
    a.rotationQuaternion.set(0, Math.sin(0.25), 0, Math.cos(0.25));
    expect(a.rotation.y).toBeCloseTo(0.5, 5);
});
it("n17, n18, n21", async () => {
    const { box } = await makePage();
    const a = box("a"), all = people(3);
    L.setThinInstances(a, all, 3);
    expect((a.thinInstances as any).matrices).toBe(all);
    expect(() => L.setThinInstanceColor(a, 0, 1, 1, 1, 1)).toThrow();
    const colors = new Float32Array([1, 0, 0, 1, 2, 0, 0, 1, 3, 0, 0, 1]);
    L.setThinInstanceColors(a, colors);
    L.removeThinInstance(a, 0);
    expect([a.thinInstances!.count, all[12], colors[0]]).toEqual([2, 3, 1]);
});
it("n28, n29, n32", async () => {
    const page = await makePage();
    for (const [make, name] of [[() => L.createBox(page.engine, 1), "box"], [() => L.createSphere(page.engine), "sphere"]] as const) {
        const m = make();
        expect([m.name, m.material ?? null]).toEqual([name, null]);
    }
    const a = page.box("a"), b = L.cloneTransformNode(a as any) as any;
    expect([b.name, page.scene.meshes.includes(b)]).toEqual(["a_clone", false]);
    const bare = L.createBox(page.engine, 1);
    L.addToScene(page.scene, bare);
    L.addToScene(page.scene, page.box("z"));
    await L.registerScene(page.scene);
    page.frame();
    expect(page.scene.meshes.includes(bare)).toBe(true);
    const before = page.draws(page.frame(), "late").length;
    bare.material = page.box("late").material;
    for (let i = 0; i < 4; i++) { page.frame(); await page.rest(); }
    expect([before, page.draws(page.frame(), "late").length]).toEqual([0, 1]);
});
