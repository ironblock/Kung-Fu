import { describe, expect, it } from "vitest";
import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: unknown) => void;

class FakeCanvas {
    listeners = new Map<string, Set<Listener>>();
    tabIndex = -1;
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
    fire(type: string, e: object) {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(e);
    }
    count() {
        let n = 0;
        for (const s of this.listeners.values()) n += s.size;
        return n;
    }
}

function makeCamera() {
    const target = {
        x: 0,
        y: 0,
        z: 1,
        set(x: number, y: number, z: number) {
            this.x = x;
            this.y = y;
            this.z = z;
        },
    };
    return {
        position: { x: 0, y: 0, z: 0 },
        target,
        _yaw: 0,
        _pitch: 0,
        speed: 1,
        inertia: 0.9,
        angularSensitivity: 200,
    } as unknown as FreeCamera;
}

function makeScene() {
    const scene = { _beforeRender: [] as Array<(d: number) => void> };
    const tick = (ms: number) => {
        for (const cb of [...scene._beforeRender]) cb(ms);
    };
    return { scene: scene as unknown as SceneContext, raw: scene, tick };
}

const FRAME_MS = 16;

describe("attachBigWorldFly", () => {
    const movementCodes = [
        "KeyW",
        "KeyA",
        "KeyS",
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

    for (const code of movementCodes) {
        it(`moves 20x the default per frame while ${code} is held`, () => {
            const defCam = makeCamera();
            const defCanvas = new FakeCanvas();
            const defScene = makeScene();
            attachFreeControl(defCam, defCanvas as unknown as HTMLCanvasElement, defScene.scene);

            const bigCam = makeCamera();
            const bigCanvas = new FakeCanvas();
            const bigScene = makeScene();
            attachBigWorldFly(bigCam, bigCanvas as unknown as HTMLCanvasElement, bigScene.scene);

            defCanvas.fire("keydown", { code });
            bigCanvas.fire("keydown", { code });

            for (let frame = 0; frame < 60; frame++) {
                defScene.tick(FRAME_MS);
                bigScene.tick(FRAME_MS);
                const dx = defCam.position.x, dy = defCam.position.y, dz = defCam.position.z;
                const bx = bigCam.position.x, by = bigCam.position.y, bz = bigCam.position.z;
                expect(bx).toBeCloseTo(20 * dx, 9);
                expect(by).toBeCloseTo(20 * dy, 9);
                expect(bz).toBeCloseTo(20 * dz, 9);
            }
            // Sanity: the key actually moved the camera.
            expect(Math.hypot(defCam.position.x, defCam.position.y, defCam.position.z)).toBeGreaterThan(0);
        });
    }

    it("leaves mouse look identical to the default once the drag has come to rest", () => {
        const defCam = makeCamera();
        const defCanvas = new FakeCanvas();
        const defScene = makeScene();
        attachFreeControl(defCam, defCanvas as unknown as HTMLCanvasElement, defScene.scene);

        const bigCam = makeCamera();
        const bigCanvas = new FakeCanvas();
        const bigScene = makeScene();
        attachBigWorldFly(bigCam, bigCanvas as unknown as HTMLCanvasElement, bigScene.scene);

        for (const [canvas, scene] of [
            [defCanvas, defScene],
            [bigCanvas, bigScene],
        ] as const) {
            canvas.fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
            canvas.fire("pointermove", { clientX: 160, clientY: 140 });
            canvas.fire("pointermove", { clientX: 200, clientY: 90 });
            canvas.fire("pointerup", { pointerId: 1 });
            for (let i = 0; i < 3000; i++) scene.tick(FRAME_MS);
        }

        expect(bigCam._yaw).toBeCloseTo(defCam._yaw, 12);
        expect(bigCam._pitch).toBeCloseTo(defCam._pitch, 12);
        expect(bigCam.position.x).toBeCloseTo(defCam.position.x, 12);
        expect(bigCam.position.y).toBeCloseTo(defCam.position.y, 12);
        expect(bigCam.position.z).toBeCloseTo(defCam.position.z, 12);
        expect(Math.abs(defCam._yaw)).toBeGreaterThan(0);
    });

    it("removes its listeners and per-frame update when disposed", () => {
        const cam = makeCamera();
        const canvas = new FakeCanvas();
        const sc = makeScene();
        const before = sc.raw._beforeRender.length;
        const dispose = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, sc.scene);
        expect(sc.raw._beforeRender.length).toBe(before + 1);
        expect(canvas.count()).toBeGreaterThan(0);

        dispose();
        expect(sc.raw._beforeRender.length).toBe(before);
        expect(canvas.count()).toBe(0);
    });
});
