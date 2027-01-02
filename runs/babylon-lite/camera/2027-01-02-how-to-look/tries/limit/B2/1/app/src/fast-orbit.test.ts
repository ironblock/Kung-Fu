import { describe, it, expect } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

/** Minimal canvas: records listeners and dispatches synthetic events. */
class FakeCanvas {
    listeners = new Map<string, Array<[Handler, unknown]>>();
    addEventListener(type: string, h: Handler, opts?: unknown): void {
        const list = this.listeners.get(type) ?? [];
        list.push([h, opts]);
        this.listeners.set(type, list);
    }
    removeEventListener(type: string, h: Handler): void {
        const list = this.listeners.get(type);
        if (!list) return;
        this.listeners.set(type, list.filter(([fn]) => fn !== h));
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
    dispatch(type: string, e: object): void {
        for (const [h] of this.listeners.get(type) ?? []) h(e);
    }
    count(): number {
        let n = 0;
        for (const list of this.listeners.values()) n += list.length;
        return n;
    }
}

function fakeScene(): SceneContext {
    return { _beforeRender: [] } as unknown as SceneContext;
}

function tick(scene: SceneContext, frames = 1): void {
    const hooks = (scene as unknown as { _beforeRender: Array<(d: number) => void> })._beforeRender;
    for (let f = 0; f < frames; f++) for (const cb of [...hooks]) cb(16);
}

function camera(): ArcRotateCamera {
    return createArcRotateCamera(1.0, 1.2, 5, { x: 0, y: 0, z: 0 } as any);
}

const mouse = (x: number, y: number, button = 0) => ({ clientX: x, clientY: y, button, pointerType: "mouse", pointerId: 1 });
const touchPtr = (x: number, y: number) => ({ clientX: x, clientY: y, button: 0, pointerType: "touch", pointerId: 2 });

/** Run the same input on a library-default camera and a fast-orbit camera, frame by frame. */
function compare(
    input: (canvas: FakeCanvas) => void,
    frames: Array<() => void>,
    setup?: (cam: ArcRotateCamera) => void,
) {
    const refCam = camera();
    const fastCam = camera();
    setup?.(refCam);
    setup?.(fastCam);
    const refScene = fakeScene();
    const fastScene = fakeScene();
    const refCanvas = new FakeCanvas();
    const fastCanvas = new FakeCanvas();
    const detachRef = attachControl(refCam, refCanvas as any, refScene);
    const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);
    input(refCanvas);
    input(fastCanvas);
    const [r0a, r0b] = [refCam.alpha, refCam.beta];
    const [f0a, f0b] = [fastCam.alpha, fastCam.beta];
    const samples: Array<{ dA: number; dB: number; fA: number; fB: number }> = [];
    for (const step of frames) {
        step();
        tick(refScene);
        tick(fastScene);
        samples.push({
            dA: refCam.alpha - r0a,
            dB: refCam.beta - r0b,
            fA: fastCam.alpha - f0a,
            fB: fastCam.beta - f0b,
        });
    }
    return { refCam, fastCam, samples, detachRef, detachFast, refScene, fastScene, refCanvas, fastCanvas };
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far for a mouse drag, including the glide", () => {
        const { samples } = compare(
            (c) => {
                c.dispatch("pointerdown", mouse(100, 100));
                c.dispatch("pointermove", mouse(137, 77));
                c.dispatch("pointermove", mouse(132, 88));
            },
            Array.from({ length: 300 }, () => () => {}),
        );
        // Every frame, including the decaying glide tail, must be exactly double.
        for (const s of samples) {
            expect(s.fA).toBeCloseTo(2 * s.dA, 12);
            expect(s.fB).toBeCloseTo(2 * s.dB, 12);
        }
        const last = samples[samples.length - 1];
        expect(Math.abs(last.dA)).toBeGreaterThan(0.01);
        expect(last.fA).toBeCloseTo(2 * last.dA, 12);
    });

    it("keeps the doubling exact for tiny drags where the inertia cutoff matters", () => {
        const { samples } = compare(
            (c) => {
                c.dispatch("pointerdown", mouse(10, 10));
                c.dispatch("pointermove", mouse(11, 9));
            },
            Array.from({ length: 60 }, () => () => {}),
        );
        for (const s of samples) {
            expect(s.fA).toBeCloseTo(2 * s.dA, 12);
            expect(s.fB).toBeCloseTo(2 * s.dB, 12);
        }
    });

    it("doubles one-finger touch rotation too", () => {
        const { samples } = compare(
            (c) => {
                c.dispatch("pointerdown", touchPtr(50, 50));
                c.dispatch("pointermove", touchPtr(80, 20));
            },
            Array.from({ length: 200 }, () => () => {}),
        );
        for (const s of samples) {
            expect(s.fA).toBeCloseTo(2 * s.dA, 12);
            expect(s.fB).toBeCloseTo(2 * s.dB, 12);
        }
        expect(Math.abs(samples[samples.length - 1].dA)).toBeGreaterThan(0.01);
    });

    it("respects a changed angularSensibility (the doubling is relative to the library's own mapping)", () => {
        const { samples } = compare(
            (c) => {
                c.dispatch("pointerdown", mouse(0, 0));
                c.dispatch("pointermove", mouse(40, -30));
            },
            Array.from({ length: 200 }, () => () => {}),
            (cam) => {
                cam.angularSensibility = 400;
            },
        );
        for (const s of samples) expect(s.fA).toBeCloseTo(2 * s.dA, 12);
    });

    it("leaves wheel zoom exactly as the library does it", () => {
        const refCam = camera();
        const fastCam = camera();
        const refScene = fakeScene();
        const fastScene = fakeScene();
        const refCanvas = new FakeCanvas();
        const fastCanvas = new FakeCanvas();
        attachControl(refCam, refCanvas as any, refScene);
        attachFastOrbit(fastCam, fastCanvas as any, fastScene);
        for (const c of [refCanvas, fastCanvas]) {
            c.dispatch("wheel", { deltaY: 120, preventDefault() {} });
        }
        for (let f = 0; f < 120; f++) {
            tick(refScene);
            tick(fastScene);
            expect(fastCam.radius).toBe(refCam.radius);
            expect(fastCam.alpha).toBe(refCam.alpha);
            expect(fastCam.beta).toBe(refCam.beta);
        }
        expect(fastCam.radius).not.toBe(5);
    });

    it("removes its canvas listeners and per-frame hooks on cleanup, and is idempotent", () => {
        const cam = camera();
        const scene = fakeScene();
        const canvas = new FakeCanvas();
        const hooks = (scene as unknown as { _beforeRender: unknown[] })._beforeRender;
        const detach = attachFastOrbit(cam, canvas as any, scene);
        expect(canvas.count()).toBeGreaterThan(0);
        expect(hooks.length).toBe(3);

        canvas.dispatch("pointerdown", mouse(0, 0));
        canvas.dispatch("pointermove", mouse(30, 0));
        tick(scene, 2);

        detach();
        detach();
        expect(canvas.count()).toBe(0);
        expect(hooks.length).toBe(0);

        const alphaAfter = cam.alpha;
        canvas.dispatch("pointermove", mouse(200, 0));
        tick(scene, 5);
        expect(cam.alpha).toBe(alphaAfter);
    });
});
