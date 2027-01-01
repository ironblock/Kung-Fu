import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera, createNullEngine, createSceneContext, stepScene } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit.ts";

/** Minimal canvas stand-in: an EventTarget that records listener counts. */
class FakeCanvas extends EventTarget {
    listeners = 0;
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
    override addEventListener(...args: Parameters<EventTarget["addEventListener"]>): void {
        this.listeners++;
        super.addEventListener(...args);
    }
    override removeEventListener(...args: Parameters<EventTarget["removeEventListener"]>): void {
        this.listeners--;
        super.removeEventListener(...args);
    }
}

function fire(canvas: EventTarget, type: string, props: Record<string, unknown>): void {
    const ev = new Event(type, { cancelable: true });
    Object.assign(ev, props);
    canvas.dispatchEvent(ev);
}

interface Rig {
    engine: ReturnType<typeof createNullEngine>;
    scene: SceneContext;
    camera: ArcRotateCamera;
    canvas: FakeCanvas;
    detach: () => void;
}

function rig(attach: (c: ArcRotateCamera, cv: HTMLCanvasElement, s: SceneContext) => () => void): Rig {
    const engine = createNullEngine();
    const scene = createSceneContext(engine, { defaultRenderTask: false });
    const camera = createArcRotateCamera(1, 1.2, 10, { x: 0, y: 0, z: 0 } as never);
    scene.camera = camera;
    const canvas = new FakeCanvas();
    const detach = attach(camera, canvas as unknown as HTMLCanvasElement, scene);
    return { engine, scene, camera, canvas, detach };
}

const step = (r: Rig, n = 1) => {
    for (let i = 0; i < n; i++) stepScene(r.engine, r.scene, 1000 / 60);
};

/** Drag with a button, one move per frame, release, then let it glide. */
function drag(r: Rig, moves: [number, number][], button = 0, pointerType = "mouse"): void {
    let x = 200;
    let y = 200;
    fire(r.canvas, "pointerdown", { pointerId: 1, button, pointerType, clientX: x, clientY: y });
    for (const [dx, dy] of moves) {
        x += dx;
        y += dy;
        fire(r.canvas, "pointermove", { pointerId: 1, button, pointerType, clientX: x, clientY: y });
        step(r);
    }
    fire(r.canvas, "pointerup", { pointerId: 1, button, pointerType, clientX: x, clientY: y });
}

describe("attachFastOrbit", () => {
    it("turns exactly twice as far as the default, frame by frame, including the glide", () => {
        const def = rig((c, cv, s) => attachControl(c, cv, s));
        const fast = rig(attachFastOrbit);
        const a0 = def.camera.alpha;
        const b0 = def.camera.beta;
        const moves: [number, number][] = [[5, 2], [12, -3], [20, 4], [8, 1]];
        drag(def, moves);
        drag(fast, moves);
        for (let f = 0; f < 200; f++) {
            expect(fast.camera.alpha - a0).toBeCloseTo(2 * (def.camera.alpha - a0), 10);
            expect(fast.camera.beta - b0).toBeCloseTo(2 * (def.camera.beta - b0), 10);
            // Offsets and glide duration identical to the default.
            expect(fast.camera.inertialAlphaOffset).toBe(def.camera.inertialAlphaOffset);
            expect(fast.camera.inertialBetaOffset).toBe(def.camera.inertialBetaOffset);
            step(def);
            step(fast);
        }
        expect(def.camera.inertialAlphaOffset).toBe(0);
        expect(fast.camera.alpha - a0).not.toBe(0);
        expect(fast.camera.alpha - a0).toBeCloseTo(2 * (def.camera.alpha - a0), 10);
        expect(fast.camera.beta - b0).toBeCloseTo(2 * (def.camera.beta - b0), 10);
    });

    it("doubles one-finger touch rotation too", () => {
        const def = rig((c, cv, s) => attachControl(c, cv, s));
        const fast = rig(attachFastOrbit);
        const a0 = def.camera.alpha;
        drag(def, [[-10, 3], [-6, 2]], 0, "touch");
        drag(fast, [[-10, 3], [-6, 2]], 0, "touch");
        step(def, 100);
        step(fast, 100);
        expect(fast.camera.alpha - a0).toBeCloseTo(2 * (def.camera.alpha - a0), 10);
    });

    it("leaves wheel zoom and panning exactly as the default", () => {
        const def = rig((c, cv, s) => attachControl(c, cv, s));
        const fast = rig(attachFastOrbit);
        for (const r of [def, fast]) {
            fire(r.canvas, "wheel", { deltaY: 120 });
            step(r, 3);
            fire(r.canvas, "wheel", { deltaY: -40 });
            step(r, 100);
            drag(r, [[10, 5], [4, -2]], 2);
            step(r, 100);
        }
        expect(fast.camera.radius).toBe(def.camera.radius);
        expect(fast.camera.alpha).toBe(def.camera.alpha);
        expect(fast.camera.beta).toBe(def.camera.beta);
        const xyz = (v: { x: number; y: number; z: number }) => [v.x, v.y, v.z];
        expect(xyz(fast.camera.target)).toEqual(xyz(def.camera.target));
        expect(xyz(def.camera.target)).not.toEqual([0, 0, 0]);
    });

    it("cleanup removes all listeners and frame hooks", () => {
        const engine = createNullEngine();
        const scene = createSceneContext(engine, { defaultRenderTask: false });
        const hooks = (scene as unknown as { _beforeRender: unknown[] })._beforeRender;
        const before = hooks.length;
        const camera = createArcRotateCamera(1, 1.2, 10, { x: 0, y: 0, z: 0 } as never);
        const canvas = new FakeCanvas();
        const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.listeners).toBeGreaterThan(0);
        expect(hooks.length).toBe(before + 3);
        detach();
        detach();
        expect(canvas.listeners).toBe(0);
        expect(hooks.length).toBe(before);
        const a = camera.alpha;
        fire(canvas, "pointerdown", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 0, clientY: 0 });
        fire(canvas, "pointermove", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 50, clientY: 0 });
        stepScene(engine, scene, 16);
        expect(camera.alpha).toBe(a);
    });
});
