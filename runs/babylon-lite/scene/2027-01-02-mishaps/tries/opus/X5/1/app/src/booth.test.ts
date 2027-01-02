// Runs the real library against a fake WebGPU device that records which index buffers each pass draws.
// It checks what is drawn in which frame, not pixels.
import { expect, test, vi } from "vitest";

const flags = () => new Proxy({}, { get: (_t, k) => (typeof k === "string" ? 1 << k.length % 12 : undefined) });
for (const name of ["GPUTextureUsage", "GPUBufferUsage", "GPUShaderStage", "GPUColorWrite", "GPUMapMode"]) (globalThis as any)[name] = flags();

let passes: { shadow: boolean; draws: unknown[] }[] = [];

function encoder(draws: unknown[]) {
    let indexBuffer: unknown;
    return {
        setPipeline() {},
        setBindGroup() {},
        setVertexBuffer() {},
        setIndexBuffer(buffer: unknown) {
            indexBuffer = buffer;
        },
        setViewport() {},
        setScissorRect() {},
        setStencilReference() {},
        setBlendConstant() {},
        draw() {
            draws.push("no index buffer");
        },
        drawIndexed() {
            draws.push(indexBuffer);
        },
        executeBundles(bundles: { draws: unknown[] }[]) {
            for (const bundle of bundles) draws.push(...bundle.draws);
        },
        finish: () => ({ draws }),
        end() {},
    };
}

function texture(descriptor: any) {
    const result: any = { ...descriptor, width: descriptor.size.width ?? descriptor.size[0], height: descriptor.size.height ?? descriptor.size[1], destroy() {} };
    result.createView = () => ({ texture: result });
    return result;
}

const same = (descriptor: any) => ({ ...descriptor });
const device: any = {
    features: new Set(),
    limits: {},
    lost: new Promise(() => {}),
    addEventListener() {},
    queue: { writeBuffer() {}, writeTexture() {}, submit() {}, onSubmittedWorkDone: async () => {}, copyExternalImageToTexture() {} },
    createBuffer: (d: any) => ({ ...d, destroy() {}, unmap() {}, getMappedRange: () => new ArrayBuffer(d.size) }),
    createTexture: texture,
    createSampler: same,
    createShaderModule: same,
    createBindGroupLayout: same,
    createPipelineLayout: same,
    createBindGroup: same,
    createRenderPipeline: same,
    createRenderBundleEncoder: () => encoder([]),
    createCommandEncoder: () => ({
        beginRenderPass(d: any) {
            const draws: unknown[] = [];
            passes.push({ shadow: d.depthStencilAttachment?.view.texture.format === "depth32float", draws });
            return encoder(draws);
        },
        copyTextureToTexture() {},
        finish: () => ({}),
    }),
};
vi.stubGlobal("navigator", {
    gpu: { getPreferredCanvasFormat: () => "bgra8unorm", requestAdapter: async () => ({ features: new Set(), limits: {}, requestDevice: async () => device }) },
});
const canvas = () => ({
    width: 64,
    height: 64,
    getContext: () => ({ configure() {}, getCurrentTexture: () => texture({ size: { width: 64, height: 64 }, format: "bgra8unorm" }) }),
});

type Generator = "pcf" | "esm" | "csm" | "cached csm";
type Family = "standard" | "pbr" | "shader";

/** A registered and drawn scene with standard materials only. Fresh modules, so nothing is loaded in advance. */
async function studio(kind: Generator) {
    vi.resetModules();
    vi.spyOn(console, "log").mockImplementation(() => {});
    const lite: any = await import("@babylonjs/lite");
    const { makeBooth } = await import("./booth.ts");
    const engine = await lite.createEngine(canvas());
    const scene = lite.createSceneContext(engine);
    scene.camera = lite.createArcRotateCamera(1, 1, 10, { x: 0, y: 0, z: 0 });
    const sun = lite.createDirectionalLight([0, -1, 0.2]);
    lite.addToScene(scene, sun);
    const shadows =
        kind === "pcf"
            ? lite.createPcfDirectionalShadowGenerator(engine, sun)
            : kind === "esm"
              ? lite.createEsmDirectionalShadowGenerator(engine, sun)
              : lite.createCsmDirectionalShadowGenerator(engine, sun);
    if (kind === "cached csm") await lite.enableCsmStaticCache(engine, shadows, { refitAngle: 0.01, staticCascadesPerFrame: 1 });
    sun.shadowGenerator = shadows;

    const material = (family: Family) =>
        family === "standard"
            ? lite.createStandardMaterial()
            : family === "pbr"
              ? lite.createPbrMaterial()
              : lite.createShaderMaterial({
                    name: "custom",
                    vertexSource: "@vertex fn mainVertex(@location(0) position:vec3<f32>)->@builtin(position) vec4<f32>{return vec4(position,1);}",
                    fragmentSource: "@fragment fn mainFragment()->@location(0) vec4<f32>{return vec4(1);}",
                    attributes: ["position"],
                    uniforms: [],
                });
    const box = (family: Family, x: number) => {
        const mesh = lite.createBox(engine, 1);
        mesh.material = material(family);
        mesh.position.x = x;
        return mesh;
    };
    const ground = lite.createGround(engine, { width: 10, height: 10 });
    ground.material = material("standard");
    ground.receiveShadows = true;
    const stand = box("standard", 0);
    const set = [stand];
    lite.addToScene(scene, ground);
    lite.addToScene(scene, stand);
    lite.setShadowTaskCasterMeshes(shadows, set);
    await lite.registerSceneWithShadowSupport(scene);
    lite.renderFrame(engine, 0);
    passes = [];
    const drawn = (mesh: any) => {
        const inPass = (shadow: boolean) => passes.some((pass) => pass.shadow === shadow && pass.draws.includes(mesh._gpu.indexBuffer));
        return { picture: inPass(false), shadow: inPass(true) };
    };
    return { lite, engine, scene, shadows, set, stand, box, drawn, booth: makeBooth(engine, scene, shadows, set) };
}

const both = { picture: true, shadow: true };
const cases = (["pcf", "esm", "csm", "cached csm"] as const).flatMap((kind) =>
    // The ESM generator has no caster view for shader materials.
    (kind === "esm" ? (["standard", "pbr"] as const) : (["standard", "pbr", "shader"] as const)).map((family) => [kind, family] as const)
);

test.each(cases)("%s: a %s product is in the picture with its shadow", async (kind, family) => {
    const { scene, set, stand, box, drawn, booth } = await studio(kind);
    const product = box(family, 2);
    const part = box(family, 3);
    part.parent = product;
    product.children.push(part);
    await booth.photograph(product);
    for (const mesh of [stand, product, part]) expect(drawn(mesh)).toEqual(both);

    passes = [];
    const second = box("pbr", 4);
    await booth.photograph(second);
    for (const mesh of [stand, product, part, second]) expect(drawn(mesh)).toEqual(both);

    const count = scene.meshes.length;
    await booth.photograph(product);
    expect(scene.meshes.length).toBe(count);
    expect(set).toEqual([stand]);
});

test("overlapping calls are photographed in order, and a failure does not block the next", async () => {
    const { scene, box, drawn, booth } = await studio("pcf");
    const [first, broken, last] = [box("pbr", 1), box("standard", 2), box("standard", 3)];
    broken._disposed = true;
    const order: string[] = [];
    passes = [];
    const one = booth.photograph(first).then(() => {
        order.push("first");
        expect(drawn(first)).toEqual(both);
        expect(scene.meshes).not.toContain(last);
    });
    const two = expect(booth.photograph(broken)).rejects.toThrow();
    const three = booth.photograph(last).then(() => order.push("last"));
    await Promise.all([one, two, three]);
    expect(order).toEqual(["first", "last"]);
    expect(drawn(last)).toEqual(both);
});

test("the fake device notices a picture that was drawn too early", async () => {
    const { lite, engine, scene, shadows, stand, box, drawn } = await studio("pcf");
    const product = box("pbr", 2);
    lite.addToScene(scene, product);
    lite.setShadowTaskCasterMeshes(shadows, [stand, product]);
    lite.renderFrame(engine, 0);
    expect(drawn(product)).toEqual({ picture: false, shadow: false });
});
