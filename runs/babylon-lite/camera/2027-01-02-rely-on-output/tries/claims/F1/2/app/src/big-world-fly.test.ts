import { describe, expect, it } from "vitest";
import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: any) => void;

/** Minimal canvas stand-in that records listeners so cleanup can be verified. */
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
    dispatch(type: string, data: Record<string, unknown>) {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(data);
    }
    count() {
        let n = 0;
        for (const s of this.listeners.values()) n += s.size;
        return n;
    }
}

function makeCamera(): FreeCamera {
    const cam: any = {
        position: { x: 0, y: 0, z: 0 },
        target: {
            x: 0,
            y: 0,
            z: 1,
            set(x: number, y: number, z: number) {
                this.x = x;
                this.y = y;
                this.z = z;
            },
        },
        speed: 1,
        inertia: 0.9,
        angularSensitivity: 1000,
        _yaw: 0,
        _pitch: 0,
    };
    return cam as FreeCamera;
}

function makeScene() {
    return { _beforeRender: [] as Array<(dt: number) => void> } as unknown as SceneContext;
}

function tick(scene: SceneContext, frames: number, dtMs = 16) {
    const hooks = (scene as any)._beforeRender as Array<(dt: number) => void>;
    for (let i = 0; i < frames; i++) for (const h of [...hooks]) h(dtMs);
}

function keyDown(canvas: FakeCanvas, code: string) {
    canvas.dispatch("keydown", { code });
}
function keyUp(canvas: FakeCanvas, code: string) {
    canvas.dispatch("keyup", { code });
}
function drag(canvas: FakeCanvas, dx: number, dy: number) {
    canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    canvas.dispatch("pointermove", { clientX: dx, clientY: dy });
    canvas.dispatch("pointerup", { pointerId: 1 });
}

describe("attachBigWorldFly", () => {
    it("moves 20x the library default while a movement key is held", () => {
        const keysToTest = ["KeyW", "KeyD", "Space", "ShiftLeft", "ArrowLeft"];
        for (const code of keysToTest) {
            const refCam: any = makeCamera();
            const refScene = makeScene();
            const refCanvas = new FakeCanvas();
            attachFreeControl(refCam, refCanvas as unknown as HTMLCanvasElement, refScene);
            keyDown(refCanvas, code);
            tick(refScene, 30);
            const refPos = { ...refCam.position };

            const cam: any = makeCamera();
            const scene = makeScene();
            const canvas = new FakeCanvas();
            attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
            keyDown(canvas, code);
            tick(scene, 30);

            expect(cam.position.x).toBeCloseTo(refPos.x * FLY_MULTIPLIER_FOR_TEST, 9);
            expect(cam.position.y).toBeCloseTo(refPos.y * FLY_MULTIPLIER_FOR_TEST, 9);
            expect(cam.position.z).toBeCloseTo(refPos.z * FLY_MULTIPLIER_FOR_TEST, 9);
            expect(Math.hypot(refPos.x, refPos.y, refPos.z)).toBeGreaterThan(0);
        }
    });

    it("keeps mouse look identical to the library default", () => {
        const refCam: any = makeCamera();
        const refScene = makeScene();
        const refCanvas = new FakeCanvas();
        attachFreeControl(refCam, refCanvas as unknown as HTMLCanvasElement, refScene);
        drag(refCanvas, 300, -120);
        tick(refScene, 400);

        const cam: any = makeCamera();
        const scene = makeScene();
        const canvas = new FakeCanvas();
        attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
        drag(canvas, 300, -120);
        tick(scene, 400);

        expect(cam._yaw).toBeCloseTo(refCam._yaw, 12);
        expect(cam._pitch).toBeCloseTo(refCam._pitch, 12);
        expect(cam.target.x).toBeCloseTo(refCam.target.x, 12);
        expect(cam.target.y).toBeCloseTo(refCam.target.y, 12);
        expect(cam.target.z).toBeCloseTo(refCam.target.z, 12);
    });

    it("cleanup removes listeners and the per-frame hook", () => {
        const cam = makeCamera();
        const scene = makeScene();
        const canvas = new FakeCanvas();
        const cleanup = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.count()).toBeGreaterThan(0);
        expect((scene as any)._beforeRender.length).toBe(1);
        cleanup();
        expect(canvas.count()).toBe(0);
        expect((scene as any)._beforeRender.length).toBe(0);
    });
});

const FLY_MULTIPLIER_FOR_TEST = 20;
