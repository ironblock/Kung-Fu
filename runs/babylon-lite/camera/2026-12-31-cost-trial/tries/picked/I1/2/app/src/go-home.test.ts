import { describe, expect, it } from "vitest";
import { attachControl, interpolateArcRotateCamera } from "@babylonjs/lite";

// Minimal stand-ins: the library only needs these members for this path.
function makeCamera() {
    return {
        alpha: 1,
        beta: 1.2,
        radius: 10,
        target: { x: 0, y: 0, z: 0 },
        inertia: 0.9,
        panningInertia: 0.9,
        angularSensibility: 1000,
        panningSensibility: 1000,
        wheelPrecision: 50,
        inertialAlphaOffset: 0,
        inertialBetaOffset: 0,
        inertialRadiusOffset: 0,
        inertialPanningX: 0,
        inertialPanningY: 0,
        lowerAlphaLimit: undefined,
        upperAlphaLimit: undefined,
        lowerBetaLimit: undefined,
        upperBetaLimit: undefined,
        lowerRadiusLimit: undefined,
        upperRadiusLimit: undefined,
    } as any;
}

function makeScene() {
    return { _beforeRender: [] as Array<(ms: number) => unknown> } as any;
}

function makeCanvas() {
    const listeners = new Map<string, Array<(e: any) => void>>();
    return {
        addEventListener(type: string, h: (e: any) => void) {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type)!.push(h);
        },
        removeEventListener(type: string, h: (e: any) => void) {
            const arr = listeners.get(type);
            if (arr) listeners.set(type, arr.filter((x) => x !== h));
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: any) {
            for (const h of listeners.get(type) ?? []) h(e);
        },
    } as any;
}

// Mirrors the engine: walk _beforeRender with a live for...of loop each frame.
function runFrames(scene: any, n: number) {
    for (let i = 0; i < n; i++) {
        for (const cb of scene._beforeRender) cb(16);
    }
}

function track(p: Promise<void>) {
    const state = { outcome: "pending" as "pending" | "resolves" | "rejects" };
    p.then(
        () => (state.outcome = "resolves"),
        () => (state.outcome = "rejects"),
    );
    return state;
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("goHome await behaviour (Babylon Lite 1.39.0)", () => {
    it("(a) camera coasting from a flick, no input after goHome -> resolves", async () => {
        const camera = makeCamera();
        const scene = makeScene();
        const canvas = makeCanvas();
        attachControl(camera, canvas, scene);

        // Flick: inertia is still pending when goHome is called.
        camera.inertialAlphaOffset = 0.05;
        camera.inertialBetaOffset = -0.02;
        camera.inertialRadiusOffset = 0.3;

        const state = track(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        runFrames(scene, 600);
        await flush();
        expect(state.outcome).toBe("resolves");
        expect(camera.alpha).toBe(0);
        expect(camera.radius).toBe(4);
    });

    it("(b) user drags with the mouse during the transition -> rejects", async () => {
        const camera = makeCamera();
        const scene = makeScene();
        const canvas = makeCanvas();
        attachControl(camera, canvas, scene);

        const state = track(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        runFrames(scene, 3); // transition under way

        canvas.dispatch("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 100, clientY: 100 });
        canvas.dispatch("pointermove", { pointerId: 1, clientX: 140, clientY: 100 });
        runFrames(scene, 1);
        await flush();
        expect(state.outcome).toBe("rejects");
    });

    it("(c) second goHome at half way -> first call rejects, second resolves", async () => {
        const camera = makeCamera();
        const scene = makeScene();
        const canvas = makeCanvas();
        attachControl(camera, canvas, scene);

        const first = track(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        runFrames(scene, 10); // about half way
        const second = track(interpolateArcRotateCamera(camera, scene, { alpha: 0, radius: 4 }));
        runFrames(scene, 600);
        await flush();
        expect(first.outcome).toBe("rejects");
        expect(second.outcome).toBe("resolves");
    });
});
