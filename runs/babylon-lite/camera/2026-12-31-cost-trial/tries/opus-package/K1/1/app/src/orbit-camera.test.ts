import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createOrbitCamera } from "./orbit-camera.ts";

type Listener = (e: any) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const attrs = new Map<string, string>();
    const canvas = {
        tabIndex: -1,
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        hasAttribute: (n: string) => attrs.has(n),
        setAttribute: (n: string, v: string) => void attrs.set(n, v),
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: any) {
            for (const fn of listeners.get(type) ?? []) fn({ preventDefault() {}, ...e });
        },
        count: (type: string) => listeners.get(type)?.size ?? 0,
    };
    return canvas;
}

function fakeScene() {
    const disposers: (() => void)[] = [];
    return {
        scene: { _beforeRender: [] as (() => void)[], _disposables: disposers } as unknown as SceneContext & {
            _beforeRender: (() => void)[];
        },
        disposers,
    };
}

describe("createOrbitCamera", () => {
    it("orbits the origin at radius 10", () => {
        const canvas = fakeCanvas();
        const { scene } = fakeScene();
        const cam = createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene);
        expect(cam.radius).toBe(10);
        expect([cam.target.x, cam.target.y, cam.target.z]).toEqual([0, 0, 0]);
    });

    it("attaches pointer, wheel, touch and keyboard listeners", () => {
        const canvas = fakeCanvas();
        const { scene } = fakeScene();
        createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene);
        for (const t of ["pointerdown", "pointermove", "pointerup", "wheel", "keydown", "keyup"]) {
            expect(canvas.count(t), t).toBeGreaterThan(0);
        }
        expect(canvas.tabIndex).toBe(0); // focusable so it can receive key events
    });

    it("turns the camera with the arrow keys", () => {
        const canvas = fakeCanvas();
        const { scene } = fakeScene();
        const cam = createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene);
        const alpha0 = cam.alpha;
        canvas.dispatch("keydown", { code: "ArrowRight", ctrlKey: false, altKey: false, metaKey: false });
        for (const fn of scene._beforeRender) fn();
        expect(cam.alpha).not.toBe(alpha0);
    });

    it("registers a scene-dispose hook that detaches the canvas listeners", () => {
        const canvas = fakeCanvas();
        const { scene, disposers } = fakeScene();
        createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene);
        expect(disposers.length).toBe(1);
        disposers[0]();
        expect(canvas.count("pointerdown")).toBe(0);
        expect(canvas.count("keydown")).toBe(0);
    });
});
