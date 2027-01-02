import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: any) => void;

class FakeCanvas {
    listeners = new Map<string, Set<Listener>>();
    tabIndex = -1;
    attrs = new Set<string>();
    addEventListener(type: string, fn: Listener) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
    }
    removeEventListener(type: string, fn: Listener) {
        this.listeners.get(type)?.delete(fn);
    }
    hasAttribute(name: string) {
        return this.attrs.has(name);
    }
    setPointerCapture() {}
    releasePointerCapture() {}
    count() {
        let n = 0;
        for (const s of this.listeners.values()) n += s.size;
        return n;
    }
    dispatch(type: string, e: object) {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(e);
    }
}

function makeScene() {
    const beforeRender: Array<(d: number) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const tick = (ms = 16) => {
        for (const cb of [...beforeRender]) cb(ms);
    };
    return { scene, beforeRender, tick };
}

function makeCamera(): FreeCamera {
    return createFreeCamera({ x: 0, y: 0, z: 0 } as any, { x: 0, y: 0, z: 1 } as any);
}

/** Yaw/pitch are internal to the camera object; read them for assertions only. */
function angles(cam: FreeCamera): { yaw: number; pitch: number } {
    const c = cam as unknown as { _yaw: number; _pitch: number };
    return { yaw: c._yaw, pitch: c._pitch };
}

/** Run a key-hold then release and coast to rest; return how far the camera moved. */
function moveWithKey(
    attach: (cam: FreeCamera, canvas: any, scene: SceneContext) => () => void,
    code: string,
    holdFrames: number,
) {
    const cam = makeCamera();
    const canvas = new FakeCanvas();
    const { scene, tick } = makeScene();
    const detach = attach(cam, canvas as any, scene);
    const start = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
    canvas.dispatch("keydown", { code });
    for (let i = 0; i < holdFrames; i++) tick();
    canvas.dispatch("keyup", { code });
    // Coast for a long time so the inertia tail settles.
    for (let i = 0; i < 2000; i++) tick();
    const moved = {
        x: cam.position.x - start.x,
        y: cam.position.y - start.y,
        z: cam.position.z - start.z,
    };
    detach();
    return moved;
}

/** Same as moveWithKey, but sample displacement while held (before release). */
function heldDisplacement(
    attach: (cam: FreeCamera, canvas: any, scene: SceneContext) => () => void,
    code: string,
    frames: number,
) {
    const cam = makeCamera();
    const canvas = new FakeCanvas();
    const { scene, tick } = makeScene();
    const detach = attach(cam, canvas as any, scene);
    canvas.dispatch("keydown", { code });
    const start = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
    for (let i = 0; i < frames; i++) tick();
    const moved = {
        x: cam.position.x - start.x,
        y: cam.position.y - start.y,
        z: cam.position.z - start.z,
    };
    canvas.dispatch("keyup", { code });
    detach();
    return moved;
}

const libraryDefault = (cam: FreeCamera, canvas: any, scene: SceneContext) =>
    attachFreeControl(cam, canvas, scene);
const bigWorld = (cam: FreeCamera, canvas: any, scene: SceneContext) =>
    attachBigWorldFly(cam, canvas, scene);

describe("attachBigWorldFly", () => {
    const codes = [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Space",
        "PageUp",
        "ShiftLeft",
        "ShiftRight",
        "PageDown",
    ];

    for (const code of codes) {
        it(`moves 20x as far while ${code} is held`, () => {
            const base = heldDisplacement(libraryDefault, code, 30);
            const fast = heldDisplacement(bigWorld, code, 30);
            const mag = (v: { x: number; y: number; z: number }) =>
                Math.hypot(v.x, v.y, v.z);
            expect(mag(base)).toBeGreaterThan(0);
            expect(mag(fast) / mag(base)).toBeCloseTo(20, 6);
        });
    }

    it("coasting after a tap keeps the same shape as the library's default", () => {
        const base = moveWithKey(libraryDefault, "KeyW", 5);
        const fast = moveWithKey(bigWorld, "KeyW", 5);
        const mag = (v: { x: number; y: number; z: number }) =>
            Math.hypot(v.x, v.y, v.z);
        // The library's absolute rest threshold means the coast tail is not exactly 20x.
        expect(mag(fast) / mag(base)).toBeGreaterThan(19);
        expect(mag(fast) / mag(base)).toBeLessThan(22);
    });

    it("mouse drag turns the camera by the same total amount as the default", () => {
        const drag = (attach: typeof libraryDefault) => {
            const cam = makeCamera();
            const canvas = new FakeCanvas();
            const { scene, tick } = makeScene();
            const detach = attach(cam, canvas as any, scene);
            const a0 = angles(cam);
            canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
            canvas.dispatch("pointermove", { pointerId: 1, clientX: 180, clientY: 60 });
            canvas.dispatch("pointerup", { pointerId: 1 });
            for (let i = 0; i < 2000; i++) tick();
            const a1 = angles(cam);
            const out = { dYaw: a1.yaw - a0.yaw, dPitch: a1.pitch - a0.pitch };
            detach();
            return out;
        };
        const base = drag(libraryDefault);
        const fast = drag(bigWorld);
        expect(fast.dYaw).toBeCloseTo(base.dYaw, 12);
        expect(fast.dPitch).toBeCloseTo(base.dPitch, 12);
        expect(Math.abs(base.dYaw)).toBeGreaterThan(0);
    });

    it("cleanup removes canvas listeners and the per-frame hook", () => {
        const cam = makeCamera();
        const canvas = new FakeCanvas();
        const { scene, beforeRender } = makeScene();
        const before = canvas.count();
        const detach = attachBigWorldFly(cam, canvas as any, scene);
        expect(canvas.count()).toBeGreaterThan(before);
        expect(beforeRender.length).toBe(1);
        detach();
        expect(canvas.count()).toBe(before);
        expect(beforeRender.length).toBe(0);
    });
});
