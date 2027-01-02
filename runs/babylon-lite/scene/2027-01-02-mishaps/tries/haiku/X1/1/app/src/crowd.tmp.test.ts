import { describe, expect, it, vi } from "vitest";
import type { Mesh } from "@babylonjs/lite";
import { setThinInstanceCount } from "@babylonjs/lite";
import { makeCrowd } from "./crowd";
// Internal modules of the pinned package, used only to drive the real per-frame sync.
// @ts-expect-error internal deep import for verification only
import { syncThinInstanceForDraw } from "../node_modules/@babylonjs/lite/lib/mesh/thin-instance-gpu.js";
// @ts-expect-error internal deep import for verification only
import { _vis } from "../node_modules/@babylonjs/lite/lib/engine/engine.js";

// The library captures GPUBufferUsage when its module loads, so define it before imports run.
vi.hoisted(() => {
    (globalThis as any).GPUBufferUsage = {
        MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32,
        UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512,
    };
});

function fakeEngine() {
    const writes: Array<{ buffer: unknown; offset: number; size: number }> = [];
    const engine = {
        _device: {
            createBuffer: (d: { size: number }) => ({ size: d.size, destroy() {} }),
            queue: {
                writeBuffer: (buffer: unknown, offset: number, _src: unknown, _so: number, size: number) => {
                    writes.push({ buffer, offset, size });
                },
            },
        },
    };
    return { engine, writes };
}

const gpu = { indexCount: 36, _firstIndex: 0, _baseVertex: 0 };

function people(n: number): Float32Array {
    const a = new Float32Array(n * 16);
    for (let i = 0; i < n; i++) a[i * 16 + 12] = i; // translation x = person index
    return a;
}

function newMesh(): Mesh {
    return { thinInstances: null, children: [], visible: undefined } as unknown as Mesh;
}

// One frame: returns how the draw is issued.
function frame(engine: unknown, mesh: Mesh): { mode: "direct" | "indirect"; instanceCount: number } {
    const ti = mesh.thinInstances!;
    const args = syncThinInstanceForDraw(engine, ti, false, gpu);
    if (args) {
        // Indirect: instance count is the 2nd word of the args buffer (drawIndexedIndirect layout).
        return { mode: "indirect", instanceCount: ti._drawArgsData[1] };
    }
    return { mode: "direct", instanceCount: ti.count };
}

describe("makeCrowd indirect", () => {
    it("draws exactly the first n people via indirect args in every frame", () => {
        const { engine } = fakeEngine();
        const mesh = newMesh();
        const crowd = makeCrowd(mesh, people(10), "indirect");
        expect(frame(engine, mesh)).toEqual({ mode: "indirect", instanceCount: 10 });
        for (const n of [1, 3, 10, 7, 1]) {
            crowd.setCount(n);
            expect(frame(engine, mesh)).toEqual({ mode: "indirect", instanceCount: n });
            expect(frame(engine, mesh)).toEqual({ mode: "indirect", instanceCount: n });
        }
    });

    it("does not re-record bundles on count change", () => {
        const { engine } = fakeEngine();
        const mesh = newMesh();
        const crowd = makeCrowd(mesh, people(10), "indirect");
        frame(engine, mesh);
        const before = _vis;
        crowd.setCount(4);
        frame(engine, mesh);
        expect(_vis).toBe(before);
    });
});

describe("makeCrowd direct", () => {
    it("stays on direct draws with the right count across count changes", () => {
        const { engine } = fakeEngine();
        const mesh = newMesh();
        const crowd = makeCrowd(mesh, people(10), "direct");
        expect(frame(engine, mesh)).toEqual({ mode: "direct", instanceCount: 10 });
        for (const n of [1, 3, 10, 7, 1, 0, 5]) {
            crowd.setCount(n);
            expect(frame(engine, mesh)).toEqual({ mode: "direct", instanceCount: n });
            expect(frame(engine, mesh)).toEqual({ mode: "direct", instanceCount: n });
        }
        expect(mesh.thinInstances!._drawArgsBuffer).toBeUndefined();
    });

    it("forces opaque bundles to re-record on count change", () => {
        const { engine } = fakeEngine();
        const mesh = newMesh();
        const crowd = makeCrowd(mesh, people(10), "direct");
        frame(engine, mesh);
        const before = _vis;
        crowd.setCount(4);
        expect(_vis).toBeGreaterThan(before);
        expect(mesh.visible === undefined || mesh.visible === true).toBe(true);
    });

    it("shows that a plain library count change would promote direct to indirect", () => {
        const { engine } = fakeEngine();
        const mesh = newMesh();
        makeCrowd(mesh, people(10), "direct");
        frame(engine, mesh);
        setThinInstanceCount(mesh, 4);
        expect(frame(engine, mesh).mode).toBe("indirect");
    });
});

describe("makeCrowd validation", () => {
    it("rejects counts outside 0..total and non-integers", () => {
        const mesh = newMesh();
        const crowd = makeCrowd(mesh, people(5), "indirect");
        expect(() => crowd.setCount(-1)).toThrow(RangeError);
        expect(() => crowd.setCount(6)).toThrow(RangeError);
        expect(() => crowd.setCount(1.5)).toThrow(RangeError);
        expect(() => crowd.setCount(Number.NaN)).toThrow(RangeError);
    });

    it("rejects a people array that is not 16 floats per person", () => {
        expect(() => makeCrowd(newMesh(), new Float32Array(17), "direct")).toThrow(RangeError);
    });

    it("rejects direct crowds on meshes with children", () => {
        const mesh = { ...newMesh(), children: [{}] } as unknown as Mesh;
        expect(() => makeCrowd(mesh, people(2), "direct")).toThrow();
    });
});
