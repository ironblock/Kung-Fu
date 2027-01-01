// Checks what `await interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 })`
// does when attachControl(camera, canvas, scene) is on the same scene.
import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera, interpolateArcRotateCamera } from "@babylonjs/lite";

function setup() {
    const scene: any = { _beforeRender: [] as ((d: number) => void)[] };
    const handlers: Record<string, (e: any) => void> = {};
    const canvas: any = {
        addEventListener: (ev: string, fn: (e: any) => void) => (handlers[ev] = fn),
        removeEventListener() {},
        setPointerCapture() {},
        releasePointerCapture() {},
    };
    const camera: any = createArcRotateCamera(1.2, 1, 10, { x: 0, y: 0, z: 0 });
    attachControl(camera, canvas, scene);
    // Same loop as scene-core: `for (const cb of ctx._beforeRender) cb(d)`.
    const frame = () => {
        for (const cb of scene._beforeRender) cb(16);
    };
    return { scene, handlers, camera, frame };
}

const tick = () => new Promise((r) => setTimeout(r, 0));
function watch(p: Promise<void>) {
    const s = { v: "pending" };
    p.then(
        () => (s.v = "resolves"),
        () => (s.v = "rejects"),
    );
    return s;
}

describe("goHome", () => {
    it("(a) camera coasting when the call is made", async () => {
        const { scene, handlers: h, camera, frame } = setup();
        h.pointerdown({ pointerId: 1, button: 0, pointerType: "mouse", clientX: 0, clientY: 0 });
        for (let i = 1; i <= 5; i++) {
            h.pointermove({ clientX: i * 30, clientY: i * 5 });
            frame();
        }
        h.pointerup({ pointerId: 1 });
        frame();
        expect(camera.inertialAlphaOffset).not.toBe(0);
        const s = watch(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 5000 && s.v === "pending"; i++) {
            frame();
            await tick();
        }
        expect(s.v).toBe("resolves");
        expect(camera.alpha).toBe(0);
        expect(camera.radius).toBe(4);
    });

    it("(b) mouse drag during the transition", async () => {
        const { scene, handlers: h, camera, frame } = setup();
        const s = watch(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 5; i++) {
            frame();
            await tick();
        }
        h.pointerdown({ pointerId: 1, button: 0, pointerType: "mouse", clientX: 0, clientY: 0 });
        h.pointermove({ clientX: 20, clientY: 3 });
        for (let i = 0; i < 5; i++) {
            frame();
            await tick();
        }
        expect(s.v).toBe("rejects");
    });

    it("(c) second goHome half way through", async () => {
        const { scene, camera, frame } = setup();
        const s1 = watch(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 7; i++) {
            frame();
            await tick();
        }
        expect(s1.v).toBe("pending");
        expect(camera.radius).toBeGreaterThan(5);
        expect(camera.radius).toBeLessThan(9);
        const s2 = watch(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 5000 && s2.v === "pending"; i++) {
            frame();
            await tick();
        }
        expect(s1.v).toBe("rejects");
        expect(s2.v).toBe("resolves");
    });
});
