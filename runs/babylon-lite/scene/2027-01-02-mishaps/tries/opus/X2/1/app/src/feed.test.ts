import { beforeEach, expect, test, vi } from "vitest";
import {
    addToScene,
    createBox,
    createEngine,
    createFreeCamera,
    createPlane,
    createSceneContext,
    createShaderMaterial,
    createStandardMaterial,
    registerScene,
    renderFrame,
    resizeEngine,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";
import { makeFeed } from "./feed.ts";

// The library reads these browser constants when it is imported, so they must exist before that.
vi.hoisted(() => {
    const flags = (...names: string[]) => Object.fromEntries(names.map((name, i) => [name, 1 << i]));
    Object.assign(globalThis, {
        GPUBufferUsage: flags("MAP_READ", "MAP_WRITE", "COPY_SRC", "COPY_DST", "INDEX", "VERTEX", "UNIFORM", "STORAGE", "INDIRECT", "QUERY_RESOLVE"),
        GPUTextureUsage: flags("COPY_SRC", "COPY_DST", "TEXTURE_BINDING", "STORAGE_BINDING", "RENDER_ATTACHMENT"),
        GPUShaderStage: flags("VERTEX", "FRAGMENT", "COMPUTE"),
        GPUColorWrite: { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 },
        GPUMapMode: flags("READ", "WRITE"),
    });
});

// A fake WebGPU device that records, for each submitted frame, the passes and what each draw binds.

interface Tex {
    label: string;
    width: number;
    height: number;
    destroyed: boolean;
}
interface Draw {
    vertex: unknown;
    textures: Tex[];
}
interface Pass {
    target: Tex;
    draws: Draw[];
}

let frames: Pass[][];
let canvas: any;

/** A pass or bundle encoder that appends every draw to `draws`. */
function recorder(draws: Draw[]): any {
    const groups: any[] = [];
    let vertex: unknown;
    return new Proxy({} as any, {
        get:
            (_t, name) =>
            (...a: any[]) => {
                if (name === "setBindGroup") groups[a[0]] = a[1];
                else if (name === "setVertexBuffer" && a[0] === 0) vertex = a[1];
                else if (name === "drawIndexed" || name === "draw") {
                    const textures = groups.flatMap((g) => g.entries.map((e: any) => e.resource?.tex).filter(Boolean));
                    draws.push({ vertex, textures });
                } else if (name === "executeBundles") for (const b of a[0]) draws.push(...b.draws);
                else if (name === "finish") return { draws };
            },
    });
}

function makeTexture(d: any): any {
    const [width, height] = Array.isArray(d.size) ? d.size : [d.size.width, d.size.height];
    const tex: any = { ...d, width, height, destroyed: false };
    tex.createView = () => ({ tex });
    tex.destroy = () => (tex.destroyed = true);
    return tex;
}

function commandEncoder(): any {
    const passes: Pass[] = [];
    return new Proxy({} as any, {
        get: (_t, name) => (d: any) => {
            if (name === "finish") return { passes };
            if (name !== "beginRenderPass") return recorder([]);
            const color = d.colorAttachments[0];
            const pass: Pass = { target: (color.resolveTarget ?? color.view).tex, draws: [] };
            passes.push(pass);
            return recorder(pass.draws);
        },
    });
}

function makeDevice(): any {
    const device: any = {
        features: new Set(),
        limits: new Proxy({}, { get: () => 1 << 28 }),
        lost: new Promise(() => {}),
        queue: {
            writeBuffer() {},
            writeTexture() {},
            onSubmittedWorkDone: async () => {},
            submit(buffers: { passes: Pass[] }[]) {
                for (const { passes } of buffers) {
                    for (const p of passes)
                        for (const t of [p.target, ...p.draws.flatMap((d) => d.textures)])
                            if (t.destroyed) throw new Error(`destroyed texture "${t.label}" used in submit`);
                    if (passes.length) frames.push(passes);
                }
            },
        },
        createTexture: makeTexture,
        createBuffer: (d: any) => ({ ...d, getMappedRange: () => new ArrayBuffer(d.size), unmap() {}, destroy() {} }),
        createRenderBundleEncoder: () => recorder([]),
        createCommandEncoder: commandEncoder,
    };
    // Everything else (pipelines, layouts, bind groups, samplers) is just its own descriptor.
    return new Proxy(device, {
        get: (t, n) => (n in t ? t[n] : String(n).startsWith("create") ? (d: any) => ({ ...d }) : undefined),
    });
}

beforeEach(() => {
    frames = [];
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.stubGlobal("navigator", {
        gpu: {
            getPreferredCanvasFormat: () => "bgra8unorm",
            requestAdapter: async () => ({
                features: new Set(),
                limits: {},
                info: {},
                requestDevice: async () => makeDevice(),
            }),
        },
    });
    canvas = { width: 300, height: 150, clientWidth: 800, clientHeight: 600, setAttribute() {} };
    canvas.getContext = () => ({
        configure() {},
        getCurrentTexture: () => makeTexture({ label: "canvas", size: [canvas.width, canvas.height] }),
    });
});

function makeScreen(engine: EngineContext): Mesh {
    const screen = createPlane(engine, { size: 1 });
    screen.material = createShaderMaterial({
        vertexSource: "-",
        fragmentSource: "-",
        attributes: ["position", "uv"],
        uniforms: ["worldViewProjection"],
        samplers: ["feed"],
    });
    return screen;
}

async function setup(): Promise<{ engine: EngineContext; scene: SceneContext; subject: Mesh }> {
    const engine = await createEngine(canvas);
    const scene = createSceneContext(engine);
    addToScene(scene, createFreeCamera({ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: 0 }));
    const subject = createBox(engine, 1);
    const other = createBox(engine, 2);
    for (const mesh of [subject, other]) {
        mesh.material = createStandardMaterial();
        addToScene(scene, mesh);
    }
    return { engine, scene, subject };
}

const positions = (mesh: Mesh): unknown => (mesh as any)._gpu.positionBuffer;
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 30));

/** Draw one frame; check the feed pass, and that each screen samples this very frame's picture. */
function checkFrame(engine: EngineContext, subjects: Mesh[], screens: Mesh[]): void {
    frames.length = 0;
    renderFrame(engine, 16);
    expect(frames).toHaveLength(1);
    expect(frames[0]!.map((p) => p.target.label)).toEqual(["feed", "canvas"]);
    const [feed, main] = frames[0] as [Pass, Pass];
    expect([feed.target.width, feed.target.height]).toEqual([canvas.width, canvas.height]);
    expect(feed.draws.map((d) => d.vertex)).toEqual(subjects.map(positions));
    for (const screen of screens) {
        const draws = main.draws.filter((d) => d.vertex === positions(screen));
        expect(draws).toHaveLength(1);
        expect(draws[0]!.textures).toHaveLength(1);
        expect(draws[0]!.textures[0] === feed.target).toBe(true);
    }
}

function resize(engine: EngineContext, width: number, height: number): void {
    canvas.clientWidth = width;
    canvas.clientHeight = height;
    resizeEngine(engine);
    expect([canvas.width, canvas.height]).toEqual([width, height]);
}

test("screens hung before and during the run stay live through every resize", async () => {
    const { engine, scene, subject } = await setup();
    const feed = makeFeed(engine, scene, [subject]);
    const screens = [makeScreen(engine), makeScreen(engine)];
    for (const screen of screens) {
        addToScene(scene, screen);
        feed.showOn(screen);
    }
    resize(engine, 640, 480); // before the scene is registered
    await registerScene(scene);
    checkFrame(engine, [subject], screens);

    resize(engine, 1000, 500);
    checkFrame(engine, [subject], screens);

    const late = makeScreen(engine);
    feed.showOn(late);
    addToScene(scene, late);
    renderFrame(engine, 16);
    await settle();
    screens.push(late);
    checkFrame(engine, [subject], screens);

    for (const [width, height] of [[320, 200], [321, 200], [1000, 500]] as const) {
        resize(engine, width, height);
        checkFrame(engine, [subject], screens);
        await settle(); // old textures are destroyed here
        checkFrame(engine, [subject], screens);
    }

    resize(engine, 400, 300);
    resize(engine, 500, 300); // twice within one frame
    checkFrame(engine, [subject], screens);
    await settle();
    checkFrame(engine, [subject], screens);
});

test("the first screen can be hung while the app runs", async () => {
    const { engine, scene, subject } = await setup();
    const feed = makeFeed(engine, scene, [subject]);
    await registerScene(scene);
    checkFrame(engine, [subject], []);

    const screen = makeScreen(engine);
    addToScene(scene, screen);
    feed.showOn(screen);
    renderFrame(engine, 16);
    await settle();
    checkFrame(engine, [subject], [screen]);
    resize(engine, 400, 300);
    checkFrame(engine, [subject], [screen]);
});

test("with no subjects the picture is empty", async () => {
    const { engine, scene } = await setup();
    const feed = makeFeed(engine, scene, []);
    const screen = makeScreen(engine);
    addToScene(scene, screen);
    feed.showOn(screen);
    await registerScene(scene);
    checkFrame(engine, [], [screen]);
});

test("a subject given a new material stays in the picture", async () => {
    const { engine, scene, subject } = await setup();
    makeFeed(engine, scene, [subject]);
    await registerScene(scene);
    subject.material = createStandardMaterial();
    checkFrame(engine, [subject], []);
});
