import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(type: string, h: Handler) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(h);
        },
        removeEventListener(type: string, h: Handler) {
            listeners.get(type)?.delete(h);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: any) {
            for (const h of [...(listeners.get(type) ?? [])]) h({ preventDefault() {}, pointerId: 1, ...e });
        },
        listenerCount() {
            let n = 0;
            for (const s of listeners.values()) n += s.size;
            return n;
        },
    };
    return canvas;
}

function makeScene() {
    return { _beforeRender: [] as Array<() => void> } as unknown as SceneContext & { _beforeRender: Array<() => void> };
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.2, 10, { x: 0, y: 0, z: 0 });
}

function frames(scene: { _beforeRender: Array<() => void> }, n: number) {
    for (let i = 0; i < n; i++) for (const f of [...scene._beforeRender]) f();
}

function drag(canvas: ReturnType<typeof makeCanvas>, button: number, pointerType: string, dx: number, dy: number) {
    canvas.dispatch("pointerdown", { button, pointerType, clientX: 100, clientY: 100 });
    canvas.dispatch("pointermove", { button, pointerType, clientX: 100 + dx, clientY: 100 + dy });
    canvas.dispatch("pointerup", { button, pointerType, clientX: 100 + dx, clientY: 100 + dy });
}

describe("attachFastOrbit", () => {
    it("turns a mouse drag exactly twice as far as the default controls, including the glide", () => {
        const canvasA = makeCanvas();
        const sceneA = makeScene();
        const camA = makeCamera();
        attachControl(camA, canvasA as any, sceneA);

        const canvasB = makeCanvas();
        const sceneB = makeScene();
        const camB = makeCamera();
        const detach = attachFastOrbit(camB, canvasB as any, sceneB);

        drag(canvasA, 0, "mouse", 40, -30);
        drag(canvasB, 0, "mouse", 40, -30);

        let totalAlphaA = 0, totalBetaA = 0, totalAlphaB = 0, totalBetaB = 0;
        for (let i = 0; i < 120; i++) {
            const aA = camA.alpha, bA = camA.beta, aB = camB.alpha, bB = camB.beta;
            frames(sceneA, 1);
            frames(sceneB, 1);
            const dAlphaA = camA.alpha - aA, dBetaA = camA.beta - bA;
            const dAlphaB = camB.alpha - aB, dBetaB = camB.beta - bB;
            expect(dAlphaB).toBeCloseTo(2 * dAlphaA, 12);
            expect(dBetaB).toBeCloseTo(2 * dBetaA, 12);
            totalAlphaA += dAlphaA; totalBetaA += dBetaA;
            totalAlphaB += dAlphaB; totalBetaB += dBetaB;
        }
        expect(Math.abs(totalAlphaA)).toBeGreaterThan(0.01);
        expect(totalAlphaB).toBeCloseTo(2 * totalAlphaA, 12);
        expect(totalBetaB).toBeCloseTo(2 * totalBetaA, 12);

        detach();
    });

    it("keeps the glide exact for small flicks too (where the library's stop threshold matters)", () => {
        for (const dx of [3, 8, 20, 400]) {
            const canvasA = makeCanvas();
            const sceneA = makeScene();
            const camA = makeCamera();
            attachControl(camA, canvasA as any, sceneA);

            const canvasB = makeCanvas();
            const sceneB = makeScene();
            const camB = makeCamera();
            const detach = attachFastOrbit(camB, canvasB as any, sceneB);

            drag(canvasA, 0, "mouse", dx, 0);
            drag(canvasB, 0, "mouse", dx, 0);
            const a0 = camA.alpha, b0 = camB.alpha;
            frames(sceneA, 200);
            frames(sceneB, 200);
            expect(camB.alpha - b0).toBeCloseTo(2 * (camA.alpha - a0), 12);
            detach();
        }
    });

    it("also doubles a touch drag", () => {
        const canvasA = makeCanvas();
        const sceneA = makeScene();
        const camA = makeCamera();
        attachControl(camA, canvasA as any, sceneA);

        const canvasB = makeCanvas();
        const sceneB = makeScene();
        const camB = makeCamera();
        const detach = attachFastOrbit(camB, canvasB as any, sceneB);

        drag(canvasA, 0, "touch", -25, 60);
        drag(canvasB, 0, "touch", -25, 60);
        const a0 = camA.alpha, b0 = camB.alpha, bA0 = camA.beta, bB0 = camB.beta;
        frames(sceneA, 100);
        frames(sceneB, 100);
        expect(camB.alpha - b0).toBeCloseTo(2 * (camA.alpha - a0), 12);
        expect(camB.beta - bB0).toBeCloseTo(2 * (camA.beta - bA0), 12);
        expect(Math.abs(camA.alpha - a0)).toBeGreaterThan(0);

        detach();
    });

    it("leaves wheel zoom and right-drag pan as the library does them", () => {
        const canvasA = makeCanvas();
        const sceneA = makeScene();
        const camA = makeCamera();
        attachControl(camA, canvasA as any, sceneA);

        const canvasB = makeCanvas();
        const sceneB = makeScene();
        const camB = makeCamera();
        const detach = attachFastOrbit(camB, canvasB as any, sceneB);

        canvasA.dispatch("wheel", { deltaY: 120 });
        canvasB.dispatch("wheel", { deltaY: 120 });
        expect(camB.inertialRadiusOffset).toBe(camA.inertialRadiusOffset);
        expect(camB.inertialRadiusOffset).not.toBe(0);

        drag(canvasA, 2, "mouse", 33, 17);
        drag(canvasB, 2, "mouse", 33, 17);
        expect(camB.inertialPanningX).toBe(camA.inertialPanningX);
        expect(camB.inertialPanningY).toBe(camA.inertialPanningY);
        expect(camB.inertialAlphaOffset).toBe(0);

        detach();
    });

    it("leaves camera.angularSensibility alone", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const cam = makeCamera();
        const before = cam.angularSensibility;
        const detach = attachFastOrbit(cam, canvas as any, scene);
        expect(cam.angularSensibility).toBe(before);
        detach();
        expect(cam.angularSensibility).toBe(before);
    });

    it("keeps the doubled turn within the library's beta clamp near the pole", () => {
        const canvasA = makeCanvas();
        const sceneA = makeScene();
        const camA = createArcRotateCamera(0.5, 0.05, 10, { x: 0, y: 0, z: 0 });
        attachControl(camA, canvasA as any, sceneA);

        const canvasB = makeCanvas();
        const sceneB = makeScene();
        const camB = createArcRotateCamera(0.5, 0.05, 10, { x: 0, y: 0, z: 0 });
        const detach = attachFastOrbit(camB, canvasB as any, sceneB);

        drag(canvasA, 0, "mouse", 0, 200);
        drag(canvasB, 0, "mouse", 0, 200);
        frames(sceneA, 3);
        frames(sceneB, 3);
        expect(camA.beta).toBeCloseTo(0.01, 12);
        expect(camB.beta).toBeCloseTo(0.01, 12);
        detach();
    });

    it("on detach removes every canvas listener and frame hook, and stops the camera moving", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const cam = makeCamera();
        const detach = attachFastOrbit(cam, canvas as any, scene);

        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(3);

        detach();
        detach();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);

        const alpha = cam.alpha;
        canvas.dispatch("pointerdown", { button: 0, pointerType: "mouse", clientX: 0, clientY: 0 });
        canvas.dispatch("pointermove", { button: 0, pointerType: "mouse", clientX: 50, clientY: 0 });
        expect(cam.inertialAlphaOffset).toBe(0);
        expect(cam.alpha).toBe(alpha);
    });
});
