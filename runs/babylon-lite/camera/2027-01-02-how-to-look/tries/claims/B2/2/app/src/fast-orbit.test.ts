import { describe, it, expect } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

// Minimal DOM-ish canvas: an EventTarget with the pointer-capture stubs the controls may call.
class FakeCanvas extends EventTarget {
    width = 800;
    height = 600;
    clientWidth = 800;
    clientHeight = 600;
    style = {};
    setPointerCapture() {}
    releasePointerCapture() {}
    hasPointerCapture() { return false; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0, toJSON() {} }; }
}

function makeScene() {
    return { _beforeRender: [] as Array<() => void> };
}

function pointer(canvas: FakeCanvas, type: string, x: number, y: number) {
    const ev = new Event(type) as Event & Record<string, unknown>;
    Object.assign(ev, { clientX: x, clientY: y, offsetX: x, offsetY: y, button: 0, buttons: type === "pointerup" ? 0 : 1, pointerId: 1, pointerType: "mouse", preventDefault() {}, stopPropagation() {} });
    canvas.dispatchEvent(ev);
}

function drag(canvas: FakeCanvas, dx: number, dy: number) {
    pointer(canvas, "pointerdown", 100, 100);
    pointer(canvas, "pointermove", 100 + dx, 100 + dy);
    pointer(canvas, "pointerup", 100 + dx, 100 + dy);
}

describe("attachFastOrbit", () => {
    it("drags turn the camera exactly twice as far as the library default", () => {
        const defCam = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 } as never);
        const fastCam = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 } as never);
        const defCanvas = new FakeCanvas();
        const fastCanvas = new FakeCanvas();

        const detachDef = attachControl(defCam, defCanvas as unknown as HTMLCanvasElement, undefined);
        const detachFast = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, makeScene() as unknown as SceneContext);

        drag(defCanvas, 20, 10);
        drag(fastCanvas, 20, 10);

        expect(defCam.inertialAlphaOffset).not.toBe(0);
        expect(fastCam.inertialAlphaOffset / defCam.inertialAlphaOffset).toBeCloseTo(2, 6);
        expect(fastCam.inertialBetaOffset / defCam.inertialBetaOffset).toBeCloseTo(2, 6);

        detachDef();
        detachFast();
    });

    it("restores sensibility and stops reacting after cleanup", () => {
        const cam = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 } as never);
        const before = cam.angularSensibility;
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        expect(cam.angularSensibility).toBeCloseTo(before / 2, 9);
        expect(scene._beforeRender.length).toBe(1);
        detach();
        detach(); // idempotent
        expect(cam.angularSensibility).toBe(before);
        expect(scene._beforeRender.length).toBe(0);
        drag(canvas, 50, 50);
        expect(cam.inertialAlphaOffset).toBe(0);
        expect(cam.inertialBetaOffset).toBe(0);
    });
});
