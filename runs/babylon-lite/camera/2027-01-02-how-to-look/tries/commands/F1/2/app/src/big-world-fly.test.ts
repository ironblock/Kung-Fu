import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

class FakeCanvas extends EventTarget {
    tabIndex = -1;
    hasAttribute(_name: string): boolean {
        return false;
    }
    setPointerCapture(_id: number): void {}
    releasePointerCapture(_id: number): void {}
}

function makeScene(): SceneContext {
    return { _beforeRender: [] as Array<(deltaMs: number) => void> } as unknown as SceneContext;
}

function makeCamera(): FreeCamera {
    return createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
}

function runFrames(scene: SceneContext, count: number): void {
    const hooks = (scene as unknown as { _beforeRender: Array<(deltaMs: number) => void> })._beforeRender;
    for (let i = 0; i < count; i++) {
        for (const hook of hooks) hook(16);
    }
}

function snapshot(cam: FreeCamera): { x: number; y: number; z: number } {
    return { x: cam.position.x, y: cam.position.y, z: cam.position.z };
}

function delta(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function key(canvas: FakeCanvas, type: "keydown" | "keyup", code: string): void {
    canvas.dispatchEvent(Object.assign(new Event(type), { code }));
}

function pointer(canvas: FakeCanvas, type: string, x: number, y: number): void {
    canvas.dispatchEvent(Object.assign(new Event(type), { button: 0, pointerId: 1, clientX: x, clientY: y }));
}

describe("attachBigWorldFly", () => {
    it("moves 20x the library's per-frame displacement while a key is held", () => {
        const baseCam = makeCamera();
        const baseScene = makeScene();
        const baseCanvas = new FakeCanvas();
        attachFreeControl(baseCam, baseCanvas as unknown as HTMLCanvasElement, baseScene);

        const flyCam = makeCamera();
        const flyScene = makeScene();
        const flyCanvas = new FakeCanvas();
        attachBigWorldFly(flyCam, flyCanvas as unknown as HTMLCanvasElement, flyScene);

        key(baseCanvas, "keydown", "KeyW");
        key(flyCanvas, "keydown", "KeyW");

        for (let frame = 0; frame < 60; frame++) {
            if (frame === 30) {
                key(baseCanvas, "keyup", "KeyW");
                key(flyCanvas, "keyup", "KeyW");
            }
            const bBefore = snapshot(baseCam);
            const fBefore = snapshot(flyCam);
            runFrames(baseScene, 1);
            runFrames(flyScene, 1);
            const bd = delta(snapshot(baseCam), bBefore);
            const fd = delta(snapshot(flyCam), fBefore);
            expect(fd.x).toBeCloseTo(20 * bd.x, 9);
            expect(fd.y).toBeCloseTo(20 * bd.y, 9);
            expect(fd.z).toBeCloseTo(20 * bd.z, 9);
        }
        expect(Math.abs(flyCam.position.z)).toBeGreaterThan(0);
    });

    it("leaves mouse look identical to the library's", () => {
        const baseCam = makeCamera();
        const baseScene = makeScene();
        const baseCanvas = new FakeCanvas();
        attachFreeControl(baseCam, baseCanvas as unknown as HTMLCanvasElement, baseScene);

        const flyCam = makeCamera();
        const flyScene = makeScene();
        const flyCanvas = new FakeCanvas();
        attachBigWorldFly(flyCam, flyCanvas as unknown as HTMLCanvasElement, flyScene);

        for (const [canvas, scene] of [
            [baseCanvas, baseScene],
            [flyCanvas, flyScene],
        ] as const) {
            pointer(canvas, "pointerdown", 0, 0);
            pointer(canvas, "pointermove", 120, 45);
            pointer(canvas, "pointermove", 200, 10);
            pointer(canvas, "pointerup", 200, 10);
            runFrames(scene, 300);
        }

        expect(flyCam.target.x).toBe(baseCam.target.x);
        expect(flyCam.target.y).toBe(baseCam.target.y);
        expect(flyCam.target.z).toBe(baseCam.target.z);
    });

    it("cleanup removes the per-frame hooks and canvas listeners", () => {
        const cam = makeCamera();
        const scene = makeScene();
        const canvas = new FakeCanvas();
        const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);

        detach();
        detach();
        expect((scene as unknown as { _beforeRender: unknown[] })._beforeRender.length).toBe(0);

        key(canvas, "keydown", "KeyW");
        runFrames(scene, 10);
        expect(cam.position.z).toBe(0);
    });
});
