import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit.ts";

type Hook = (d: number) => void;

const ids = new Map<unknown, number>();

class FakeCanvas extends EventTarget {
    live = new Set<string>();
    private key(t: string, l: unknown, o: unknown): string {
        const capture = typeof o === "boolean" ? o : !!(o as { capture?: boolean } | undefined)?.capture;
        return `${t}|${capture}|${ids.get(l) ?? ids.set(l, ids.size).get(l)}`;
    }
    override addEventListener(t: string, l: EventListenerOrEventListenerObject | null, o?: AddEventListenerOptions | boolean): void {
        this.live.add(this.key(t, l, o));
        super.addEventListener(t, l, o);
    }
    override removeEventListener(t: string, l: EventListenerOrEventListenerObject | null, o?: EventListenerOptions | boolean): void {
        this.live.delete(this.key(t, l, o));
        super.removeEventListener(t, l, o);
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
    liveCount(): number {
        return this.live.size;
    }
}

function fire(canvas: EventTarget, type: string, props: Record<string, unknown>): void {
    const e = new Event(type, { cancelable: true });
    Object.assign(e, { pointerId: 1, pointerType: "mouse", button: 0, ...props });
    canvas.dispatchEvent(e);
}

function setup(fast: boolean) {
    const camera: ArcRotateCamera = createArcRotateCamera(1, 1.2, 10, { x: 0, y: 0, z: 0 });
    const canvas = new FakeCanvas();
    const scene = { _beforeRender: [] as Hook[] } as unknown as SceneContext & { _beforeRender: Hook[] };
    const detach = fast
        ? attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, scene)
        : attachControl(camera, canvas as unknown as HTMLCanvasElement, scene);
    const frame = () => {
        for (const h of scene._beforeRender) h(16);
    };
    return { camera, canvas, scene, detach, frame };
}

/** A drag with frames in between, release, then a long glide. */
function dragScript(s: ReturnType<typeof setup>, button = 0): void {
    fire(s.canvas, "pointerdown", { clientX: 100, clientY: 100, button });
    let x = 100, y = 100;
    for (let i = 0; i < 10; i++) {
        x += 7;
        y += 3;
        fire(s.canvas, "pointermove", { clientX: x, clientY: y, button });
        s.frame();
    }
    fire(s.canvas, "pointerup", { clientX: x, clientY: y, button });
    for (let i = 0; i < 300; i++) s.frame();
}

describe("attachFastOrbit", () => {
    it("turns twice as far as the default, glide included", () => {
        const def = setup(false);
        const fast = setup(true);
        dragScript(def);
        dragScript(fast);
        const dA = def.camera.alpha - 1, dB = def.camera.beta - 1.2;
        expect(Math.abs(dA)).toBeGreaterThan(0.05);
        expect(fast.camera.alpha - 1).toBeCloseTo(2 * dA, 12);
        expect(fast.camera.beta - 1.2).toBeCloseTo(2 * dB, 12);
        expect(fast.camera.inertialAlphaOffset).toBe(0);
    });

    it("doubles every frame during the glide, not just the total", () => {
        const def = setup(false);
        const fast = setup(true);
        for (const s of [def, fast]) {
            fire(s.canvas, "pointerdown", { clientX: 0, clientY: 0 });
            fire(s.canvas, "pointermove", { clientX: 40, clientY: -20 });
            fire(s.canvas, "pointerup", { clientX: 40, clientY: -20 });
        }
        for (let i = 0; i < 100; i++) {
            const a0 = def.camera.alpha, fa0 = fast.camera.alpha;
            def.frame();
            fast.frame();
            expect(fast.camera.alpha - fa0).toBeCloseTo(2 * (def.camera.alpha - a0), 12);
        }
    });

    it("leaves wheel zoom and panning unchanged", () => {
        const def = setup(false);
        const fast = setup(true);
        for (const s of [def, fast]) {
            fire(s.canvas, "wheel", { deltaY: 120 });
            for (let i = 0; i < 5; i++) s.frame();
            fire(s.canvas, "wheel", { deltaY: -40 });
            for (let i = 0; i < 200; i++) s.frame();
            dragScript(s, 2);
        }
        expect(fast.camera.radius).toBe(def.camera.radius);
        expect(fast.camera.alpha).toBe(def.camera.alpha);
        expect(fast.camera.target.x).toBe(def.camera.target.x);
        expect(fast.camera.target.y).toBe(def.camera.target.y);
        expect(fast.camera.target.z).toBe(def.camera.target.z);
    });

    it("respects the beta guard", () => {
        const fast = setup(true);
        fire(fast.canvas, "pointerdown", { clientX: 0, clientY: 0 });
        fire(fast.canvas, "pointermove", { clientX: 0, clientY: -5000 });
        fire(fast.canvas, "pointerup", { clientX: 0, clientY: -5000 });
        for (let i = 0; i < 300; i++) fast.frame();
        expect(fast.camera.beta).toBeCloseTo(Math.PI - 0.01, 12);
    });

    it("cleanup removes all listeners and frame hooks", () => {
        const fast = setup(true);
        expect(fast.canvas.liveCount()).toBeGreaterThan(0);
        expect(fast.scene._beforeRender.length).toBe(3);
        fast.detach();
        fast.detach();
        expect(fast.canvas.liveCount()).toBe(0);
        expect(fast.scene._beforeRender.length).toBe(0);
        const a = fast.camera.alpha;
        fire(fast.canvas, "pointerdown", { clientX: 0, clientY: 0 });
        fire(fast.canvas, "pointermove", { clientX: 50, clientY: 0 });
        expect(fast.camera.inertialAlphaOffset).toBe(0);
        expect(fast.camera.alpha).toBe(a);
    });
});
