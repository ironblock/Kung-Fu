import { describe, expect, it } from "vitest";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough.ts";

type Handler = (e: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: () => false,
        addEventListener(type: string, fn: Handler) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Handler) {
            listeners.get(type)?.delete(fn);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        fire(type: string, e: any) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
        },
        listenerCount() {
            let n = 0;
            for (const set of listeners.values()) n += set.size;
            return n;
        },
    };
    return canvas;
}

function makeScene() {
    const scene = { camera: null, _beforeRender: [] as Array<(ms: number) => void> };
    return scene;
}

function setup() {
    const canvas = makeCanvas();
    const scene = makeScene();
    const walk = createWalkthrough(
        canvas as unknown as HTMLCanvasElement,
        scene as unknown as SceneContext,
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 10 },
    );
    const frame = (ms = 16) => {
        for (const fn of [...scene._beforeRender]) fn(ms);
    };
    return { canvas, scene, walk, frame };
}

function forwardOf(cam: FreeCamera) {
    const x = cam.target.x - cam.position.x;
    const y = cam.target.y - cam.position.y;
    const z = cam.target.z - cam.position.z;
    const len = Math.hypot(x, y, z);
    return { x: x / len, y: y / len, z: z / len };
}

describe("createWalkthrough", () => {
    it("uses the camera as scene.camera at the given eye and target", () => {
        const { scene, walk } = setup();
        expect(scene.camera).toBe(walk.camera);
        expect(walk.camera.position).toMatchObject({ x: 0, y: 0, z: 0 });
        expect(walk.camera.target).toMatchObject({ x: 0, y: 0, z: 10 });
    });

    it("after jumpTo, sets eye and target and W flies toward the new target", () => {
        const { walk, frame, canvas } = setup();
        const eye = { x: 5, y: 2, z: -3 };
        const target = { x: 1, y: 4, z: 7 };
        walk.jumpTo(eye, target);

        expect(walk.camera.position).toMatchObject(eye);
        expect(walk.camera.target).toMatchObject(target);

        canvas.fire("keydown", { code: "KeyW" });
        const before = { ...walk.camera.position };
        frame();
        const moved = {
            x: walk.camera.position.x - before.x,
            y: walk.camera.position.y - before.y,
            z: walk.camera.position.z - before.z,
        };
        const wanted = {
            x: target.x - eye.x,
            y: target.y - eye.y,
            z: target.z - eye.z,
        };
        const wLen = Math.hypot(wanted.x, wanted.y, wanted.z);
        const mLen = Math.hypot(moved.x, moved.y, moved.z);
        expect(mLen).toBeGreaterThan(0);
        // Movement is parallel to the direction from the new eye to the new target.
        const dot = (moved.x * wanted.x + moved.y * wanted.y + moved.z * wanted.z) / (mLen * wLen);
        expect(dot).toBeCloseTo(1, 6);
        // The controls keep the target one unit ahead along the same direction.
        const f = forwardOf(walk.camera);
        expect(f.x).toBeCloseTo(wanted.x / wLen, 6);
        expect(f.y).toBeCloseTo(wanted.y / wLen, 6);
        expect(f.z).toBeCloseTo(wanted.z / wLen, 6);
    });

    it("after jumpTo, a small drag turns the view a little from the new view", () => {
        const { walk, frame, canvas } = setup();
        walk.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const before = forwardOf(walk.camera);

        canvas.fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        canvas.fire("pointermove", { pointerId: 1, clientX: 300, clientY: 100 });
        canvas.fire("pointerup", { pointerId: 1 });
        frame();

        const after = forwardOf(walk.camera);
        const angle = Math.acos(Math.max(-1, Math.min(1, before.x * after.x + before.y * after.y + before.z * after.z)));
        // 200px / angularSensitivity(2000) = 0.1 rad, applied starting from the jumped-to view.
        expect(angle).toBeGreaterThan(0.05);
        expect(angle).toBeLessThan(0.15);
    });

    it("dispose removes canvas listeners and the per-frame hook", () => {
        const { walk, scene, canvas } = setup();
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        walk.dispose();
        walk.dispose();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
