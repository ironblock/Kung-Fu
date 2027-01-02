import { describe, it, expect } from "vitest";
import { createWalkthrough } from "./walkthrough";

function fakeCanvas(): any {
    const h: Record<string, Array<(e: any) => void>> = {};
    return {
        h,
        addEventListener(t: string, f: (e: any) => void) { (h[t] ??= []).push(f); },
        removeEventListener(t: string, f: (e: any) => void) { h[t] = (h[t] ?? []).filter((x) => x !== f); },
        setPointerCapture() {},
        releasePointerCapture() {},
        hasAttribute() { return true; },
        tabIndex: 0,
    };
}
const fire = (c: any, t: string, e: any) => c.h[t]?.forEach((f: any) => f(e));
const dirOf = (a: any, b: any) => { const d = [b.x - a.x, b.y - a.y, b.z - a.z]; const n = Math.hypot(...d); return d.map((v) => v / n); };
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe("walkthrough scratch", () => {
    it("sets scene.camera and starts at the given view", () => {
        const scene: any = { _beforeRender: [], camera: null };
        const c = fakeCanvas();
        const w = createWalkthrough(c, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position.z).toBe(0);
        expect(w.camera.target.z).toBe(10);
    });

    it("after jumpTo, W flies toward the new target", () => {
        const scene: any = { _beforeRender: [], camera: null };
        const c = fakeCanvas();
        const w = createWalkthrough(c, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const eye = { x: 5, y: 2, z: -3 }, tgt = { x: 8, y: 3, z: 1 };
        w.jumpTo(eye, tgt);
        expect(w.camera.position.x).toBe(5);
        expect(w.camera.target.x).toBe(8);
        fire(c, "keydown", { code: "KeyW" });
        for (let i = 0; i < 5; i++) scene._beforeRender[0](16);
        const moved = [w.camera.position.x - 5, w.camera.position.y - 2, w.camera.position.z + 3];
        const n = Math.hypot(...moved);
        expect(n).toBeGreaterThan(0);
        expect(dot(moved.map((v) => v / n), dirOf(eye, tgt))).toBeGreaterThan(0.9999);
    });

    it("after jumpTo, a small drag turns only a little from the new view", () => {
        const scene: any = { _beforeRender: [], camera: null };
        const c = fakeCanvas();
        const w = createWalkthrough(c, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const eye = { x: 5, y: 2, z: -3 }, tgt = { x: 8, y: 3, z: 1 };
        w.jumpTo(eye, tgt);
        const before = dirOf(w.camera.position, w.camera.target);
        expect(dot(before, dirOf(eye, tgt))).toBeGreaterThan(0.999999);
        fire(c, "pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        fire(c, "pointermove", { pointerId: 1, clientX: 140, clientY: 100 });
        fire(c, "pointerup", { pointerId: 1 });
        scene._beforeRender[0](16);
        const after = dirOf(w.camera.position, w.camera.target);
        const ang = Math.acos(Math.min(1, dot(before, after)));
        expect(ang).toBeGreaterThan(0.001);
        expect(ang).toBeLessThan(0.05);
    });

    it("jumpTo straight up stays finite", () => {
        const scene: any = { _beforeRender: [], camera: null };
        const c = fakeCanvas();
        const w = createWalkthrough(c, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 1, y: 1, z: 1 }, { x: 1, y: 50, z: 1 });
        fire(c, "keydown", { code: "KeyW" });
        scene._beforeRender[0](16);
        expect(Number.isFinite(w.camera.position.y)).toBe(true);
        expect(Number.isFinite(w.camera.target.y)).toBe(true);
    });

    it("dispose removes canvas listeners and the per-frame hook", () => {
        const scene: any = { _beforeRender: [], camera: null };
        const c = fakeCanvas();
        const w = createWalkthrough(c, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        expect(scene._beforeRender.length).toBe(1);
        w.dispose();
        expect(scene._beforeRender.length).toBe(0);
        for (const k of Object.keys(c.h)) expect(c.h[k].length).toBe(0);
        w.dispose();
    });
});
