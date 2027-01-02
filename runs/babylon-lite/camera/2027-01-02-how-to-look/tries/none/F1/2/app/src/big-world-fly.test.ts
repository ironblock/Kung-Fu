import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (event: unknown) => void;

/** Minimal canvas stand-in: records listeners so tests can dispatch events and count them. */
class FakeCanvas {
    readonly listeners = new Map<string, Set<Listener>>();
    tabIndex = -1;
    hasAttribute(_name: string): boolean {
        return false;
    }
    setPointerCapture(_id: number): void {}
    releasePointerCapture(_id: number): void {}
    addEventListener(type: string, fn: Listener): void {
        let set = this.listeners.get(type);
        if (!set) this.listeners.set(type, (set = new Set()));
        set.add(fn);
    }
    removeEventListener(type: string, fn: Listener): void {
        this.listeners.get(type)?.delete(fn);
    }
    dispatch(type: string, event: unknown): void {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(event);
    }
    listenerCount(): number {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
}

type Hook = (deltaMs: number) => void;

/** Fake scene: only the per-frame hook list matters to the controls. */
function makeScene(): { scene: SceneContext; hooks: Hook[] } {
    const hooks: Hook[] = [];
    return { scene: { _beforeRender: hooks } as unknown as SceneContext, hooks };
}

function frame(hooks: Hook[], deltaMs = 16): void {
    for (const cb of [...hooks]) cb(deltaMs);
}

function keyDown(canvas: FakeCanvas, code: string): void {
    canvas.dispatch("keydown", { code });
}

function keyUp(canvas: FakeCanvas, code: string): void {
    canvas.dispatch("keyup", { code });
}

/** Hold a key for `holdFrames`, then release and keep running until the inertia tail settles. */
function runHold(hooks: Hook[], canvas: FakeCanvas, code: string, holdFrames: number): void {
    keyDown(canvas, code);
    for (let i = 0; i < holdFrames; i++) frame(hooks);
    keyUp(canvas, code);
    for (let i = 0; i < 600; i++) frame(hooks);
}

function pos(camera: FreeCamera): [number, number, number] {
    return [camera.position.x, camera.position.y, camera.position.z];
}

function delta(camera: FreeCamera, start: [number, number, number]): [number, number, number] {
    const [x, y, z] = pos(camera);
    return [x - start[0], y - start[1], z - start[2]];
}

describe("attachBigWorldFly", () => {
    const movementKeys = [
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Space",
        "PageUp",
        "ShiftLeft",
        "ShiftRight",
        "PageDown",
    ];

    for (const code of movementKeys) {
        it(`moves 20x the library default while ${code} is held`, () => {
            const refCanvas = new FakeCanvas();
            const refScene = makeScene();
            const refCam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
            const detachRef = attachFreeControl(refCam, refCanvas as unknown as HTMLCanvasElement, refScene.scene);

            const fastCanvas = new FakeCanvas();
            const fastScene = makeScene();
            const fastCam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
            const detachFast = attachBigWorldFly(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

            const refStart = pos(refCam);
            const fastStart = pos(fastCam);
            runHold(refScene.hooks, refCanvas, code, 30);
            runHold(fastScene.hooks, fastCanvas, code, 30);

            const refD = delta(refCam, refStart);
            const fastD = delta(fastCam, fastStart);
            const magnitude = Math.hypot(...refD);
            expect(magnitude).toBeGreaterThan(0);
            for (let i = 0; i < 3; i++) {
                expect(fastD[i]).toBeCloseTo(20 * refD[i], 6);
            }

            detachRef();
            detachFast();
        });
    }

    it("leaves mouse look identical to the library default", () => {
        const refCanvas = new FakeCanvas();
        const refScene = makeScene();
        const refCam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const detachRef = attachFreeControl(refCam, refCanvas as unknown as HTMLCanvasElement, refScene.scene);

        const fastCanvas = new FakeCanvas();
        const fastScene = makeScene();
        const fastCam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const detachFast = attachBigWorldFly(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

        const drag = (canvas: FakeCanvas, hooks: Hook[]) => {
            canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
            const steps = [
                [140, 90],
                [260, 60],
                [300, 140],
                [120, 200],
            ];
            for (const [x, y] of steps) {
                canvas.dispatch("pointermove", { pointerId: 1, clientX: x, clientY: y });
                frame(hooks);
            }
            canvas.dispatch("pointerup", { pointerId: 1 });
            for (let i = 0; i < 1000; i++) frame(hooks);
        };

        drag(refCanvas, refScene.hooks);
        drag(fastCanvas, fastScene.hooks);

        expect(fastCam._yaw).toBe(refCam._yaw);
        expect(fastCam._pitch).toBe(refCam._pitch);
        expect(fastCam.target.x).toBeCloseTo(refCam.target.x, 9);
        expect(fastCam.target.y).toBeCloseTo(refCam.target.y, 9);
        expect(fastCam.target.z).toBeCloseTo(refCam.target.z, 9);
        expect(pos(fastCam)).toEqual(pos(refCam));

        detachRef();
        detachFast();
    });

    it("keeps the look direction consistent with the position while moving", () => {
        const canvas = new FakeCanvas();
        const { scene, hooks } = makeScene();
        const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);

        runHold(hooks, canvas, "KeyD", 20);
        const dx = cam.target.x - cam.position.x;
        const dy = cam.target.y - cam.position.y;
        const dz = cam.target.z - cam.position.z;
        expect(Math.hypot(dx, dy, dz)).toBeCloseTo(1, 6);

        detach();
    });

    it("removes its listeners and per-frame hooks on cleanup", () => {
        const canvas = new FakeCanvas();
        const { scene, hooks } = makeScene();
        const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });

        const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(hooks.length).toBeGreaterThan(0);

        detach();
        expect(canvas.listenerCount()).toBe(0);
        expect(hooks.length).toBe(0);

        const before = pos(cam);
        keyDown(canvas, "KeyW");
        frame(hooks);
        expect(pos(cam)).toEqual(before);
    });
});
