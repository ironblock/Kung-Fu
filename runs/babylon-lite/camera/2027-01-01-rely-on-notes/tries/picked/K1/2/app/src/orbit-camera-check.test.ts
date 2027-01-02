import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createOrbitCamera } from "./orbit-camera";

function fakeCanvas() {
    const listeners = new Map<string, Set<unknown>>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: (_name: string) => false,
        addEventListener(ev: string, h: unknown) {
            if (!listeners.has(ev)) listeners.set(ev, new Set());
            listeners.get(ev)!.add(h);
        },
        removeEventListener(ev: string, h: unknown) {
            listeners.get(ev)?.delete(h);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(ev: string, e: object) {
            for (const h of listeners.get(ev) ?? []) (h as (e: object) => void)(e);
        },
        listenerCount: (ev: string) => listeners.get(ev)?.size ?? 0,
    };
    return canvas;
}

describe("createOrbitCamera (temporary check)", () => {
    it("builds the camera, wires controls, and responds to arrow keys", () => {
        const canvas = fakeCanvas();
        const scene = { _beforeRender: [] as Array<() => void> } as unknown as SceneContext;
        const cam = createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene);

        expect(cam.radius).toBe(10);
        expect([cam.target.x, cam.target.y, cam.target.z]).toEqual([0, 0, 0]);
        expect(canvas.tabIndex).toBe(0);
        expect(canvas.listenerCount("pointerdown")).toBe(1);
        expect(canvas.listenerCount("keydown")).toBe(1);
        expect(scene._beforeRender.length).toBe(1);

        const alpha0 = cam.alpha;
        scene._beforeRender[0]();
        expect(cam.alpha).toBe(alpha0);

        canvas.dispatch("keydown", { code: "ArrowLeft", ctrlKey: false, altKey: false, metaKey: false, preventDefault() {} });
        scene._beforeRender[0]();
        expect(cam.alpha).not.toBe(alpha0);
    });
});
