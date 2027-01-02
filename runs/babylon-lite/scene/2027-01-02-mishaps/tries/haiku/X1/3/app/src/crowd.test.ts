import { describe, expect, it } from "vitest";
import type { Mesh } from "@babylonjs/lite";
import { makeCrowd } from "./crowd";
// @ts-ignore: internal module of the pinned Babylon Lite release, used only to run the per-frame GPU sync without a device.
import { syncThinInstanceForDraw } from "../node_modules/@babylonjs/lite/lib/mesh/thin-instance-gpu.js";

interface FakeBuffer {
    size: number;
    data: Uint8Array;
    destroy(): void;
}

// A fake WebGPU device that keeps buffer contents, so the tests can read what the GPU would see.
function makeFakeEngine() {
    const device = {
        createBuffer(desc: { size: number }): FakeBuffer {
            return { size: desc.size, data: new Uint8Array(desc.size), destroy() {} };
        },
        queue: {
            writeBuffer(dst: FakeBuffer, dstOffset: number, src: ArrayBuffer, srcOffset: number, size: number) {
                dst.data.set(new Uint8Array(src, srcOffset, size), dstOffset);
            },
        },
    };
    return { _device: device } as any;
}

const GPU = { indexCount: 36, _firstIndex: 0, _baseVertex: 0 };

function makePeople(total: number): Float32Array {
    const people = new Float32Array(total * 16);
    for (let i = 0; i < total; i++) {
        // Give every person a distinct translation so each one is recognisable.
        people.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, i + 0.5, 0, 0, 1], i * 16);
    }
    return people;
}

function makeMesh(): { mesh: Mesh; ti: () => any } {
    const mesh = { _gpu: GPU } as unknown as Mesh;
    return { mesh, ti: () => (mesh as any).thinInstances };
}

/** The matrices the GPU would draw: rows of the uploaded instance buffer. */
function gpuMatrices(ti: any, total: number): Float32Array {
    return new Float32Array(ti._gpuBuffer.data.buffer, 0, total * 16);
}

function expectFirstNVisible(ti: any, people: Float32Array, n: number) {
    const total = people.length / 16;
    const gpu = gpuMatrices(ti, total);
    for (let i = 0; i < total; i++) {
        const got = Array.from(gpu.subarray(i * 16, i * 16 + 16));
        const want = i < n ? Array.from(people.subarray(i * 16, i * 16 + 16)) : new Array(16).fill(0);
        expect(got, `person ${i} when n=${n}`).toEqual(want);
    }
}

const SEQUENCE = [1, 5, 3, 10, 10, 1, 7, 0, 10, 2];

describe("makeCrowd", () => {
    it("direct: every frame uses a direct draw and shows exactly the first n people", () => {
        const total = 10;
        const people = makePeople(total);
        const engine = makeFakeEngine();
        const { mesh, ti } = makeMesh();
        const crowd = makeCrowd(mesh, people, "direct");

        for (const n of SEQUENCE) {
            crowd.setCount(n);
            const args = syncThinInstanceForDraw(engine, ti(), false, GPU);
            expect(args).toBeNull();
            expect(ti().count).toBe(total);
            expectFirstNVisible(ti(), people, n);
        }
    });

    it("indirect: every frame uses an indirect draw and shows exactly the first n people", () => {
        const total = 10;
        const people = makePeople(total);
        const engine = makeFakeEngine();
        const { mesh, ti } = makeMesh();
        const crowd = makeCrowd(mesh, people, "indirect");

        for (const n of SEQUENCE) {
            crowd.setCount(n);
            const args = syncThinInstanceForDraw(engine, ti(), false, GPU);
            expect(args).not.toBeNull();
            const words = new Uint32Array(args.data.buffer, 0, 5);
            expect(words[0]).toBe(GPU.indexCount);
            expect(words[1]).toBe(total);
            expect(ti().count).toBe(total);
            expectFirstNVisible(ti(), people, n);
        }
    });

    it("works when setCount is called before the first frame", () => {
        const total = 6;
        const people = makePeople(total);
        const engine = makeFakeEngine();
        const { mesh, ti } = makeMesh();
        const crowd = makeCrowd(mesh, people, "direct");
        crowd.setCount(2);
        expect(syncThinInstanceForDraw(engine, ti(), false, GPU)).toBeNull();
        expectFirstNVisible(ti(), people, 2);
    });

    it("everybody is visible before the first setCount call", () => {
        const total = 4;
        const people = makePeople(total);
        const engine = makeFakeEngine();
        const { mesh, ti } = makeMesh();
        makeCrowd(mesh, people, "direct");
        syncThinInstanceForDraw(engine, ti(), false, GPU);
        expectFirstNVisible(ti(), people, total);
    });

    it("does not modify the caller's array", () => {
        const total = 4;
        const people = makePeople(total);
        const before = Float32Array.from(people);
        const { mesh } = makeMesh();
        const crowd = makeCrowd(mesh, people, "direct");
        crowd.setCount(0);
        expect(people).toEqual(before);
    });

    it("rejects out-of-range or non-integer counts", () => {
        const { mesh } = makeMesh();
        const crowd = makeCrowd(mesh, makePeople(3), "direct");
        expect(() => crowd.setCount(-1)).toThrow(RangeError);
        expect(() => crowd.setCount(4)).toThrow(RangeError);
        expect(() => crowd.setCount(1.5)).toThrow(RangeError);
    });

    it("rejects malformed input", () => {
        const { mesh } = makeMesh();
        expect(() => makeCrowd(mesh, new Float32Array(15), "direct")).toThrow(RangeError);
        expect(() => makeCrowd(mesh, new Float32Array(0), "indirect")).toThrow(RangeError);
        expect(() => makeCrowd(mesh, makePeople(1), "sideways" as any)).toThrow(RangeError);
    });
});
