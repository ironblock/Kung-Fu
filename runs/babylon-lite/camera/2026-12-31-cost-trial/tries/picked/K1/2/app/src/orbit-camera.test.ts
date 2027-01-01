import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createOrbitCamera } from "./orbit-camera";

/** Minimal canvas stand-in: an EventTarget with the attributes the library touches. */
class FakeCanvas extends EventTarget {
    tabIndex = -1;
    private attrs = new Set<string>();
    hasAttribute(name: string): boolean {
        return this.attrs.has(name);
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
}

/** Fake scene holding only the two lists the orbit controls use. */
function makeScene() {
    const beforeRender: Array<() => void> = [];
    const disposables: Array<() => void> = [];
    const scene = { _beforeRender: beforeRender, _disposables: disposables } as unknown as SceneContext;
    const runFrame = () => beforeRender.slice().forEach((f) => f());
    const dispose = () => disposables.slice().forEach((f) => f());
    return { scene, beforeRender, runFrame, dispose };
}

function keyEvent(type: "keydown" | "keyup", code: string): Event {
    return Object.assign(new Event(type, { cancelable: true }), { code });
}

describe("createOrbitCamera", () => {
    it("orbits the origin from 10 units away", () => {
        const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;
        const { scene } = makeScene();
        const camera = createOrbitCamera(canvas, scene);
        expect(camera.radius).toBe(10);
        expect([camera.target.x, camera.target.y, camera.target.z]).toEqual([0, 0, 0]);
    });

    it("turns the camera with held arrow keys", () => {
        const canvas = new FakeCanvas();
        const { scene, runFrame } = makeScene();
        const camera = createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.tabIndex).toBe(0);

        const alphaBefore = camera.alpha;
        canvas.dispatchEvent(keyEvent("keydown", "ArrowLeft"));
        runFrame();
        expect(camera.alpha).not.toBe(alphaBefore);

        canvas.dispatchEvent(keyEvent("keyup", "ArrowLeft"));
        // Releasing the key stops new input; inertia then decays to rest.
        for (let i = 0; i < 2000; i++) runFrame();
        const settled = camera.alpha;
        runFrame();
        expect(camera.alpha).toBe(settled);
    });

    it("detaches its canvas listeners and frame hook when the scene is disposed", () => {
        const canvas = new FakeCanvas();
        const { scene, beforeRender, dispose } = makeScene();
        const camera = createOrbitCamera(canvas as unknown as HTMLCanvasElement, scene);
        expect(beforeRender.length).toBe(1);

        dispose();
        expect(beforeRender.length).toBe(0);

        const alphaBefore = camera.alpha;
        canvas.dispatchEvent(keyEvent("keydown", "ArrowLeft"));
        expect(camera.inertialAlphaOffset).toBe(0);
        expect(camera.alpha).toBe(alphaBefore);
    });
});
