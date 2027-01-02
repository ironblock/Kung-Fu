import { beforeEach, describe, expect, it, vi } from "vitest";
import { addToScene, invalidateRenderBundles, registerScene } from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";
// Library internal (no declarations). It makes the real per-frame direct-or-indirect decision.
// @ts-ignore
import { syncThinInstanceForDraw } from "../node_modules/@babylonjs/lite/lib/mesh/thin-instance-gpu.js";
import { measureCrowd } from "./measure";

// The library reads WebGPU flag globals when it loads, so define them before the imports run.
vi.hoisted(() => {
    (globalThis as any).GPUBufferUsage = { VERTEX: 0x20, COPY_DST: 0x8, STORAGE: 0x80, INDIRECT: 0x100 };
});

vi.mock("@babylonjs/lite", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@babylonjs/lite")>();
    return {
        ...actual,
        addToScene: vi.fn(),
        registerScene: vi.fn(async () => {}),
        invalidateRenderBundles: vi.fn(),
    };
});

const WARMUP = 20;
const MEASURED = 300;

function fakeEngine(): EngineContext {
    const device = {
        createBuffer: ({ size }: { size: number }) => ({ size, destroy: vi.fn() }),
        queue: { writeBuffer: vi.fn() },
    };
    return { _device: device } as unknown as EngineContext;
}

function crowd(everybody: number): Float32Array {
    const people = new Float32Array(everybody * 16);
    for (let i = 0; i < everybody; i++) people[i * 16 + 12] = i;
    return people;
}

type Frame = { path: "direct" | "indirect"; count: number; argsCount: number | null };

/** A `time()` that runs the library's real draw decision and records what it drew. */
function recordingTime(mesh: Mesh, engine: EngineContext, frames: Frame[]): () => Promise<number> {
    const gpu = { indexCount: 36, _firstIndex: 0, _baseVertex: 0 };
    return async () => {
        const ti = mesh.thinInstances!;
        const args = syncThinInstanceForDraw(engine, ti, false, gpu);
        if (args) {
            const data = (ti as any)._drawArgsData as Uint32Array;
            frames.push({ path: "indirect", count: ti.count, argsCount: data[1] });
        } else {
            frames.push({ path: "direct", count: ti.count, argsCount: null });
        }
        return 1 + ti.count * 0.5;
    };
}

async function run(draws: "direct" | "indirect", everybody: number) {
    const engine = fakeEngine();
    const mesh = {} as unknown as Mesh;
    const scene = {} as unknown as SceneContext;
    const frames: Frame[] = [];
    const mean = await measureCrowd(engine, scene, mesh, crowd(everybody), draws, recordingTime(mesh, engine, frames));
    return { mean, frames: frames.slice(WARMUP), mesh, scene };
}

describe("measureCrowd", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("adds the mesh and registers the scene before the first frame", async () => {
        const { mesh, scene } = await run("direct", 10);
        expect(addToScene).toHaveBeenCalledWith(scene, mesh);
        expect(registerScene).toHaveBeenCalledWith(scene);
    });

    it("draws every measured frame directly, with that frame's count", async () => {
        const { frames } = await run("direct", 50);
        expect(frames).toHaveLength(MEASURED);
        expect(frames.every((f) => f.path === "direct")).toBe(true);
    });

    it("draws every measured frame indirectly, with args matching that frame's count", async () => {
        const { frames } = await run("indirect", 50);
        expect(frames).toHaveLength(MEASURED);
        expect(frames.every((f) => f.path === "indirect" && f.argsCount === f.count)).toBe(true);
    });

    it("varies the crowd between 1 and everybody, identically for both kinds", async () => {
        const direct = await run("direct", 20);
        const indirect = await run("indirect", 20);
        const counts = direct.frames.map((f) => f.count);
        expect(Math.min(...counts)).toBe(1);
        expect(Math.max(...counts)).toBe(20);
        expect(indirect.frames.map((f) => f.count)).toEqual(counts);
    });

    it("invalidates render bundles only for direct draws, when the count changes", async () => {
        await run("indirect", 20);
        expect(invalidateRenderBundles).not.toHaveBeenCalled();
        await run("direct", 20);
        expect(invalidateRenderBundles).toHaveBeenCalled();
    });

    it("returns the mean of the measured frame times", async () => {
        const { mean, frames } = await run("indirect", 30);
        const expected = frames.reduce((sum, f) => sum + 1 + f.count * 0.5, 0) / frames.length;
        expect(mean).toBeCloseTo(expected, 10);
    });

    it("rejects a people array that is not 16 numbers per person", async () => {
        const engine = fakeEngine();
        const mesh = {} as unknown as Mesh;
        const scene = {} as unknown as SceneContext;
        await expect(
            measureCrowd(engine, scene, mesh, new Float32Array(17), "direct", async () => 1),
        ).rejects.toThrow(RangeError);
    });
});
