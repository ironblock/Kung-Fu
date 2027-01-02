import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough";

// Minimal stand-ins: the controls only use add/removeEventListener, pointer capture, tabIndex,
// and scene._beforeRender.
class FakeCanvas extends EventTarget {
    tabIndex = -1;
    hasAttribute(_name: string): boolean {
        return false;
    }
    setPointerCapture(_id: number): void {}
    releasePointerCapture(_id: number): void {}
}

function makeEnv() {
    const canvas = new FakeCanvas();
    const scene = { _beforeRender: [] as Array<(ms: number) => void>, camera: null } as unknown as SceneContext & {
        _beforeRender: Array<(ms: number) => void>;
    };
    const frame = (ms = 16) => {
        for (const fn of [...scene._beforeRender]) fn(ms);
    };
    const key = (type: "keydown" | "keyup", code: string) => {
        canvas.dispatchEvent(Object.assign(new Event(type), { code }));
    };
    const pointer = (type: string, clientX: number, clientY: number) => {
        canvas.dispatchEvent(Object.assign(new Event(type), { button: 0, pointerId: 1, clientX, clientY }));
    };
    return { canvas, scene, frame, key, pointer };
}

type Angles = { _yaw: number; _pitch: number };

describe("createWalkthrough", () => {
    it("starts at eye looking at target and is the scene camera", () => {
        const { canvas, scene } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 13 });
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position).toMatchObject({ x: 1, y: 2, z: 3 });
        expect(w.camera.target).toMatchObject({ x: 1, y: 2, z: 13 });
        w.dispose();
    });

    it("jumpTo moves the eye and target", () => {
        const { canvas, scene } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 5, y: 2, z: -3 }, { x: 8, y: 2, z: 1 });
        expect(w.camera.position).toMatchObject({ x: 5, y: 2, z: -3 });
        expect(w.camera.target).toMatchObject({ x: 8, y: 2, z: 1 });
        w.dispose();
    });

    it("W after a jump flies toward the new target", () => {
        const { canvas, scene, frame, key } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 5, y: 2, z: -3 }, { x: 8, y: 2, z: 1 }); // direction (3, 0, 4) / 5
        key("keydown", "KeyW");
        frame();
        key("keyup", "KeyW");
        const dx = w.camera.position.x - 5;
        const dy = w.camera.position.y - 2;
        const dz = w.camera.position.z + 3;
        expect(dx).toBeGreaterThan(0);
        expect(dz).toBeGreaterThan(0);
        expect(dy).toBeCloseTo(0, 12);
        expect(dx / dz).toBeCloseTo(3 / 4, 9);
        w.dispose();
    });

    it("a small drag after a jump turns the view from the new target", () => {
        const { canvas, scene, frame, pointer } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }); // looking along +Z
        pointer("pointerdown", 0, 0);
        pointer("pointermove", 100, 0); // 100 px / angularSensitivity 2000 = 0.05 rad
        frame();
        pointer("pointerup", 100, 0);
        const t = w.camera.target;
        expect(w.camera.position).toMatchObject({ x: 0, y: 0, z: 0 });
        expect(t.x).toBeCloseTo(Math.sin(0.05), 9);
        expect(t.y).toBeCloseTo(0, 9);
        expect(t.z).toBeCloseTo(Math.cos(0.05), 9);
        w.dispose();
    });

    it("a jump drops drift left over from the previous view", () => {
        const { canvas, scene, frame, key } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        key("keydown", "KeyW");
        for (let i = 0; i < 10; i++) frame();
        key("keyup", "KeyW");
        w.jumpTo({ x: 20, y: 0, z: 0 }, { x: 20, y: 0, z: 10 });
        for (let i = 0; i < 30; i++) frame();
        expect(w.camera.position).toMatchObject({ x: 20, y: 0, z: 0 });
        w.dispose();
    });

    it("a near-vertical jump keeps the target finite", () => {
        const { canvas, scene, frame, key } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 100, z: 0 });
        key("keydown", "KeyW");
        frame();
        const t = w.camera.target;
        expect(Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.z)).toBe(true);
        w.dispose();
    });

    it("dispose removes the frame hook and canvas controls", () => {
        const { canvas, scene, frame, key, pointer } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.dispose();
        w.dispose(); // idempotent
        expect(scene._beforeRender.length).toBe(0);
        const before = { ...w.camera.position };
        const targetBefore = { ...w.camera.target };
        key("keydown", "KeyW");
        pointer("pointerdown", 0, 0);
        pointer("pointermove", 200, 50);
        frame();
        expect(w.camera.position).toMatchObject(before);
        expect(w.camera.target).toMatchObject(targetBefore);
    });
});

describe("library camera behaviour the walkthrough relies on", () => {
    it("note 2: createFreeCamera sets _yaw = atan2(dx, dz), and writing _yaw alone does not move the view", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 4 }) as unknown as Angles & {
            target: { x: number; y: number; z: number };
        };
        expect(cam._yaw).toBeCloseTo(Math.atan2(3, 4), 12);
        const target = { ...cam.target };
        cam._yaw = 1.0;
        expect(cam.target).toMatchObject(target);
    });

    it("note 1: a hand-set target is replaced on the next key move, 1 unit ahead of position", () => {
        const { canvas, scene, frame, key } = makeEnv();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.camera.target.set(100, 50, -20);
        key("keydown", "KeyW");
        frame();
        const p = w.camera.position;
        const t = w.camera.target;
        const dist = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z);
        expect(dist).toBeCloseTo(1, 9);
        expect(t.x).not.toBeCloseTo(100, 3);
        w.dispose();
    });
});
