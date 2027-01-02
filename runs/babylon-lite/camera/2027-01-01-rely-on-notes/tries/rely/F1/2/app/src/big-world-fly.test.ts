import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera, type FreeCamera, type SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: unknown) => void;

class FakeCanvas {
    tabIndex = -1;
    private listeners = new Map<string, Set<Listener>>();
    addEventListener(type: string, fn: Listener) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
    }
    removeEventListener(type: string, fn: Listener) {
        this.listeners.get(type)?.delete(fn);
    }
    setPointerCapture() {}
    releasePointerCapture() {}
    hasAttribute() {
        return false;
    }
    dispatch(type: string, ev: unknown) {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(ev);
    }
    count() {
        let n = 0;
        for (const s of this.listeners.values()) n += s.size;
        return n;
    }
}

type Hooked = { _beforeRender: Array<(ms: number) => void> };

function makeScene(): SceneContext {
    return { _beforeRender: [] } as unknown as SceneContext;
}

function step(scene: SceneContext, frames: number, ms = 16) {
    const hooks = (scene as unknown as Hooked)._beforeRender;
    for (let i = 0; i < frames; i++) for (const cb of [...hooks]) cb(ms);
}

function makeCamera(speed: number): FreeCamera {
    const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    cam.speed = speed;
    return cam;
}

function yawPitch(cam: FreeCamera) {
    const c = cam as FreeCamera & { _yaw: number; _pitch: number };
    return { yaw: c._yaw, pitch: c._pitch };
}

function pos(cam: FreeCamera) {
    return { x: cam.position.x, y: cam.position.y, z: cam.position.z };
}

// Runs the same input through the library's controls and through ours, one frame at a time,
// and returns the per-frame position deltas of each.
function trackKey(code: string) {
    const libCam = makeCamera(2);
    const ourCam = makeCamera(2);
    const libCanvas = new FakeCanvas();
    const ourCanvas = new FakeCanvas();
    const libScene = makeScene();
    const ourScene = makeScene();
    attachFreeControl(libCam, libCanvas as unknown as HTMLCanvasElement, libScene);
    attachBigWorldFly(ourCam, ourCanvas as unknown as HTMLCanvasElement, ourScene);

    const libDeltas: number[][] = [];
    const ourDeltas: number[][] = [];
    const run = (frames: number) => {
        for (let i = 0; i < frames; i++) {
            const a = pos(libCam);
            const b = pos(ourCam);
            step(libScene, 1);
            step(ourScene, 1);
            const la = pos(libCam);
            const oa = pos(ourCam);
            libDeltas.push([la.x - a.x, la.y - a.y, la.z - a.z]);
            ourDeltas.push([oa.x - b.x, oa.y - b.y, oa.z - b.z]);
        }
    };

    libCanvas.dispatch("keydown", { code });
    ourCanvas.dispatch("keydown", { code });
    run(30);
    libCanvas.dispatch("keyup", { code });
    ourCanvas.dispatch("keyup", { code });
    run(300);
    return { libDeltas, ourDeltas };
}

describe("attachBigWorldFly", () => {
    const codes = [
        "KeyW", "KeyS", "KeyA", "KeyD",
        "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
        "Space", "PageUp", "ShiftLeft", "PageDown",
    ];

    for (const code of codes) {
        it(`moves 20x the library default for ${code}, including the glide after release`, () => {
            const { libDeltas, ourDeltas } = trackKey(code);
            expect(libDeltas.some((d) => d.some((v) => v !== 0))).toBe(true);
            for (let i = 0; i < libDeltas.length; i++) {
                for (let k = 0; k < 3; k++) {
                    expect(ourDeltas[i][k]).toBeCloseTo(20 * libDeltas[i][k], 9);
                }
            }
        });
    }

    it("keeps mouse look identical to the library and leaves camera.speed alone", () => {
        for (const [dx, dy] of [[200, 0], [3000, 0], [-800, 450]]) {
            const libCam = makeCamera(1000);
            const ourCam = makeCamera(1000);
            const libCanvas = new FakeCanvas();
            const ourCanvas = new FakeCanvas();
            const libScene = makeScene();
            const ourScene = makeScene();
            attachFreeControl(libCam, libCanvas as unknown as HTMLCanvasElement, libScene);
            const cleanup = attachBigWorldFly(ourCam, ourCanvas as unknown as HTMLCanvasElement, ourScene);

            for (const cvs of [libCanvas, ourCanvas]) {
                cvs.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
                cvs.dispatch("pointermove", { clientX: 100 + dx, clientY: 100 + dy });
                cvs.dispatch("pointerup", { pointerId: 1 });
            }
            for (let i = 0; i < 600; i++) {
                step(libScene, 1);
                step(ourScene, 1);
                expect(yawPitch(ourCam)).toEqual(yawPitch(libCam));
            }
            expect(ourCam.speed).toBe(1000);
            cleanup();
        }
    });

    it("removes all canvas listeners and the per-frame hook on cleanup", () => {
        const cam = makeCamera(2);
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const cleanup = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.count()).toBeGreaterThan(0);
        expect((scene as unknown as Hooked)._beforeRender.length).toBe(1);
        cleanup();
        expect(canvas.count()).toBe(0);
        expect((scene as unknown as Hooked)._beforeRender.length).toBe(0);
        cleanup();
        expect((scene as unknown as Hooked)._beforeRender.length).toBe(0);
    });
});
