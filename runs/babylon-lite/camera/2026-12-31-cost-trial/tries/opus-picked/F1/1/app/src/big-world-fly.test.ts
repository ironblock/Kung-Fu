import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const attrs = new Map<string, string>();
    const canvas = {
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        hasAttribute: (n: string) => attrs.has(n),
        get tabIndex() {
            return Number(attrs.get("tabindex") ?? -1);
        },
        set tabIndex(v: number) {
            attrs.set("tabindex", String(v));
        },
        fire(type: string, e: Record<string, unknown>) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn({ preventDefault() {}, ...e });
        },
        count() {
            let n = 0;
            for (const s of listeners.values()) n += s.size;
            return n;
        },
    };
    return canvas;
}

function makeRig(kind: "default" | "big" | "naive", speed = 2) {
    const camera = createFreeCamera({ x: 0, y: 5, z: -10 } as any, { x: 0, y: 5, z: 0 } as any);
    camera.speed = speed;
    const canvas = makeCanvas();
    const scene = { _beforeRender: [] as ((dt: number) => void)[] };
    const el = canvas as unknown as HTMLCanvasElement;
    const sc = scene as unknown as SceneContext;
    let detach: () => void;
    if (kind === "big") detach = attachBigWorldFly(camera, el, sc);
    else if (kind === "naive") {
        camera.speed = speed * 20;
        detach = attachFreeControl(camera, el, sc);
    } else detach = attachFreeControl(camera, el, sc);
    const frames = (n: number, dt = 16) => {
        for (let i = 0; i < n; i++) for (const fn of [...scene._beforeRender]) fn(dt);
    };
    return { camera, canvas, scene, detach, frames };
}

const yawPitch = (c: FreeCamera) => ({ yaw: (c as any)._yaw as number, pitch: (c as any)._pitch as number });
const delta = (c: FreeCamera, from: { x: number; y: number; z: number }) => ({
    x: c.position.x - from.x,
    y: c.position.y - from.y,
    z: c.position.z - from.z,
});

function drag(rig: ReturnType<typeof makeRig>, dx: number, dy: number, steps = 10) {
    rig.canvas.fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    for (let i = 1; i <= steps; i++) {
        rig.canvas.fire("pointermove", { pointerId: 1, clientX: 100 + (dx * i) / steps, clientY: 100 + (dy * i) / steps });
        rig.frames(1);
    }
    rig.canvas.fire("pointerup", { pointerId: 1 });
}

const MOVE_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown"];

describe("attachBigWorldFly", () => {
    for (const code of MOVE_KEYS) {
        it(`${code} flies 20x as far as the default, held and after the glide`, () => {
            const a = makeRig("default");
            const b = makeRig("big");
            const start = { x: 0, y: 5, z: -10 };
            for (const r of [a, b]) {
                r.canvas.fire("keydown", { code });
                r.frames(45, 16.7);
            }
            const heldA = delta(a.camera, start);
            const heldB = delta(b.camera, start);
            for (const r of [a, b]) {
                r.canvas.fire("keyup", { code });
                r.frames(400);
            }
            const restA = delta(a.camera, start);
            const restB = delta(b.camera, start);
            expect(Math.hypot(restA.x, restA.y, restA.z)).toBeGreaterThan(0);
            for (const k of ["x", "y", "z"] as const) {
                expect(heldB[k]).toBeCloseTo(heldA[k] * 20, 9);
                expect(restB[k]).toBeCloseTo(restA[k] * 20, 9);
            }
            expect(yawPitch(b.camera)).toEqual(yawPitch(a.camera));
        });
    }

    for (const speed of [2, 1000]) {
        for (const px of [5, 200, 3000]) {
            it(`a ${px}px drag turns exactly as the default at speed ${speed}`, () => {
                const a = makeRig("default", speed);
                const b = makeRig("big", speed);
                for (const r of [a, b]) {
                    drag(r, px, px / 3);
                    r.frames(600);
                }
                expect(yawPitch(b.camera)).toEqual(yawPitch(a.camera));
                expect(b.camera.position.x).toBe(a.camera.position.x);
                expect(b.camera.position.z).toBe(a.camera.position.z);
            });
        }
    }

    it("sanity: simply raising speed 20x would change the look", () => {
        const a = makeRig("default");
        const n = makeRig("naive");
        for (const r of [a, n]) {
            drag(r, 200, 0);
            r.frames(600);
        }
        expect(yawPitch(n.camera).yaw).not.toBeCloseTo(yawPitch(a.camera).yaw, 6);
    });

    it("moving while turning goes 20x as far along the same path", () => {
        const a = makeRig("default");
        const b = makeRig("big");
        const start = { x: 0, y: 5, z: -10 };
        for (const r of [a, b]) {
            r.canvas.fire("keydown", { code: "KeyW" });
            drag(r, 400, -120, 20);
            r.frames(20);
            r.canvas.fire("keyup", { code: "KeyW" });
            r.frames(600);
        }
        expect(yawPitch(b.camera)).toEqual(yawPitch(a.camera));
        const dA = delta(a.camera, start);
        const dB = delta(b.camera, start);
        for (const k of ["x", "y", "z"] as const) expect(dB[k]).toBeCloseTo(dA[k] * 20, 9);
    });

    it("the returned function removes every listener and per-frame hook", () => {
        const b = makeRig("big");
        expect(b.canvas.count()).toBe(6);
        expect(b.scene._beforeRender.length).toBe(2);
        b.detach();
        expect(b.canvas.count()).toBe(0);
        expect(b.scene._beforeRender.length).toBe(0);
        b.detach();
        const beforeZ = b.camera.position.z;
        b.canvas.fire("keydown", { code: "KeyW" });
        b.frames(10);
        expect(b.camera.position.z).toBe(beforeZ);
    });

    it("leaves other scene hooks in place", () => {
        const other = () => {};
        const b = makeRig("big");
        b.scene._beforeRender.unshift(other);
        b.detach();
        expect(b.scene._beforeRender).toEqual([other]);
    });
});
