import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: () => false,
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: any) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
        },
        listenerCount() {
            let n = 0;
            for (const s of listeners.values()) n += s.size;
            return n;
        },
    };
    return canvas;
}

function makeScene() {
    return { _beforeRender: [] as Array<(ms: number) => void> } as unknown as SceneContext & {
        _beforeRender: Array<(ms: number) => void>;
    };
}

function tick(scene: { _beforeRender: Array<(ms: number) => void> }, ms: number, n: number) {
    for (let i = 0; i < n; i++) for (const cb of [...scene._beforeRender]) cb(ms);
}

function makeCamera(): FreeCamera {
    return createFreeCamera({ x: 0, y: 0, z: 0 } as any, { x: 0, y: 0, z: 1 } as any) as FreeCamera;
}

// _yaw/_pitch are internal to the library and not in its typings; the tests read them through this helper.
function yawPitch(c: FreeCamera): { yaw: number; pitch: number } {
    const internal = c as unknown as { _yaw: number; _pitch: number };
    return { yaw: internal._yaw, pitch: internal._pitch };
}

function pos(c: FreeCamera) {
    return { x: c.position.x, y: c.position.y, z: c.position.z };
}

describe("attachBigWorldFly", () => {
    it("moves 20x the library's default distance for held movement keys, including the coast-down", () => {
        const sceneA = makeScene();
        const sceneB = makeScene();
        const canvasA = makeCanvas();
        const canvasB = makeCanvas();
        const camA = makeCamera();
        const camB = makeCamera();

        const detachA = attachFreeControl(camA, canvasA as any, sceneA);
        const detachB = attachBigWorldFly(camB, canvasB as any, sceneB);

        for (const [canvas, code] of [[canvasA, "KeyW"], [canvasB, "KeyW"]] as const) {
            canvas.dispatch("keydown", { code });
        }
        tick(sceneA, 16, 30);
        tick(sceneB, 16, 30);
        const heldA = pos(camA);
        const heldB = pos(camB);
        expect(heldB.z / heldA.z).toBeCloseTo(20, 9);

        // Release and coast to rest: the tail must also be 20x.
        canvasA.dispatch("keyup", { code: "KeyW" });
        canvasB.dispatch("keyup", { code: "KeyW" });
        tick(sceneA, 16, 200);
        tick(sceneB, 16, 200);
        const restA = pos(camA);
        const restB = pos(camB);
        expect(restB.z / restA.z).toBeCloseTo(20, 9);

        detachA();
        detachB();
    });

    it("scales every movement axis, including vertical keys", () => {
        const sceneA = makeScene();
        const sceneB = makeScene();
        const canvasA = makeCanvas();
        const canvasB = makeCanvas();
        const camA = makeCamera();
        const camB = makeCamera();
        attachFreeControl(camA, canvasA as any, sceneA);
        attachBigWorldFly(camB, canvasB as any, sceneB);

        for (const code of ["KeyD", "Space"]) {
            canvasA.dispatch("keydown", { code });
            canvasB.dispatch("keydown", { code });
            tick(sceneA, 16, 10);
            tick(sceneB, 16, 10);
            canvasA.dispatch("keyup", { code });
            canvasB.dispatch("keyup", { code });
            tick(sceneA, 16, 100);
            tick(sceneB, 16, 100);
        }
        const a = pos(camA);
        const b = pos(camB);
        expect(b.x / a.x).toBeCloseTo(20, 9);
        expect(b.y / a.y).toBeCloseTo(20, 9);
    });

    it("keeps mouse look identical to the library's default", () => {
        const sceneA = makeScene();
        const sceneB = makeScene();
        const canvasA = makeCanvas();
        const canvasB = makeCanvas();
        const camA = makeCamera();
        const camB = makeCamera();
        attachFreeControl(camA, canvasA as any, sceneA);
        attachBigWorldFly(camB, canvasB as any, sceneB);

        for (const [canvas, scene] of [[canvasA, sceneA], [canvasB, sceneB]] as const) {
            canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
            canvas.dispatch("pointermove", { pointerId: 1, clientX: 160, clientY: 130 });
            canvas.dispatch("pointermove", { pointerId: 1, clientX: 190, clientY: 90 });
            canvas.dispatch("pointerup", { pointerId: 1, clientX: 190, clientY: 90 });
            tick(scene, 16, 300);
        }
        expect(yawPitch(camB)).toEqual(yawPitch(camA));
        expect(camB.target.x).toBeCloseTo(camA.target.x, 12);
        expect(camB.target.y).toBeCloseTo(camA.target.y, 12);
        expect(camB.target.z).toBeCloseTo(camA.target.z, 12);
        expect(pos(camB)).toEqual(pos(camA));
    });

    it("keeps the view direction while moving", () => {
        const scene = makeScene();
        const canvas = makeCanvas();
        const cam = makeCamera();
        attachBigWorldFly(cam, canvas as any, scene);
        canvas.dispatch("keydown", { code: "KeyW" });
        tick(scene, 16, 30);
        const dirX = cam.target.x - cam.position.x;
        const dirY = cam.target.y - cam.position.y;
        const dirZ = cam.target.z - cam.position.z;
        expect(Math.hypot(dirX, dirY, dirZ)).toBeCloseTo(1, 9);
        const { yaw, pitch } = yawPitch(cam);
        expect(dirX).toBeCloseTo(Math.sin(yaw) * Math.cos(pitch), 9);
        expect(dirZ).toBeCloseTo(Math.cos(yaw) * Math.cos(pitch), 9);
    });

    it("removes every listener and every per-frame hook on cleanup", () => {
        const scene = makeScene();
        const canvas = makeCanvas();
        const cam = makeCamera();
        const cleanup = attachBigWorldFly(cam, canvas as any, scene);
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(3);

        cleanup();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);

        const before = pos(cam);
        canvas.dispatch("keydown", { code: "KeyW" });
        tick(scene, 16, 10);
        expect(pos(cam)).toEqual(before);
    });
});
