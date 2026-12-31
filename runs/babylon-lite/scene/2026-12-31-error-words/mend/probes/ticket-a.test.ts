// ticket-a: hide a mesh for a while. removeFromScene retires a mesh for good; setMeshVisible hides it.
import { makeGpuScene } from "./scene-helpers";
import { describe, expect, it } from "vitest";
import { addToScene, createBox, createDefaultCamera, createSceneContext, createStandardMaterial, removeFromScene, setMeshVisible, waitForGpuResourceRetirements } from "@babylonjs/lite";

// How a call ended. A TypeError is a fault in a program, and not the error that the recipe names.
function ended(call: () => unknown): string {
    try {
        call();
        return "returned";
    } catch (e) {
        return e instanceof Error && !(e instanceof TypeError) ? "Error" : String(e);
    }
}

function boxIn(engine: Parameters<typeof createBox>[0], x = 0) {
    const box = createBox(engine, 1);
    box.material = createStandardMaterial();
    box.position.set(x, 0, 0);
    return box;
}

describe("r04 hide instead of remove", () => {
    it("setMeshVisible(mesh, false) keeps the mesh in the scene, flags it and its children, and re-showing works", async () => {
        const { engine, scene } = makeGpuScene();
        const box = boxIn(engine);
        const child = boxIn(engine);
        box.children.push(child);
        addToScene(scene, box);
        setMeshVisible(box, false);
        expect(scene.meshes).toContain(box);
        expect(box.visible).toBe(false);
        expect(child.visible).toBe(false);
        await waitForGpuResourceRetirements(engine);
        setMeshVisible(box, true);
        expect(box.visible).toBe(true);
        expect(child.visible).toBe(true);
    });

    it("a hidden mesh is left out of createDefaultCamera's framing", () => {
        const { engine, scene } = makeGpuScene();
        const a = boxIn(engine, 0);
        const far = boxIn(engine, 100);
        addToScene(scene, a);
        addToScene(scene, far);
        setMeshVisible(far, false);
        const cam = createDefaultCamera(scene);
        expect(cam.target.x).toBeCloseTo(0);
    });

    it("writing mesh.visible directly does not reach the children", () => {
        const { engine, scene } = makeGpuScene();
        const box = boxIn(engine);
        const child = boxIn(engine);
        box.children.push(child);
        addToScene(scene, box);
        (box as { visible?: boolean }).visible = false;
        expect(child.visible).not.toBe(false);
    });

    it("without it (removeFromScene instead): children go too, and after the next frame the mesh cannot be added back", async () => {
        const { engine, scene } = makeGpuScene();
        const box = boxIn(engine);
        const child = boxIn(engine);
        box.children.push(child);
        addToScene(scene, box);
        expect(scene.meshes).toEqual([box, child]);
        removeFromScene(scene, box);
        expect(scene.meshes).toEqual([]);
        expect(child.parent).toBeNull();
        await waitForGpuResourceRetirements(engine);
        expect(ended(() => addToScene(scene, box))).toBe("Error");
        expect(ended(() => addToScene(scene, child))).toBe("Error");
    });

    it("added back before that frame, the mesh is taken", () => {
        const { engine, scene } = makeGpuScene();
        const box = boxIn(engine);
        addToScene(scene, box);
        removeFromScene(scene, box);
        expect(ended(() => addToScene(scene, box))).toBe("returned");
    });

    it("a mesh held by a second scene is not retired when one scene drops it", async () => {
        const { engine, scene } = makeGpuScene();
        const other = createSceneContext(engine, { defaultRenderTask: false });
        const box = boxIn(engine);
        addToScene(scene, box);
        addToScene(other, box);
        removeFromScene(scene, box);
        await waitForGpuResourceRetirements(engine);
        expect(ended(() => addToScene(scene, box))).toBe("returned");
    });
});
