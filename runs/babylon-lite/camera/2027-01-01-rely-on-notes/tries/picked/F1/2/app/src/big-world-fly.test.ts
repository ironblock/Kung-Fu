import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: any) => void;

/** Minimal canvas: records listeners and can dispatch events into them. */
function makeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: () => false,
        setPointerCapture() {},
        releasePointerCapture() {},
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        dispatch(type: string, ev: object) {
            for (const fn of listeners.get(type) ?? []) fn(ev);
        },
        listenerCount() {
            let n = 0;
            for (const set of listeners.values()) n += set.size;
            return n;
        },
    };
    return canvas;
}

/** Minimal scene: only the per-frame callback list the controls use. */
function makeScene() {
    return { _beforeRender: [] as Array<(ms: number) => void> } as unknown as SceneContext & {
        _beforeRender: Array<(ms: number) => void>;
    };
}

/** Run one frame the way the library's scene loop does. */
function frame(scene: { _beforeRender: Array<(ms: number) => void> }, ms = 1000 / 60) {
    for (const cb of [...scene._beforeRender]) cb(ms);
}

function pos(cam: { position: { x: number; y: number; z: number } }) {
    return { x: cam.position.x, y: cam.position.y, z: cam.position.z };
}

function newCamera() {
    return createFreeCamera({ x: 10, y: 2, z: -5 }, { x: 10, y: 2, z: 5 });
}

const MOVE_KEYS = [
    "KeyW",
    "KeyS",
    "KeyA",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "PageUp",
    "ShiftLeft",
    "ShiftRight",
    "PageDown",
];

describe("attachBigWorldFly", () => {
    for (const code of MOVE_KEYS) {
        it(`moves exactly 20x the library default for ${code}, including the release tail`, () => {
            // Baseline: the library's own controls.
            const baseCam = newCamera();
            const baseScene = makeScene();
            const baseCanvas = makeCanvas();
            attachFreeControl(baseCam, baseCanvas as any, baseScene);

            // Ours.
            const bigCam = newCamera();
            const bigScene = makeScene();
            const bigCanvas = makeCanvas();
            attachBigWorldFly(bigCam, bigCanvas as any, bigScene);

            const baseStart = pos(baseCam);
            const bigStart = pos(bigCam);

            baseCanvas.dispatch("keydown", { code });
            bigCanvas.dispatch("keydown", { code });
            for (let i = 0; i < 40; i++) {
                frame(baseScene);
                frame(bigScene);
            }
            baseCanvas.dispatch("keyup", { code });
            bigCanvas.dispatch("keyup", { code });
            for (let i = 0; i < 200; i++) {
                frame(baseScene);
                frame(bigScene);
            }

            const dBase = {
                x: baseCam.position.x - baseStart.x,
                y: baseCam.position.y - baseStart.y,
                z: baseCam.position.z - baseStart.z,
            };
            const dBig = {
                x: bigCam.position.x - bigStart.x,
                y: bigCam.position.y - bigStart.y,
                z: bigCam.position.z - bigStart.z,
            };
            const magnitude = Math.hypot(dBase.x, dBase.y, dBase.z);
            expect(magnitude).toBeGreaterThan(0.1);
            expect(dBig.x).toBeCloseTo(20 * dBase.x, 9);
            expect(dBig.y).toBeCloseTo(20 * dBase.y, 9);
            expect(dBig.z).toBeCloseTo(20 * dBase.z, 9);
        });
    }

    it("keeps target at the same offset from position as the library does", () => {
        const baseCam = newCamera();
        const baseScene = makeScene();
        const baseCanvas = makeCanvas();
        attachFreeControl(baseCam, baseCanvas as any, baseScene);
        const bigCam = newCamera();
        const bigScene = makeScene();
        const bigCanvas = makeCanvas();
        attachBigWorldFly(bigCam, bigCanvas as any, bigScene);

        baseCanvas.dispatch("keydown", { code: "KeyW" });
        bigCanvas.dispatch("keydown", { code: "KeyW" });
        for (let i = 0; i < 30; i++) {
            frame(baseScene);
            frame(bigScene);
        }
        const baseFwd = { x: baseCam.target.x - baseCam.position.x, y: baseCam.target.y - baseCam.position.y, z: baseCam.target.z - baseCam.position.z };
        const bigFwd = { x: bigCam.target.x - bigCam.position.x, y: bigCam.target.y - bigCam.position.y, z: bigCam.target.z - bigCam.position.z };
        expect(bigFwd.x).toBeCloseTo(baseFwd.x, 9);
        expect(bigFwd.y).toBeCloseTo(baseFwd.y, 9);
        expect(bigFwd.z).toBeCloseTo(baseFwd.z, 9);
    });

    it("leaves mouse look bit-for-bit identical to the library, for short and long drags", () => {
        for (const dragPx of [200, 3000]) {
            const baseCam = newCamera();
            const baseScene = makeScene();
            const baseCanvas = makeCanvas();
            attachFreeControl(baseCam, baseCanvas as any, baseScene);
            const bigCam = newCamera();
            const bigScene = makeScene();
            const bigCanvas = makeCanvas();
            attachBigWorldFly(bigCam, bigCanvas as any, bigScene);

            for (const [canvas, scene] of [
                [baseCanvas, baseScene],
                [bigCanvas, bigScene],
            ] as const) {
                canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
                canvas.dispatch("pointermove", { clientX: 100 + dragPx, clientY: 100 + dragPx / 3 });
                canvas.dispatch("pointerup", { pointerId: 1 });
                for (let i = 0; i < 300; i++) frame(scene);
            }

            expect(bigCam.target.x).toBe(baseCam.target.x);
            expect(bigCam.target.y).toBe(baseCam.target.y);
            expect(bigCam.target.z).toBe(baseCam.target.z);
            expect(bigCam.position.x).toBe(baseCam.position.x);
        }
    });

    it("does not scale a position change the app makes between frames", () => {
        const scene = makeScene();
        const canvas = makeCanvas();
        const cam = newCamera();
        attachBigWorldFly(cam, canvas as any, scene);
        frame(scene);
        cam.position.x = 500;
        cam.position.y = 60;
        cam.position.z = 700;
        frame(scene);
        expect(cam.position.x).toBe(500);
        expect(cam.position.y).toBe(60);
        expect(cam.position.z).toBe(700);
    });

    it("removes every listener and every per-frame hook on cleanup", () => {
        const scene = makeScene();
        const canvas = makeCanvas();
        const cam = newCamera();
        const cleanup = attachBigWorldFly(cam, canvas as any, scene);
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBeGreaterThan(0);

        cleanup();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);

        const before = pos(cam);
        canvas.dispatch("keydown", { code: "KeyW" });
        frame(scene);
        frame(scene);
        expect(cam.position.x).toBe(before.x);
        expect(cam.position.y).toBe(before.y);
        expect(cam.position.z).toBe(before.z);

        // Calling cleanup again must be harmless.
        expect(() => cleanup()).not.toThrow();
    });
});
