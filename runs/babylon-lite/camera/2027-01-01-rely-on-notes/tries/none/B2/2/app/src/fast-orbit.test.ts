import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

/** Minimal stand-in for a canvas: records listeners and lets the test dispatch events. */
function fakeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(type: string, h: Handler) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(h);
        },
        removeEventListener(type: string, h: Handler) {
            listeners.get(type)?.delete(h);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: Record<string, unknown>) {
            for (const h of [...(listeners.get(type) ?? [])]) h({ preventDefault() {}, ...e });
        },
        count() {
            let n = 0;
            for (const s of listeners.values()) n += s.size;
            return n;
        },
    };
    return canvas;
}

function fakeScene() {
    return { _beforeRender: [] as Array<() => void> } as unknown as SceneContext & { _beforeRender: Array<() => void> };
}

function runFrames(scene: { _beforeRender: Array<() => void> }, n: number) {
    for (let i = 0; i < n; i++) for (const f of [...scene._beforeRender]) f();
}

/** Drag with the primary button, then release, then run frames so the glide plays out. */
function drag(canvas: ReturnType<typeof fakeCanvas>, scene: { _beforeRender: Array<() => void> }, dx: number, dy: number) {
    canvas.dispatch("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 100, clientY: 100 });
    canvas.dispatch("pointermove", { pointerType: "mouse", pointerId: 1, clientX: 100 + dx / 2, clientY: 100 + dy / 2 });
    canvas.dispatch("pointermove", { pointerType: "mouse", pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
    canvas.dispatch("pointerup", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
    runFrames(scene, 600);
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.2, 10, { x: 0, y: 0, z: 0 } as any);
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far as the default controls for the same drag, including glide", () => {
        const refCam = makeCamera();
        const refCanvas = fakeCanvas();
        const refScene = fakeScene();
        const detachRef = attachControl(refCam, refCanvas as any, refScene);

        const fastCam = makeCamera();
        const fastCanvas = fakeCanvas();
        const fastScene = fakeScene();
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);

        const refStart = { a: refCam.alpha, b: refCam.beta };
        const fastStart = { a: fastCam.alpha, b: fastCam.beta };

        drag(refCanvas, refScene, 37, -21);
        drag(fastCanvas, fastScene, 37, -21);

        const refDA = refCam.alpha - refStart.a;
        const refDB = refCam.beta - refStart.b;
        const fastDA = fastCam.alpha - fastStart.a;
        const fastDB = fastCam.beta - fastStart.b;

        expect(refDA).not.toBe(0);
        expect(refDB).not.toBe(0);
        expect(fastDA).toBeCloseTo(2 * refDA, 12);
        expect(fastDB).toBeCloseTo(2 * refDB, 12);

        detachRef();
        detachFast();
    });

    it("keeps wheel zoom identical to the default controls", () => {
        const refCam = makeCamera();
        const refCanvas = fakeCanvas();
        const refScene = fakeScene();
        const detachRef = attachControl(refCam, refCanvas as any, refScene);

        const fastCam = makeCamera();
        const fastCanvas = fakeCanvas();
        const fastScene = fakeScene();
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);

        refCanvas.dispatch("wheel", { deltaY: 120 });
        fastCanvas.dispatch("wheel", { deltaY: 120 });
        runFrames(refScene, 600);
        runFrames(fastScene, 600);

        expect(fastCam.radius).toBeCloseTo(refCam.radius, 12);
        expect(fastCam.radius).not.toBe(10);

        detachRef();
        detachFast();
    });

    it("cleanup removes every canvas listener, the per-frame hook, and restores angularSensibility", () => {
        const cam = makeCamera();
        const original = cam.angularSensibility;
        const canvas = fakeCanvas();
        const scene = fakeScene();

        const detach = attachFastOrbit(cam, canvas as any, scene);
        expect(canvas.count()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(3); // before-hook, library inertia, after-hook
        expect(cam.angularSensibility).toBe(original);

        detach();
        expect(canvas.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        expect(cam.angularSensibility).toBe(original);

        // Idempotent.
        expect(() => detach()).not.toThrow();
        expect(canvas.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });

    it("glide lasts the same number of frames as the default controls", () => {
        const refCam = makeCamera();
        const refCanvas = fakeCanvas();
        const refScene = fakeScene();
        const detachRef = attachControl(refCam, refCanvas as any, refScene);

        const fastCam = makeCamera();
        const fastCanvas = fakeCanvas();
        const fastScene = fakeScene();
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);

        const perFrameAlpha = (cam: ArcRotateCamera, canvas: ReturnType<typeof fakeCanvas>, scene: ReturnType<typeof fakeScene>) => {
            canvas.dispatch("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 0, clientY: 0 });
            canvas.dispatch("pointermove", { pointerType: "mouse", pointerId: 1, clientX: 30, clientY: 0 });
            canvas.dispatch("pointerup", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 30, clientY: 0 });
            const out: number[] = [];
            let prev = cam.alpha;
            for (let i = 0; i < 600; i++) {
                runFrames(scene, 1);
                out.push(cam.alpha - prev);
                prev = cam.alpha;
            }
            return out;
        };

        const ref = perFrameAlpha(refCam, refCanvas, refScene);
        const fast = perFrameAlpha(fastCam, fastCanvas, fastScene);
        const refMoving = ref.filter((d) => d !== 0).length;
        const fastMoving = fast.filter((d) => d !== 0).length;
        expect(refMoving).toBeGreaterThan(1);
        expect(fastMoving).toBe(refMoving);
        for (let i = 0; i < ref.length; i++) expect(fast[i]).toBeCloseTo(2 * ref[i], 12);

        detachRef();
        detachFast();
    });

    it("refuses a second attach to the same camera", () => {
        const cam = makeCamera();
        const canvas = fakeCanvas();
        const scene = fakeScene();

        const detach = attachFastOrbit(cam, canvas as any, scene);
        expect(() => attachFastOrbit(cam, canvas as any, scene)).toThrow();
        detach();
        const again = attachFastOrbit(cam, canvas as any, scene);
        again();
        expect(cam.angularSensibility).toBe(1000);
    });
});
