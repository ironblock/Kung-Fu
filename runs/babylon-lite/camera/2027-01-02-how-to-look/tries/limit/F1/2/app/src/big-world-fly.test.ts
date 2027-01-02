import { describe, expect, it } from "vitest";
import { attachConfigurableFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

class FakeCanvas extends EventTarget {
    tabIndex = -1;
    hasAttribute(name: string): boolean {
        return name === "tabindex" ? this.tabIndex !== -1 : false;
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
}

function makeScene(): { scene: SceneContext; beforeRender: ((ms: number) => void)[] } {
    const beforeRender: ((ms: number) => void)[] = [];
    return { scene: { _beforeRender: beforeRender } as unknown as SceneContext, beforeRender };
}

function makeCamera(): FreeCamera {
    return createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
}

function key(canvas: FakeCanvas, type: "keydown" | "keyup", code: string): void {
    canvas.dispatchEvent(Object.assign(new Event(type), { code }));
}

function pointer(canvas: FakeCanvas, type: string, clientX: number, clientY: number): void {
    canvas.dispatchEvent(Object.assign(new Event(type), { clientX, clientY, button: 0, pointerId: 1 }));
}

function runFrames(beforeRender: ((ms: number) => void)[], frames: number, dtMs = 16): void {
    for (let i = 0; i < frames; i++) for (const cb of [...beforeRender]) cb(dtMs);
}

function distance(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe("attachBigWorldFly", () => {
    const movementCases: [string, number[]][] = [
        ["KeyW", [0, 0, 1]],
        ["ArrowUp", [0, 0, 1]],
        ["KeyA", [-1, 0, 0]],
        ["KeyD", [1, 0, 0]],
        ["KeyS", [0, 0, -1]],
        ["Space", [0, 1, 0]],
        ["ShiftLeft", [0, -1, 0]],
    ];

    for (const [code] of movementCases) {
        it(`moves 20x the default distance while ${code} is held`, () => {
            const canvasDefault = new FakeCanvas();
            const canvasFast = new FakeCanvas();
            const defaultScene = makeScene();
            const fastScene = makeScene();
            const camDefault = makeCamera();
            const camFast = makeCamera();

            const detachDefault = attachConfigurableFreeControl(camDefault, canvasDefault as unknown as HTMLCanvasElement, defaultScene.scene);
            const detachFast = attachBigWorldFly(camFast, canvasFast as unknown as HTMLCanvasElement, fastScene.scene);

            key(canvasDefault, "keydown", code);
            key(canvasFast, "keydown", code);
            runFrames(defaultScene.beforeRender, 30);
            runFrames(fastScene.beforeRender, 30);
            const start = { x: 0, y: 0, z: 0 };
            const defaultHeld = distance(camDefault.position, start);
            const fastHeld = distance(camFast.position, start);
            expect(defaultHeld).toBeGreaterThan(0);
            expect(fastHeld / defaultHeld).toBeCloseTo(20, 6);

            key(canvasDefault, "keyup", code);
            key(canvasFast, "keyup", code);
            runFrames(defaultScene.beforeRender, 400);
            runFrames(fastScene.beforeRender, 400);
            const settledRatio = distance(camFast.position, start) / distance(camDefault.position, start);
            expect(Math.abs(settledRatio - 20) / 20).toBeLessThan(0.01);

            detachDefault();
            detachFast();
        });
    }

    it("leaves mouse look identical to the default controls", () => {
        const canvasDefault = new FakeCanvas();
        const canvasFast = new FakeCanvas();
        const defaultScene = makeScene();
        const fastScene = makeScene();
        const camDefault = makeCamera();
        const camFast = makeCamera();

        const detachDefault = attachConfigurableFreeControl(camDefault, canvasDefault as unknown as HTMLCanvasElement, defaultScene.scene);
        const detachFast = attachBigWorldFly(camFast, canvasFast as unknown as HTMLCanvasElement, fastScene.scene);

        for (const [canvas, beforeRender, cam] of [
            [canvasDefault, defaultScene.beforeRender, camDefault],
            [canvasFast, fastScene.beforeRender, camFast],
        ] as const) {
            pointer(canvas, "pointerdown", 100, 100);
            pointer(canvas, "pointermove", 160, 130);
            pointer(canvas, "pointermove", 220, 90);
            pointer(canvas, "pointerup", 220, 90);
            runFrames(beforeRender, 600);
            expect(cam._yaw).not.toBe(0);
        }

        expect(camFast._yaw).toBe(camDefault._yaw);
        expect(camFast._pitch).toBe(camDefault._pitch);

        detachDefault();
        detachFast();
    });

    it("removes its listeners and per-frame hook on cleanup", () => {
        const canvas = new FakeCanvas();
        const { scene, beforeRender } = makeScene();
        const cam = makeCamera();
        const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
        expect(beforeRender.length).toBe(1);

        detach();
        expect(beforeRender.length).toBe(0);

        const [x, y, z] = [cam.position.x, cam.position.y, cam.position.z];
        key(canvas, "keydown", "KeyW");
        runFrames(beforeRender, 10);
        expect([cam.position.x, cam.position.y, cam.position.z]).toEqual([x, y, z]);
        detach();
        expect(beforeRender.length).toBe(0);
    });
});
