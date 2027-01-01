import { describe, it, expect } from "vitest";
import { attachControl, interpolateArcRotateCamera } from "@babylonjs/lite";

// Fake scene: only the render-loop list that the library uses.
function makeScene() {
    return { _beforeRender: [] as Array<(deltaMs: number) => void> };
}

// Runs one frame the way the engine does: walk the live list with for...of.
function frame(scene: ReturnType<typeof makeScene>, deltaMs = 1000 / 60) {
    for (const cb of scene._beforeRender) cb(deltaMs);
}

// Fake canvas that records listeners so tests can dispatch pointer events.
function makeCanvas() {
    const listeners = new Map<string, Array<(e: any) => void>>();
    return {
        addEventListener(type: string, fn: (e: any) => void) {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type)!.push(fn);
        },
        removeEventListener() {},
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: any) {
            for (const fn of listeners.get(type) ?? []) fn({ preventDefault() {}, button: 0, pointerType: "mouse", pointerId: 1, ...e });
        },
    };
}

function makeCamera() {
    return {
        alpha: 2,
        beta: 1.2,
        radius: 10,
        target: { x: 0, y: 0, z: 0 },
        inertialAlphaOffset: 0,
        inertialBetaOffset: 0,
        inertialRadiusOffset: 0,
        inertialPanningX: 0,
        inertialPanningY: 0,
        inertia: 0.9,
        panningInertia: 0.9,
        angularSensibility: 1000,
        panningSensibility: 1000,
        wheelPrecision: 50,
        lowerAlphaLimit: undefined,
        upperAlphaLimit: undefined,
        lowerBetaLimit: undefined,
        upperBetaLimit: undefined,
        lowerRadiusLimit: undefined,
        upperRadiusLimit: undefined,
    } as any;
}

function track(p: Promise<void>) {
    const status = { value: "pending" as string };
    p.then(
        () => { status.value = "resolves"; },
        (e) => { status.value = "rejects (" + (e as Error).message + ")"; },
    );
    return status;
}

async function flush() {
    for (let i = 0; i < 5; i++) await Promise.resolve();
}

describe("goHome interpolation probe", () => {
    it("(a) flick, then goHome while still coasting, no further input", async () => {
        const scene = makeScene();
        const canvas = makeCanvas();
        const camera = makeCamera();
        attachControl(camera, canvas as any, scene as any);

        // Flick: pointerdown, a few moves, pointerup.
        canvas.dispatch("pointerdown", { clientX: 100, clientY: 100 });
        for (let i = 1; i <= 5; i++) canvas.dispatch("pointermove", { clientX: 100 + i * 20, clientY: 100 });
        canvas.dispatch("pointerup", { clientX: 200, clientY: 100 });

        // One frame of coasting, then goHome while inertia is still non-zero.
        frame(scene);
        expect(camera.inertialAlphaOffset).not.toBe(0);

        const status = track(interpolateArcRotateCamera(camera, scene as any, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 2000 && status.value === "pending"; i++) {
            frame(scene);
            await flush();
        }
        console.log("(a) ->", status.value, "| alpha", camera.alpha.toFixed(4), "radius", camera.radius.toFixed(4));
        expect(status.value).toBe("resolves");
    });

    it("(b) goHome under way, then mouse drag", async () => {
        const scene = makeScene();
        const canvas = makeCanvas();
        const camera = makeCamera();
        attachControl(camera, canvas as any, scene as any);

        const status = track(interpolateArcRotateCamera(camera, scene as any, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 5; i++) { frame(scene); await flush(); }
        expect(status.value).toBe("pending");

        canvas.dispatch("pointerdown", { clientX: 100, clientY: 100 });
        canvas.dispatch("pointermove", { clientX: 130, clientY: 100 });
        for (let i = 0; i < 2000 && status.value === "pending"; i++) {
            frame(scene);
            await flush();
        }
        console.log("(b) ->", status.value);
        expect(status.value.startsWith("rejects")).toBe(true);
    });

    it("(c) second goHome while first is half way", async () => {
        const scene = makeScene();
        const camera = makeCamera();

        const first = track(interpolateArcRotateCamera(camera, scene as any, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 2000 && camera.radius > 7; i++) { frame(scene); await flush(); }
        console.log("(c) radius at second call:", camera.radius.toFixed(3), "first status:", first.value);

        const second = track(interpolateArcRotateCamera(camera, scene as any, { alpha: 0, radius: 4 }));
        for (let i = 0; i < 2000 && second.value === "pending"; i++) { frame(scene); await flush(); }
        console.log("(c) first ->", first.value, "| second ->", second.value);
        expect(first.value.startsWith("rejects")).toBe(true);
        expect(second.value).toBe("resolves");
    });
});
