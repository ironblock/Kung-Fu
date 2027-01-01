import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (event: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        tabIndex: 0,
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        hasAttribute: () => true,
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, event: object) {
            for (const fn of listeners.get(type) ?? []) fn(event);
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
    const scene = { _beforeRender: [] as Array<(deltaMs: number) => void> };
    const frame = (n: number) => {
        for (let i = 0; i < n; i++) for (const cb of [...scene._beforeRender]) cb(1000 / 60);
    };
    return { scene, frame };
}

function makeCamera(): FreeCamera {
    return createFreeCamera({ x: 100, y: 10, z: -50 }, { x: 100, y: 10, z: 50 });
}

function pose(camera: FreeCamera) {
    // _yaw and _pitch are defined by the library but are not in its public typings.
    const angles = camera as unknown as { _yaw: number; _pitch: number };
    return {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yaw: angles._yaw,
        pitch: angles._pitch,
    };
}

/** Run the same input script through one set of controls and return the final pose. */
function runScript(
    attach: (cam: FreeCamera, canvas: any, scene: any) => () => void,
    script: (canvas: ReturnType<typeof makeCanvas>, frame: (n: number) => void) => void,
) {
    const camera = makeCamera();
    const canvas = makeCanvas();
    const { scene, frame } = makeScene();
    const detach = attach(camera, canvas, scene as unknown as SceneContext);
    script(canvas, frame);
    detach();
    return pose(camera);
}

const libraryAttach = (cam: FreeCamera, canvas: any, scene: any) =>
    attachFreeControl(cam, canvas as unknown as HTMLCanvasElement, scene);
const flyAttach = (cam: FreeCamera, canvas: any, scene: any) =>
    attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);

function holdKeyThenRest(code: string, frames: number) {
    return (canvas: ReturnType<typeof makeCanvas>, frame: (n: number) => void) => {
        canvas.dispatch("keydown", { code });
        frame(frames);
        canvas.dispatch("keyup", { code });
        frame(600);
    };
}

describe("attachBigWorldFly", () => {
    it.each(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowLeft", "Space", "ShiftLeft", "PageUp", "PageDown"])(
        "moves %s exactly 20x the library's travel",
        (code) => {
            const base = runScript(libraryAttach, holdKeyThenRest(code, 90));
            const fast = runScript(flyAttach, holdKeyThenRest(code, 90));
            const dx = base.x - 100;
            const dy = base.y - 10;
            const dz = base.z + 50;
            expect(fast.x - 100).toBeCloseTo(20 * dx, 6);
            expect(fast.y - 10).toBeCloseTo(20 * dy, 6);
            expect(fast.z + 50).toBeCloseTo(20 * dz, 6);
            expect(Math.hypot(dx, dy, dz)).toBeGreaterThan(0);
        },
    );

    it("leaves mouse look identical to the library once the drag has come to rest", () => {
        const drag = (canvas: ReturnType<typeof makeCanvas>, frame: (n: number) => void) => {
            canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 200, clientY: 200 });
            canvas.dispatch("pointermove", { pointerId: 1, clientX: 260, clientY: 230 });
            canvas.dispatch("pointermove", { pointerId: 1, clientX: 300, clientY: 190 });
            canvas.dispatch("pointerup", { pointerId: 1 });
            frame(600);
        };
        const base = runScript(libraryAttach, drag);
        const fast = runScript(flyAttach, drag);
        expect(fast.yaw).toBeCloseTo(base.yaw, 12);
        expect(fast.pitch).toBeCloseTo(base.pitch, 12);
        expect(fast.x).toBeCloseTo(base.x, 9);
        expect(fast.y).toBeCloseTo(base.y, 9);
        expect(fast.z).toBeCloseTo(base.z, 9);
    });

    it("removes its listeners and both per-frame hooks on cleanup", () => {
        const camera = makeCamera();
        const canvas = makeCanvas();
        const { scene, frame } = makeScene();
        const detach = attachBigWorldFly(camera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(3);
        detach();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        // Idempotent: a second call must not throw or disturb anything.
        detach();
        frame(2);
        expect(scene._beforeRender.length).toBe(0);
    });
});
