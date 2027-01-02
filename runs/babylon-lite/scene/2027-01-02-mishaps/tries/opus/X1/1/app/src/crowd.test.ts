import { expect, test, vi } from "vitest";
import type { EngineContext, Mesh } from "@babylonjs/lite";

// Runs the real Lite renderer on a fake GPU device that records draws, including draws replayed
// from cached render bundles, and resolves each one when the frame is submitted.

interface Draw {
    kind: "direct" | "indirect";
    instances: number;
    /** Translation x of each drawn instance, read from the bound matrix buffer. */
    people: number[];
}
type Command = () => Draw;

const flags = (...names: string[]) => Object.fromEntries(names.map((name, i) => [name, 1 << i]));
vi.stubGlobal("GPUBufferUsage", flags("MAP_READ", "MAP_WRITE", "COPY_SRC", "COPY_DST", "INDEX", "VERTEX", "UNIFORM", "STORAGE", "INDIRECT", "QUERY_RESOLVE"));
vi.stubGlobal("GPUTextureUsage", flags("COPY_SRC", "COPY_DST", "TEXTURE_BINDING", "STORAGE_BINDING", "RENDER_ATTACHMENT"));
vi.stubGlobal("GPUShaderStage", flags("VERTEX", "FRAGMENT", "COMPUTE"));
vi.stubGlobal("GPUColorWrite", { ...flags("RED", "GREEN", "BLUE", "ALPHA"), ALL: 15 });

let frameDraws: Draw[] = [];
let bundlesRecorded = 0;

function fakeBuffer(desc: { size: number; label?: string }) {
    const bytes = new ArrayBuffer(Math.ceil(desc.size / 4) * 4);
    return { size: desc.size, label: desc.label, bytes, getMappedRange: () => bytes, unmap() {}, destroy() {} };
}
type FakeBuffer = ReturnType<typeof fakeBuffer>;

function fakeTexture(desc: any = {}) {
    const size = desc.size ?? {};
    return { width: size.width ?? size[0] ?? 64, height: size.height ?? size[1] ?? 64, format: desc.format, createView: () => ({}), destroy() {} };
}

function fakePass(commands: Command[]) {
    let matrices: FakeBuffer | undefined;
    const record = (kind: Draw["kind"], count: () => number) => {
        const bound = matrices;
        commands.push(() => {
            const instances = count();
            const data = bound ? new Float32Array(bound.bytes) : undefined;
            return { kind, instances, people: Array.from({ length: instances }, (_, i) => data?.[i * 16 + 12] ?? NaN) };
        });
    };
    return {
        setPipeline() {},
        setBindGroup() {},
        setIndexBuffer() {},
        setViewport() {},
        setScissorRect() {},
        setStencilReference() {},
        setVertexBuffer(_slot: number, buffer: FakeBuffer) {
            if (buffer?.label === "thin-instance-matrices") matrices = buffer;
        },
        drawIndexed: (_indices: number, instances = 1) => record("direct", () => instances),
        drawIndexedIndirect: (args: FakeBuffer, offset: number) => record("indirect", () => new Uint32Array(args.bytes, offset)[1]!),
        executeBundles: (bundles: Command[][]) => bundles.forEach((bundle) => commands.push(...bundle)),
        end() {},
    };
}

const device = {
    features: new Set<string>(),
    limits: { maxTextureDimension2D: 8192, minUniformBufferOffsetAlignment: 256 },
    lost: new Promise(() => {}),
    queue: {
        writeBuffer(target: FakeBuffer, at: number, source: any, offset = 0, size?: number) {
            const view = ArrayBuffer.isView(source);
            const unit = view ? ((source as any).BYTES_PER_ELEMENT ?? 1) : 1;
            const start = (view ? source.byteOffset : 0) + offset * unit;
            const length = size === undefined ? source.byteLength - offset * unit : size * unit;
            new Uint8Array(target.bytes).set(new Uint8Array(view ? source.buffer : source, start, length), at);
        },
        writeTexture() {},
        copyExternalImageToTexture() {},
        submit(lists: Command[][]) {
            frameDraws = lists.flat().map((command) => command());
        },
        onSubmittedWorkDone: async () => {},
    },
    createBuffer: fakeBuffer,
    createTexture: fakeTexture,
    createSampler: () => ({}),
    createShaderModule: () => ({ getCompilationInfo: async () => ({ messages: [] }) }),
    createBindGroupLayout: () => ({}),
    createPipelineLayout: () => ({}),
    createBindGroup: () => ({}),
    createRenderPipeline: () => ({ getBindGroupLayout: () => ({}) }),
    createRenderPipelineAsync: async () => ({ getBindGroupLayout: () => ({}) }),
    createRenderBundleEncoder() {
        const commands: Command[] = [];
        return { ...fakePass(commands), finish: () => (bundlesRecorded++, commands) };
    },
    createCommandEncoder() {
        const commands: Command[] = [];
        return { beginRenderPass: () => fakePass(commands), copyBufferToBuffer() {}, copyTextureToTexture() {}, finish: () => commands };
    },
    pushErrorScope() {},
    popErrorScope: async () => null,
    addEventListener() {},
    destroy() {},
};
vi.stubGlobal("navigator", {
    gpu: {
        getPreferredCanvasFormat: () => "bgra8unorm",
        requestAdapter: async () => ({ features: new Set(), limits: device.limits, requestDevice: async () => device }),
    },
});

// Loaded after the WebGPU globals exist, because Lite reads them on import.
const lite = await import("@babylonjs/lite");
const { makeCrowd } = await import("./crowd.ts");

const canvas = () => ({
    width: 64,
    height: 64,
    getContext: () => ({ configure() {}, unconfigure() {}, getCurrentTexture: () => fakeTexture() }),
});

const materials: Record<string, () => Mesh["material"]> = {
    standard: () => lite.createStandardMaterial(),
    "transparent standard": () => Object.assign(lite.createStandardMaterial(), { alpha: 0.5 }),
    pbr: () => lite.createPbrMaterial(),
    shader: () =>
        lite.createShaderMaterial({
            vertexSource: "@vertex fn mainVertex() -> @builtin(position) vec4<f32> { return vec4<f32>(); }",
            fragmentSource: "@fragment fn mainFragment() -> @location(0) vec4<f32> { return vec4<f32>(); }",
            attributes: ["position"],
        }) as Mesh["material"],
};

const EVERYBODY = 10;
/** Person i stands at x = i + 1. */
function makePeople(): Float32Array {
    const people = new Float32Array(EVERYBODY * 16);
    for (let i = 0; i < EVERYBODY; i++) people.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, i + 1, 0, 0, 1], i * 16);
    return people;
}
const firstPeople = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

async function setup(material: string, draws: "direct" | "indirect", countBeforeStart?: number) {
    const engine: EngineContext = await lite.createEngine(canvas() as any);
    const scene = lite.createSceneContext(engine);
    scene.camera = lite.createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
    lite.addToScene(scene, lite.createHemisphericLight());
    const mesh = lite.createBox(engine);
    mesh.material = materials[material]!();
    const crowd = makeCrowd(mesh, makePeople(), draws);
    if (countBeforeStart !== undefined) crowd.setCount(countBeforeStart);
    lite.addToScene(scene, mesh);
    await lite.registerScene(scene);
    return { crowd, frame: () => (lite.renderFrame(engine, 16), frameDraws) };
}

for (const draws of ["direct", "indirect"] as const) {
    for (const material of Object.keys(materials)) {
        test(`${draws} crowd, ${material} material`, async () => {
            const { crowd, frame } = await setup(material, draws);
            const expectCount = (n: number) => expect(frame()).toEqual([{ kind: draws, instances: n, people: firstPeople(n) }]);

            expectCount(EVERYBODY);
            for (const n of [3, 7, 7, 1, EVERYBODY, 4]) {
                crowd.setCount(n);
                expectCount(n);
                expectCount(n);
            }
            // Several calls between two frames: the last one wins.
            for (const n of [9, 2, 6]) crowd.setCount(n);
            expectCount(6);
        });
    }

    test(`${draws} crowd, count set before the first frame`, async () => {
        const { crowd, frame } = await setup("standard", draws, 2);
        expect(frame()).toEqual([{ kind: draws, instances: 2, people: firstPeople(2) }]);
        crowd.setCount(8);
        expect(frame()).toEqual([{ kind: draws, instances: 8, people: firstPeople(8) }]);
    });
}

test("a direct crowd re-records bundles only when the count changes", async () => {
    const { crowd, frame } = await setup("standard", "direct");
    frame();
    crowd.setCount(5);
    frame();
    const before = bundlesRecorded;
    crowd.setCount(5);
    frame();
    expect(bundlesRecorded).toBe(before);
});
