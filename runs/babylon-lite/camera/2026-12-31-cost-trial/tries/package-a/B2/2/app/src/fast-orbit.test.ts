import { describe, it, expect } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Listener = (e: any) => void;
type Hook = (dt: number) => void;

/** Minimal canvas stand-in that records listeners so tests can count them. */
class FakeCanvas {
    readonly listeners = new Map<string, Set<Listener>>();
    setPointerCapture(_id: number): void {}
    releasePointerCapture(_id: number): void {}
    addEventListener(type: string, fn: Listener): void {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
    }
    removeEventListener(type: string, fn: Listener): void {
        this.listeners.get(type)?.delete(fn);
    }
    dispatch(type: string, init: Record<string, unknown>): void {
        const event = { type, preventDefault(): void {}, ...init };
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(event);
    }
    count(): number {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
}

function makeScene(): SceneContext & { _beforeRender: Hook[] } {
    return { _beforeRender: [] as Hook[] } as unknown as SceneContext & { _beforeRender: Hook[] };
}

function frame(scene: { _beforeRender: Hook[] }): void {
    for (const h of [...scene._beforeRender]) h(1 / 60);
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
}

function pointer(canvas: FakeCanvas, type: string, x: number, y: number, pointerType = "mouse"): void {
    canvas.dispatch(type, { pointerId: 1, button: 0, pointerType, clientX: x, clientY: y });
}

/** Press, move through the given deltas, release. */
function drag(canvas: FakeCanvas, moves: Array<[number, number]>, pointerType = "mouse"): void {
    let x = 100;
    let y = 100;
    pointer(canvas, "pointerdown", x, y, pointerType);
    for (const [dx, dy] of moves) {
        x += dx;
        y += dy;
        pointer(canvas, "pointermove", x, y, pointerType);
    }
    pointer(canvas, "pointerup", x, y, pointerType);
}

/** Build a stock camera and a fast-orbit camera, each on its own canvas and scene. */
function pair() {
    const refCam = makeCamera();
    const refCanvas = new FakeCanvas();
    const refScene = makeScene();
    attachControl(refCam, refCanvas as unknown as HTMLCanvasElement, refScene);

    const fastCam = makeCamera();
    const fastCanvas = new FakeCanvas();
    const fastScene = makeScene();
    const detach = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene);
    return { refCam, refCanvas, refScene, fastCam, fastCanvas, fastScene, detach };
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far as the library default for a drag and its glide", () => {
        const { refCam, refCanvas, refScene, fastCam, fastCanvas, fastScene } = pair();
        const moves: Array<[number, number]> = [
            [12, -7],
            [-3, 5],
            [40, 22],
        ];

        drag(refCanvas, moves);
        drag(fastCanvas, moves);

        // Same input to the library's inertia, so the offsets match exactly.
        expect(fastCam.inertialAlphaOffset).toBe(refCam.inertialAlphaOffset);
        expect(fastCam.inertialBetaOffset).toBe(refCam.inertialBetaOffset);

        const refA0 = refCam.alpha;
        const refB0 = refCam.beta;
        const fastA0 = fastCam.alpha;
        const fastB0 = fastCam.beta;
        for (let i = 0; i < 300; i++) {
            const refBefore = refCam.alpha;
            const fastBefore = fastCam.alpha;
            frame(refScene);
            frame(fastScene);
            // Each frame: the same library step, doubled.
            expect(fastCam.alpha - fastBefore).toBeCloseTo(2 * (refCam.alpha - refBefore), 12);
        }
        expect(fastCam.alpha - fastA0).toBeCloseTo(2 * (refCam.alpha - refA0), 9);
        expect(fastCam.beta - fastB0).toBeCloseTo(2 * (refCam.beta - refB0), 9);
        expect(refCam.alpha - refA0).not.toBe(0);
    });

    it("doubles single-finger touch drags too", () => {
        const { refCam, refCanvas, refScene, fastCam, fastCanvas, fastScene } = pair();
        const moves: Array<[number, number]> = [[9, 4], [-20, 13]];

        drag(refCanvas, moves, "touch");
        drag(fastCanvas, moves, "touch");
        frame(refScene);
        frame(fastScene);

        expect(fastCam.alpha - 0.5).toBeCloseTo(2 * (refCam.alpha - 0.5), 12);
        expect(fastCam.beta - 1.0).toBeCloseTo(2 * (refCam.beta - 1.0), 12);
    });

    it("leaves wheel zoom exactly as the library does it", () => {
        const { refCam, refCanvas, fastCam, fastCanvas } = pair();
        refCanvas.dispatch("wheel", { deltaY: 120 });
        fastCanvas.dispatch("wheel", { deltaY: 120 });

        expect(fastCam.inertialRadiusOffset).toBe(refCam.inertialRadiusOffset);
        expect(fastCam.inertialRadiusOffset).not.toBe(0);
    });

    it("leaves the camera untouched while the pointer only hovers", () => {
        const { fastCam, fastCanvas, fastScene } = pair();
        pointer(fastCanvas, "pointermove", 50, 50);
        frame(fastScene);
        expect(fastCam.alpha).toBe(0.5);
        expect(fastCam.beta).toBe(1.0);
        expect(fastCam.inertialAlphaOffset).toBe(0);
        expect(fastCam.inertialBetaOffset).toBe(0);
    });

    it("keeps beta inside the library's bounds", () => {
        const { fastCam, fastCanvas, fastScene } = pair();
        drag(fastCanvas, [[0, 100000]]);
        frame(fastScene);
        expect(fastCam.beta).toBeGreaterThanOrEqual(0.01);
        expect(fastCam.beta).toBeLessThanOrEqual(Math.PI - 0.01);
    });

    it("removes every canvas listener and restores the library's frame hook when detached", () => {
        const cam = makeCamera();
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene);

        expect(canvas.count()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        const wrapped = scene._beforeRender[0];

        detach();
        expect(canvas.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);

        // Idempotent.
        detach();
        expect(canvas.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        expect(scene._beforeRender.includes(wrapped)).toBe(false);
    });

    it("puts the library's own hook back, so the behaviour after detach is the stock behaviour", () => {
        const refCam = makeCamera();
        const refCanvas = new FakeCanvas();
        const refScene = makeScene();
        attachControl(refCam, refCanvas as unknown as HTMLCanvasElement, refScene);

        const cam = makeCamera();
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene);
        detach();

        // A stock camera attached afterwards behaves exactly like the reference.
        const laterCam = makeCamera();
        const laterCanvas = new FakeCanvas();
        const laterScene = makeScene();
        attachControl(laterCam, laterCanvas as unknown as HTMLCanvasElement, laterScene);
        drag(laterCanvas, [[10, 10]]);
        drag(refCanvas, [[10, 10]]);
        frame(laterScene);
        frame(refScene);
        expect(laterCam.alpha).toBe(refCam.alpha);
        expect(laterCam.beta).toBe(refCam.beta);
    });

    it("throws and leaves no listeners behind if the library's hook layout is unexpected", () => {
        const cam = makeCamera();
        const canvas = new FakeCanvas();
        const scene = makeScene();
        // A scene whose hook list does not grow on attach: the layout check must fail.
        Object.defineProperty(scene, "_beforeRender", { get: () => ({ length: 0, push() {}, indexOf: () => -1, splice() {} }) as any });
        expect(() => attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene)).toThrow();
        expect(canvas.count()).toBe(0);
    });
});
