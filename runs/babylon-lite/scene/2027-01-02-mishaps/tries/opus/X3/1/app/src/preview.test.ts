import { beforeEach, expect, test, vi } from "vitest";
import {
    addToScene,
    createBox,
    createEngine,
    createFreeCamera,
    createSceneContext,
    createShaderMaterial,
    onBeforeRender,
    registerScene,
    renderFrame,
    setShaderTexture,
    setThinInstances,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";
import { makePreview } from "./preview.ts";

// Node has no WebGPU constants, and Lite reads them when it is loaded. Their values do not matter here.
vi.hoisted(() => {
    const flags = new Proxy({}, { get: () => 1 });
    for (const name of ["GPUBufferUsage", "GPUTextureUsage", "GPUShaderStage", "GPUMapMode", "GPUColorWrite"]) {
        (globalThis as any)[name] ??= flags;
    }
});

// A stand-in for WebGPU that records compiles and draws.
interface Draw {
    pass: any;
    pipeline: string;
    instances: number;
}
let modules: string[], sync: string[], asyncStarted: string[], draws: Draw[], passes: any[], writes: any[];
let gate: Promise<void>;

function encoder(pass: any, sink: Draw[]) {
    let pipeline = "";
    return {
        setPipeline: (p: any) => void (pipeline = p.label),
        setBindGroup() {},
        setVertexBuffer() {},
        setIndexBuffer() {},
        setViewport() {},
        setScissorRect() {},
        end() {},
        drawIndexed: (_n: number, instances: number) => void sink.push({ pass, pipeline, instances }),
        executeBundles: (bundles: Draw[][]) => bundles.flat().forEach((d) => sink.push({ ...d, pass })),
        finish: () => sink,
    };
}

function makeDevice(): any {
    return {
        features: new Set(),
        limits: {},
        lost: new Promise(() => {}),
        queue: {
            writeBuffer: (b: any, _offset: number, data: any) => void writes.push([b, data.slice(0)]),
            writeTexture() {},
            submit() {},
            onSubmittedWorkDone: async () => {},
        },
        createBuffer: (d: any) => ({ ...d, destroy() {}, getMappedRange: () => new ArrayBuffer(d.size), unmap() {} }),
        createTexture: (d: any) => ({ ...d, width: 256, height: 256, createView: () => ({ of: d.label }), destroy() {} }),
        createSampler: () => ({}),
        createBindGroupLayout: () => ({}),
        createPipelineLayout: () => ({}),
        createBindGroup: (d: any) => d,
        createShaderModule: (d: any) => (modules.push(d.label), d),
        createRenderPipeline: (d: any) => (sync.push(d.label), d),
        createRenderPipelineAsync: async (d: any) => {
            asyncStarted.push(d.label);
            await gate;
            return d;
        },
        createRenderBundleEncoder: () => encoder(null, []),
        createCommandEncoder: () => ({
            beginRenderPass: (d: any) => (passes.push(d), encoder(d.colorAttachments[0]?.view.of, draws)),
            copyBufferToBuffer() {},
            finish: () => ({}),
        }),
    };
}

let engine: EngineContext, scene: SceneContext;
beforeEach(async () => {
    modules = [];
    sync = [];
    asyncStarted = [];
    writes = [];
    gate = Promise.resolve();
    vi.spyOn(console, "log").mockImplementation(() => {});
    const device = makeDevice();
    vi.stubGlobal("navigator", {
        gpu: {
            getPreferredCanvasFormat: () => "bgra8unorm",
            requestAdapter: async () => ({ features: new Set(), limits: {}, requestDevice: async () => device }),
        },
    });
    const context = { configure() {}, getCurrentTexture: () => device.createTexture({ label: "swap" }) };
    engine = await createEngine({ width: 800, height: 400, getContext: () => context } as any);
    scene = createSceneContext(engine);
    scene.camera = createFreeCamera({ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: 0 });
});

const material = (name: string, extra = {}) =>
    createShaderMaterial({
        name,
        attributes: ["position"],
        uniforms: ["worldViewProjection"],
        vertexSource: `/*${name}*/fn mainVertex(){}`,
        fragmentSource: `/*${name}*/fn mainFragment(){}`,
        ...extra,
    });

function part(name: string, extra = {}): Mesh {
    const mesh = createBox(engine, 1);
    mesh.material = material(name, extra);
    return mesh;
}

/** Draw one frame, which must compile nothing; returns the pipelines drawn into the preview. */
function frame(): string[] {
    draws = [];
    passes = [];
    const before = sync.length;
    renderFrame(engine, 16);
    expect(sync.length).toBe(before);
    return draws
        .filter((d) => d.pass === "preview")
        .map((d) => d.pipeline)
        .sort();
}

const ofParts = (labels: string[]) => labels.filter((l) => /^p\d/.test(l));
const tick = () => new Promise((r) => setTimeout(r, 50));
function closeGate(): () => void {
    let release!: () => void;
    gate = new Promise((r) => (release = r));
    return release;
}

test.each([false, true])("compiles late and off-frame, draws, hides, reopens (scene has shader meshes: %s)", async (own) => {
    if (own) addToScene(scene, part("own"));
    const preview = makePreview(engine, scene, [part("p1"), part("p2"), part("p3", { needAlphaBlending: true })]);
    expect([preview.texture.width, preview.texture.height]).toEqual([256, 256]);
    await registerScene(scene);
    expect(frame()).toEqual([]);
    expect(passes).toHaveLength(1);
    expect(ofParts([...modules, ...sync, ...asyncStarted])).toEqual([]);

    const release = closeGate();
    let shown = false;
    const showing = preview.show().then(() => (shown = true));
    await tick();
    expect(ofParts(asyncStarted)).toHaveLength(3);
    expect(frame()).toEqual([]);
    expect(shown).toBe(false);
    release();
    await showing;
    const all = ["p1-pipeline", "p2-pipeline", "p3-pipeline"];
    expect(frame()).toEqual(all);
    expect(frame()).toEqual(all);
    expect(ofParts(sync)).toEqual([]);

    preview.hide();
    expect(frame()).toEqual([]);
    expect(passes).toHaveLength(1);
    await preview.show();
    expect(frame()).toEqual(all);
    expect(ofParts(asyncStarted)).toHaveLength(3);
    expect(ofParts(sync)).toEqual([]);
});

test("show and hide may overlap", async () => {
    const preview = makePreview(engine, scene, [part("p1"), part("p2")]);
    await registerScene(scene);
    const release = closeGate();
    const first = preview.show();
    await tick();
    preview.hide();
    release();
    for (let i = 0; i < 50; i++) {
        await Promise.resolve();
        expect(frame()).toEqual([]);
    }
    await first;
    expect(frame()).toEqual([]);

    const again = [preview.show()];
    preview.hide();
    again.push(preview.show(), preview.show());
    await Promise.all(again);
    expect(frame()).toEqual(["p1-pipeline", "p2-pipeline"]);
    preview.hide();
    expect(frame()).toEqual([]);
});

test("may be shown before the scene is registered", async () => {
    const preview = makePreview(engine, scene, [part("p1")]);
    await Promise.all([preview.show(), registerScene(scene)]);
    expect(frame()).toEqual(["p1-pipeline"]);
    expect(ofParts(sync)).toEqual([]);
});

test("draws nested parts once, no other children, and all thin instances", async () => {
    const parent = part("p1");
    const child = part("p2");
    const stranger = part("p9");
    parent.children.push(child, stranger);
    child.parent = stranger.parent = parent;
    const many = part("p3");
    setThinInstances(many, new Float32Array(48), 3);
    const preview = makePreview(engine, scene, [child, parent, many]);
    await registerScene(scene);
    await preview.show();
    expect(frame()).toEqual(["p1-pipeline", "p2-pipeline", "p3-pipeline"]);
    expect(draws.find((d) => d.pipeline === "p3-pipeline")!.instances).toBe(3);
    expect(parent.children).toEqual([child, stranger]);
    expect(ofParts(sync)).toEqual([]);
});

test("follows the scene's camera in the same frame", async () => {
    const preview = makePreview(engine, scene, [part("p1", { uniforms: ["cameraPosition"] })]);
    await registerScene(scene);
    await preview.show();
    frame();
    onBeforeRender(scene, () => {
        scene.camera = createFreeCamera({ x: 7, y: 8, z: 9 }, { x: 0, y: 0, z: 0 });
    });
    writes = [];
    frame();
    const eyes = writes.filter(([b]) => b.label === "shader-system-ubo").map(([, data]) => [...data.slice(0, 3)]);
    expect(eyes).toEqual([[7, 8, 9]]);
});

test("compiles a material changed while hidden before drawing it", async () => {
    const mesh = part("p1");
    const preview = makePreview(engine, scene, [mesh, part("p2")]);
    await registerScene(scene);
    await preview.show();
    frame();
    preview.hide();
    mesh.material = material("p4");
    await preview.show();
    expect(frame()).toEqual(["p2-pipeline", "p4-pipeline"]);
    expect(ofParts(sync)).toEqual([]);
});

test("can be shown again after a failure", async () => {
    const mesh = part("p1", { samplers: ["map"] });
    const preview = makePreview(engine, scene, [mesh]);
    await registerScene(scene);
    await expect(preview.show()).rejects.toThrow();
    expect(frame()).toEqual([]);
    setShaderTexture(mesh.material as any, "map", makePreview(engine, scene, []).texture);
    await preview.show();
    expect(frame()).toEqual(["p1-pipeline"]);
});
