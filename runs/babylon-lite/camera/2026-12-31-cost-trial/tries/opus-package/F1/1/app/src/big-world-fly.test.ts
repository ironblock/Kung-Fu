import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly.ts";

type Hook = (deltaMs: number) => void;

class FakeCanvas extends EventTarget {
    tabIndex = -1;
    listeners = new Map<string, Set<unknown>>();
    override addEventListener(type: string, fn: EventListenerOrEventListenerObject | null, opts?: boolean | AddEventListenerOptions) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
        super.addEventListener(type, fn, opts);
    }
    override removeEventListener(type: string, fn: EventListenerOrEventListenerObject | null, opts?: boolean | EventListenerOptions) {
        this.listeners.get(type)?.delete(fn);
        super.removeEventListener(type, fn, opts);
    }
    listenerCount() {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
    setPointerCapture() {}
    releasePointerCapture() {}
    hasAttribute(name: string) {
        return name === "tabindex" && this.tabIndex >= 0;
    }
}

function rig(attach: (camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void) {
    const camera = createFreeCamera({ x: 3, y: 4, z: -10 }, { x: 0, y: 1, z: 0 });
    const canvas = new FakeCanvas();
    const hooks: Hook[] = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    const detach = attach(camera, canvas as unknown as HTMLCanvasElement, scene);
    const send = (type: string, props: Record<string, unknown>) => canvas.dispatchEvent(Object.assign(new Event(type), props));
    return {
        camera,
        canvas,
        hooks,
        detach,
        key: (type: "keydown" | "keyup", code: string) => send(type, { code }),
        pointer: (type: string, x: number, y: number) => send(type, { button: 0, pointerId: 1, clientX: x, clientY: y }),
        frames(n: number, dt = 16) {
            for (let i = 0; i < n; i++) for (const cb of [...hooks]) cb(dt);
        },
        pos: () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z }),
        look: () => ({ yaw: (camera as any)._yaw as number, pitch: (camera as any)._pitch as number }),
    };
}

const MOVE_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown"];

describe("attachBigWorldFly", () => {
    for (const code of MOVE_KEYS) {
        it(`${code} moves 20x as far as the default, while held and after coasting to rest`, () => {
            const base = rig(attachFreeControl);
            const fast = rig(attachBigWorldFly);
            const start = base.pos();
            for (const r of [base, fast]) {
                r.key("keydown", code);
                r.frames(30);
            }
            const heldBase = base.pos();
            const heldFast = fast.pos();
            for (const axis of ["x", "y", "z"] as const) {
                expect(heldFast[axis] - start[axis]).toBeCloseTo(20 * (heldBase[axis] - start[axis]), 9);
            }
            for (const r of [base, fast]) {
                r.key("keyup", code);
                r.frames(500);
            }
            const endBase = base.pos();
            const endFast = fast.pos();
            expect(Math.hypot(endBase.x - start.x, endBase.y - start.y, endBase.z - start.z)).toBeGreaterThan(0);
            for (const axis of ["x", "y", "z"] as const) {
                expect(endFast[axis] - start[axis]).toBeCloseTo(20 * (endBase[axis] - start[axis]), 9);
            }
        });
    }

    it("mouse look turns exactly as the default", () => {
        const base = rig(attachFreeControl);
        const fast = rig(attachBigWorldFly);
        const startLook = base.look();
        for (const r of [base, fast]) {
            r.pointer("pointerdown", 100, 100);
            r.pointer("pointermove", 160, 130);
            r.frames(3);
            r.pointer("pointermove", 90, 70);
            r.pointer("pointerup", 90, 70);
            r.frames(500);
        }
        expect(fast.look().yaw).toBe(base.look().yaw);
        expect(fast.look().pitch).toBe(base.look().pitch);
        expect(fast.look().yaw).not.toBe(startLook.yaw);
        expect(fast.look().pitch).not.toBe(startLook.pitch);
        expect(fast.pos()).toEqual(base.pos());
        expect(fast.camera.target.x).toBe(base.camera.target.x);
        expect(fast.camera.target.y).toBe(base.camera.target.y);
        expect(fast.camera.target.z).toBe(base.camera.target.z);
    });

    it("turning while moving matches the default, with movement scaled 20x", () => {
        const base = rig(attachFreeControl);
        const fast = rig(attachBigWorldFly);
        const start = base.pos();
        for (const r of [base, fast]) {
            r.key("keydown", "KeyW");
            r.pointer("pointerdown", 0, 0);
            for (let i = 1; i <= 20; i++) {
                r.pointer("pointermove", i * 7, i * 2);
                r.frames(1);
            }
            r.pointer("pointerup", 140, 40);
            r.key("keyup", "KeyW");
            r.frames(500);
        }
        expect(fast.look()).toEqual(base.look());
        for (const axis of ["x", "y", "z"] as const) {
            expect(fast.pos()[axis] - start[axis]).toBeCloseTo(20 * (base.pos()[axis] - start[axis]), 9);
        }
    });

    it("does not change camera.speed", () => {
        const fast = rig(attachBigWorldFly);
        expect(fast.camera.speed).toBe(2);
    });

    it("cleanup removes every canvas listener and per-frame hook", () => {
        const fast = rig(attachBigWorldFly);
        expect(fast.canvas.listenerCount()).toBeGreaterThan(0);
        expect(fast.hooks.length).toBeGreaterThan(0);
        fast.detach();
        expect(fast.canvas.listenerCount()).toBe(0);
        expect(fast.hooks.length).toBe(0);
        fast.detach();
        const before = fast.pos();
        fast.key("keydown", "KeyW");
        fast.frames(10);
        expect(fast.pos()).toEqual(before);
    });
});
