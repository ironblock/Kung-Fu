import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: unknown) => void;

/** Minimal canvas stand-in that records listeners and lets tests fire events. */
class FakeCanvas {
    readonly listeners = new Map<string, Set<Handler>>();
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
    addEventListener(type: string, handler: Handler): void {
        let set = this.listeners.get(type);
        if (!set) this.listeners.set(type, (set = new Set()));
        set.add(handler);
    }
    removeEventListener(type: string, handler: Handler): void {
        this.listeners.get(type)?.delete(handler);
    }
    fire(type: string, event: Record<string, unknown>): void {
        for (const handler of [...(this.listeners.get(type) ?? [])]) handler(event);
    }
    count(): number {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
    asElement(): HTMLCanvasElement {
        return this as unknown as HTMLCanvasElement;
    }
}

interface Rig {
    scene: SceneContext;
    hooks: Array<() => void>;
    runFrames: (n: number) => void;
}

function makeRig(): Rig {
    const hooks: Array<() => void> = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    const runFrames = (n: number) => {
        for (let i = 0; i < n; i++) for (const hook of [...hooks]) hook();
    };
    return { scene, hooks, runFrames };
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
}

function drag(canvas: FakeCanvas, dx: number, dy: number): void {
    const pointer = { pointerId: 1, pointerType: "mouse", button: 0, clientX: 100, clientY: 100, preventDefault() {} };
    canvas.fire("pointerdown", pointer);
    canvas.fire("pointermove", { ...pointer, clientX: 100 + dx, clientY: 100 + dy });
    canvas.fire("pointerup", pointer);
}

/** Two identical cameras: one with the library's default controls, one with fast orbit. */
function makePair() {
    const refCanvas = new FakeCanvas();
    const refRig = makeRig();
    const ref = makeCamera();
    attachControl(ref, refCanvas.asElement(), refRig.scene);

    const fastCanvas = new FakeCanvas();
    const fastRig = makeRig();
    const fast = makeCamera();
    const detach = attachFastOrbit(fast, fastCanvas.asElement(), fastRig.scene);

    return { refCanvas, refRig, ref, fastCanvas, fastRig, fast, detach };
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far as the default controls, including the glide", () => {
        const p = makePair();
        const [refA0, refB0] = [p.ref.alpha, p.ref.beta];
        const [fastA0, fastB0] = [p.fast.alpha, p.fast.beta];

        drag(p.refCanvas, 37, -23);
        drag(p.fastCanvas, 37, -23);
        p.refRig.runFrames(600);
        p.fastRig.runFrames(600);

        const refDA = p.ref.alpha - refA0;
        const refDB = p.ref.beta - refB0;
        expect(Math.abs(refDA)).toBeGreaterThan(0.01);
        expect(Math.abs(refDB)).toBeGreaterThan(0.01);
        expect(p.fast.alpha - fastA0).toBeCloseTo(2 * refDA, 12);
        expect(p.fast.beta - fastB0).toBeCloseTo(2 * refDB, 12);
    });

    it("doubles a tiny flick's glide too, where a plain sensibility change would not", () => {
        const p = makePair();
        const [refA0, fastA0] = [p.ref.alpha, p.fast.alpha];

        drag(p.refCanvas, 1, 0);
        drag(p.fastCanvas, 1, 0);
        p.refRig.runFrames(600);
        p.fastRig.runFrames(600);

        expect(Math.abs(p.ref.alpha - refA0)).toBeGreaterThan(0);
        expect(p.fast.alpha - fastA0).toBeCloseTo(2 * (p.ref.alpha - refA0), 12);
    });

    it("keeps the ratio when a second drag lands during the first glide", () => {
        const p = makePair();
        const [refA0, refB0] = [p.ref.alpha, p.ref.beta];
        const [fastA0, fastB0] = [p.fast.alpha, p.fast.beta];

        drag(p.refCanvas, 37, -23);
        drag(p.fastCanvas, 37, -23);
        p.refRig.runFrames(5);
        p.fastRig.runFrames(5);
        drag(p.refCanvas, -12, 8);
        drag(p.fastCanvas, -12, 8);
        p.refRig.runFrames(600);
        p.fastRig.runFrames(600);

        expect(p.fast.alpha - fastA0).toBeCloseTo(2 * (p.ref.alpha - refA0), 12);
        expect(p.fast.beta - fastB0).toBeCloseTo(2 * (p.ref.beta - refB0), 12);
    });

    it("leaves wheel zoom identical to the default controls", () => {
        const p = makePair();

        const wheel = { deltaY: 120, preventDefault() {} };
        p.refCanvas.fire("wheel", wheel);
        p.fastCanvas.fire("wheel", wheel);
        p.refRig.runFrames(600);
        p.fastRig.runFrames(600);

        expect(p.ref.radius).not.toBe(10);
        expect(p.fast.radius).toBeCloseTo(p.ref.radius, 12);
    });

    it("detaches cleanly: no canvas listeners and no per-frame hooks left", () => {
        const canvas = new FakeCanvas();
        const rig = makeRig();
        const camera = makeCamera();

        const detach = attachFastOrbit(camera, canvas.asElement(), rig.scene);
        expect(canvas.count()).toBeGreaterThan(0);
        expect(rig.hooks.length).toBe(3);

        detach();
        detach();
        expect(canvas.count()).toBe(0);
        expect(rig.hooks.length).toBe(0);

        const alphaBefore = camera.alpha;
        drag(canvas, 50, 50);
        rig.runFrames(100);
        expect(camera.alpha).toBe(alphaBefore);
    });

    it("hands an unfinished glide back to the library on detach", () => {
        const p = makePair();

        drag(p.refCanvas, 37, -23);
        drag(p.fastCanvas, 37, -23);
        p.refRig.runFrames(5);
        p.fastRig.runFrames(5);
        p.detach();

        expect(p.fast.inertialAlphaOffset).toBeCloseTo(p.ref.inertialAlphaOffset, 15);
        expect(p.fast.inertialBetaOffset).toBeCloseTo(p.ref.inertialBetaOffset, 15);
    });

    it("can be reattached after detach, and refuses a second attach while attached", () => {
        const canvas = new FakeCanvas();
        const rig = makeRig();
        const camera = makeCamera();

        const detach = attachFastOrbit(camera, canvas.asElement(), rig.scene);
        expect(() => attachFastOrbit(camera, canvas.asElement(), rig.scene)).toThrow();
        detach();
        const again = attachFastOrbit(camera, canvas.asElement(), rig.scene);
        again();
        expect(rig.hooks.length).toBe(0);
    });
});
