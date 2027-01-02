import { describe, it, expect } from "vitest";
import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

function makeCanvas() {
    const target = new EventTarget();
    let listenerCount = 0;
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    (target as any).addEventListener = (t: string, f: any, o?: any) => { listenerCount++; add(t, f, o); };
    (target as any).removeEventListener = (t: string, f: any, o?: any) => { listenerCount--; remove(t, f, o); };
    (target as any).setPointerCapture = () => {};
    (target as any).releasePointerCapture = () => {};
    (target as any).getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
    (target as any).style = {};
    return { canvas: target as unknown as HTMLCanvasElement, count: () => listenerCount };
}

function makeCamera(sens: number): ArcRotateCamera {
    return {
        alpha: 0, beta: 1, radius: 5,
        target: { x: 0, y: 0, z: 0, set() {} } as any,
        fov: 0.8, nearPlane: 0.1, farPlane: 1000,
        inertia: 0.9, panningInertia: 0.9,
        angularSensibility: sens, panningSensibility: 50, wheelPrecision: 3,
        inertialAlphaOffset: 0, inertialBetaOffset: 0, inertialRadiusOffset: 0,
        inertialPanningX: 0, inertialPanningY: 0,
        markLocalDirty() {},
    } as unknown as ArcRotateCamera;
}

function makeScene(): SceneContext {
    return { _beforeRender: [] } as unknown as SceneContext;
}

function pe(type: string, x: number, y: number, button = 0) {
    return Object.assign(new Event(type), { clientX: x, clientY: y, button, pointerId: 1, buttons: 1, preventDefault() {} });
}

function frames(scene: any, n: number) {
    for (let i = 0; i < n; i++) for (const f of [...scene._beforeRender]) f();
}

function drag(canvas: HTMLCanvasElement, dx: number, dy: number) {
    canvas.dispatchEvent(pe("pointerdown", 100, 100));
    canvas.dispatchEvent(pe("pointermove", 100 + dx, 100 + dy));
    canvas.dispatchEvent(pe("pointerup", 100 + dx, 100 + dy));
}

describe("attachFastOrbit", () => {
    it("drag and glide turn twice as far as the library default, wheel unchanged", () => {
        // Baseline: library default controls
        const baseCam = makeCamera(1000);
        const baseScene = makeScene();
        const base = makeCanvas();
        const detachBase = attachControl(baseCam, base.canvas, baseScene);
        drag(base.canvas, 50, 30);
        frames(baseScene, 200);
        const baseAlpha = baseCam.alpha, baseBeta = baseCam.beta;
        base.canvas.dispatchEvent(Object.assign(new Event("wheel"), { deltaY: 100, preventDefault() {} }));
        frames(baseScene, 200);
        const baseRadius = baseCam.radius;
        detachBase();

        // Fast orbit
        const fastCam = makeCamera(1000);
        const fastScene = makeScene();
        const fast = makeCanvas();
        const detachFast = attachFastOrbit(fastCam, fast.canvas, fastScene);
        expect(fastCam.angularSensibility).toBe(500);
        drag(fast.canvas, 50, 30);
        frames(fastScene, 200);
        // glide total: within ~1% of exact 2x (library glide cutoff is absolute)
        expect(Math.abs(fastCam.alpha / baseAlpha / 2 - 1)).toBeLessThan(0.01);
        expect(Math.abs(fastCam.beta / baseBeta / 2 - 1)).toBeLessThan(0.01);
        fast.canvas.dispatchEvent(Object.assign(new Event("wheel"), { deltaY: 100, preventDefault() {} }));
        frames(fastScene, 200);
        expect(fastCam.radius).toBeCloseTo(baseRadius, 9);

        // Cleanup
        detachFast();
        expect(fast.count()).toBe(0);
        expect(fastScene._beforeRender.length).toBe(0);
        expect(fastCam.angularSensibility).toBe(1000);
        detachFast(); // idempotent
        expect(fastCam.angularSensibility).toBe(1000);
    });

    it("keeps an app-set angularSensibility change made while attached", () => {
        const cam = makeCamera(1000);
        const scene = makeScene();
        const c = makeCanvas();
        const detach = attachFastOrbit(cam, c.canvas, scene);
        cam.angularSensibility = 300;
        detach();
        expect(cam.angularSensibility).toBe(300);
        expect(c.count()).toBe(0);
    });
});
