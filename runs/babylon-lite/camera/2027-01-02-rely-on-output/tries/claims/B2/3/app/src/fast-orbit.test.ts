import { describe, it, expect } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit.ts";

type FakeCanvas = EventTarget & { setPointerCapture(id: number): void; releasePointerCapture(id: number): void };
type FakeScene = { _beforeRender: Array<() => void> };

function makeCanvas(): FakeCanvas {
    return Object.assign(new EventTarget(), {
        setPointerCapture() {},
        releasePointerCapture() {},
    }) as FakeCanvas;
}

function makeScene(): FakeScene {
    return { _beforeRender: [] };
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 } as never);
}

function fire(canvas: FakeCanvas, type: string, props: Record<string, unknown> = {}): void {
    const e = new Event(type, { cancelable: true });
    Object.assign(e, { pointerId: 1, button: 0, pointerType: "mouse", clientX: 0, clientY: 0, ...props });
    canvas.dispatchEvent(e);
}

/** Run one frame: every registered _beforeRender hook, in order. */
function frame(scene: FakeScene): void {
    for (const hook of [...scene._beforeRender]) hook();
}

/** Press at (100,100), move by (dx,dy), release. */
function drag(canvas: FakeCanvas, dx: number, dy: number, pointerType = "mouse"): void {
    fire(canvas, "pointerdown", { clientX: 100, clientY: 100, pointerType });
    fire(canvas, "pointermove", { clientX: 100 + dx, clientY: 100 + dy, pointerType });
    fire(canvas, "pointerup", { clientX: 100 + dx, clientY: 100 + dy, pointerType });
}

/** Attach fast and default controls to two separate cameras, each on its own canvas and scene. */
function setup() {
    const fast = { cam: makeCamera(), canvas: makeCanvas(), scene: makeScene() };
    const ref = { cam: makeCamera(), canvas: makeCanvas(), scene: makeScene() };
    const detachFast = attachFastOrbit(
        fast.cam,
        fast.canvas as unknown as HTMLCanvasElement,
        fast.scene as unknown as SceneContext,
    );
    const detachRef = attachControl(
        ref.cam,
        ref.canvas as unknown as HTMLCanvasElement,
        ref.scene as unknown as SceneContext,
    );
    return { fast, ref, detachFast, detachRef };
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far as the default controls on the first frame of a mouse drag", () => {
        const { fast, ref, detachFast, detachRef } = setup();
        const fastA0 = fast.cam.alpha, fastB0 = fast.cam.beta;
        const refA0 = ref.cam.alpha, refB0 = ref.cam.beta;

        drag(fast.canvas, 30, -12);
        drag(ref.canvas, 30, -12);
        frame(fast.scene);
        frame(ref.scene);

        expect(ref.cam.alpha - refA0).not.toBe(0);
        expect(ref.cam.beta - refB0).not.toBe(0);
        expect(fast.cam.alpha - fastA0).toBeCloseTo(2 * (ref.cam.alpha - refA0), 12);
        expect(fast.cam.beta - fastB0).toBeCloseTo(2 * (ref.cam.beta - refB0), 12);

        detachFast();
        detachRef();
    });

    it("doubles the whole glide after release, exactly", () => {
        const { fast, ref, detachFast, detachRef } = setup();

        // Small drags are where a threshold-based cutoff would show up most.
        for (const [dx, dy] of [[4, 2], [40, 20]] as const) {
            const fastA0 = fast.cam.alpha, fastB0 = fast.cam.beta;
            const refA0 = ref.cam.alpha, refB0 = ref.cam.beta;

            drag(fast.canvas, dx, dy);
            drag(ref.canvas, dx, dy);
            for (let i = 0; i < 300; i++) {
                frame(fast.scene);
                frame(ref.scene);
            }

            const fastAlpha = fast.cam.alpha - fastA0;
            const refAlpha = ref.cam.alpha - refA0;
            const fastBeta = fast.cam.beta - fastB0;
            const refBeta = ref.cam.beta - refB0;
            expect(refAlpha).not.toBe(0);
            expect(refBeta).not.toBe(0);
            expect(fastAlpha / refAlpha).toBeCloseTo(2, 9);
            expect(fastBeta / refBeta).toBeCloseTo(2, 9);
        }

        detachFast();
        detachRef();
    });

    it("doubles one-finger touch rotation too", () => {
        const { fast, ref, detachFast, detachRef } = setup();
        const fastA0 = fast.cam.alpha, fastB0 = fast.cam.beta;
        const refA0 = ref.cam.alpha, refB0 = ref.cam.beta;

        drag(fast.canvas, 25, 9, "touch");
        drag(ref.canvas, 25, 9, "touch");
        frame(fast.scene);
        frame(ref.scene);

        expect(ref.cam.alpha - refA0).not.toBe(0);
        expect(fast.cam.alpha - fastA0).toBeCloseTo(2 * (ref.cam.alpha - refA0), 12);
        expect(fast.cam.beta - fastB0).toBeCloseTo(2 * (ref.cam.beta - refB0), 12);

        detachFast();
        detachRef();
    });

    it("leaves wheel zoom identical to the default controls", () => {
        const { fast, ref, detachFast, detachRef } = setup();

        fire(fast.canvas, "wheel", { deltaY: 120 });
        fire(ref.canvas, "wheel", { deltaY: 120 });
        expect(fast.cam.inertialRadiusOffset).not.toBe(0);
        expect(fast.cam.inertialRadiusOffset).toBe(ref.cam.inertialRadiusOffset);

        frame(fast.scene);
        frame(ref.scene);
        expect(fast.cam.radius).toBe(ref.cam.radius);

        detachFast();
        detachRef();
    });

    it("leaves the camera's angularSensibility alone", () => {
        const cam = makeCamera();
        const before = cam.angularSensibility;
        const detach = attachFastOrbit(cam, makeCanvas() as unknown as HTMLCanvasElement, makeScene() as unknown as SceneContext);
        expect(cam.angularSensibility).toBe(before);
        detach();
    });

    it("removes every listener and frame hook on cleanup, and is idempotent", () => {
        const cam = makeCamera();
        const canvas = makeCanvas();
        const scene = makeScene();

        const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        expect(scene._beforeRender.length).toBeGreaterThan(0);

        detach();
        expect(scene._beforeRender.length).toBe(0);

        // Nothing should react once detached.
        const alpha0 = cam.alpha, beta0 = cam.beta, radius0 = cam.radius;
        drag(canvas, 50, 50);
        fire(canvas, "wheel", { deltaY: 100 });
        frame(scene);
        expect(cam.alpha).toBe(alpha0);
        expect(cam.beta).toBe(beta0);
        expect(cam.radius).toBe(radius0);

        expect(() => detach()).not.toThrow();
        expect(scene._beforeRender.length).toBe(0);
    });
});
