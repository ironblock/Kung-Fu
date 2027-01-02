import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit.ts";

type Handler = (e: any) => void;

function fakeCanvas() {
  const listeners = new Map<string, Set<Handler>>();
  const canvas = {
    addEventListener(ev: string, h: Handler) {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev)!.add(h);
    },
    removeEventListener(ev: string, h: Handler) {
      listeners.get(ev)?.delete(h);
    },
    setPointerCapture() {},
    releasePointerCapture() {},
    dispatch(ev: string, e: any) {
      for (const h of [...(listeners.get(ev) ?? [])]) h({ preventDefault() {}, ...e });
    },
    count() {
      let n = 0;
      for (const s of listeners.values()) n += s.size;
      return n;
    },
  };
  return canvas;
}

function fakeScene() {
  return { _beforeRender: [] as Array<() => void> } as unknown as SceneContext & {
    _beforeRender: Array<() => void>;
  };
}

function frame(scene: { _beforeRender: Array<() => void> }) {
  for (const f of [...scene._beforeRender]) f();
}

describe("attachLimitedOrbit", () => {
  it("moves an out-of-range camera inside the range immediately", () => {
    const cam = createArcRotateCamera(0, 1, 100, { x: 0, y: 0, z: 0 } as any);
    const cleanup = attachLimitedOrbit(cam, fakeCanvas() as any, fakeScene(), 2, 10);
    expect(cam.radius).toBe(10);
    cleanup();
  });

  it("keeps the radius in range on every frame under heavy wheel input", () => {
    const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 } as any);
    const canvas = fakeCanvas();
    const scene = fakeScene();
    const cleanup = attachLimitedOrbit(cam, canvas as any, scene, 2, 10);
    for (let i = 0; i < 200; i++) {
      canvas.dispatch("wheel", { deltaY: i % 2 ? 5000 : -5000 });
      frame(scene);
      expect(cam.radius).toBeGreaterThanOrEqual(2);
      expect(cam.radius).toBeLessThanOrEqual(10);
    }
    canvas.dispatch("wheel", { deltaY: -100000 });
    frame(scene);
    expect(cam.radius).toBe(2);
    cleanup();
  });

  it("keeps the radius in range during a pinch", () => {
    const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 } as any);
    const canvas = fakeCanvas();
    const scene = fakeScene();
    const cleanup = attachLimitedOrbit(cam, canvas as any, scene, 2, 10);
    const touch = (id: number, x: number) => ({ identifier: id, clientX: x, clientY: 0 });
    canvas.dispatch("touchstart", { changedTouches: [touch(1, 0), touch(2, 100)] });
    for (const gap of [1000, 1, 5000, 0.5, 100]) {
      canvas.dispatch("touchmove", { changedTouches: [touch(1, 0), touch(2, gap)] });
      expect(cam.radius).toBeGreaterThanOrEqual(2);
      expect(cam.radius).toBeLessThanOrEqual(10);
    }
    cleanup();
  });

  it("removes listeners and the per-frame hook on cleanup, and is idempotent", () => {
    const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 } as any);
    const canvas = fakeCanvas();
    const scene = fakeScene();
    const cleanup = attachLimitedOrbit(cam, canvas as any, scene, 2, 10);
    expect(canvas.count()).toBeGreaterThan(0);
    expect(scene._beforeRender.length).toBe(1);
    cleanup();
    cleanup();
    expect(canvas.count()).toBe(0);
    expect(scene._beforeRender.length).toBe(0);
    expect((cam as any)._clampToLimits).toBeUndefined();
  });

  it("rejects an invalid range", () => {
    const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 } as any);
    expect(() => attachLimitedOrbit(cam, fakeCanvas() as any, fakeScene(), 10, 2)).toThrow(RangeError);
  });
});
