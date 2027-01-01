import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createOrbitCamera } from "./orbit-camera.ts";

type Listener = (e: any) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const attrs = new Set<string>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: (name: string) => attrs.has(name),
        addEventListener: (type: string, fn: Listener) => {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener: (type: string, fn: Listener) => listeners.get(type)?.delete(fn),
        setPointerCapture: () => {},
        releasePointerCapture: () => {},
        dispatch: (type: string, e: any) => listeners.get(type)?.forEach((fn) => fn(e)),
        count: (type: string) => listeners.get(type)?.size ?? 0,
    };
    return canvas;
}

function fakeScene() {
    return { _beforeRender: [] as Array<() => void>, _disposables: [] as Array<() => void> };
}

const key = (code: string) => ({ code, ctrlKey: false, altKey: false, metaKey: false, preventDefault() {} });

describe("createOrbitCamera", () => {
    it("looks at the origin from 10 units away", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const cam = createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        expect(cam.radius).toBe(10);
        expect({ x: cam.target.x, y: cam.target.y, z: cam.target.z }).toEqual({ x: 0, y: 0, z: 0 });
    });

    it("attaches pointer, touch and keyboard controls", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        for (const ev of ["pointerdown", "pointermove", "pointerup", "wheel", "touchstart", "touchmove", "touchend", "keydown", "keyup"]) {
            expect(canvas.count(ev), ev).toBe(1);
        }
        expect(canvas.tabIndex).toBe(0);
        expect(scene._beforeRender.length).toBe(1);
    });

    it("rotates the camera while an arrow key is held", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const cam = createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        const alpha0 = cam.alpha;
        canvas.dispatch("keydown", key("ArrowRight"));
        scene._beforeRender.forEach((f) => f());
        expect(cam.alpha).not.toBe(alpha0);
        canvas.dispatch("keyup", key("ArrowRight"));
    });

    it("removes its listeners when the scene is disposed", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        expect(scene._disposables.length).toBe(1);
        scene._disposables.forEach((f) => f());
        expect(canvas.count("keydown")).toBe(0);
        expect(canvas.count("pointerdown")).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
