import { beforeEach, describe, expect, it, vi } from "vitest";
import * as lite from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";
import { makeFeed } from "./feed.ts";

// These tests check the wiring only. Rendering needs a WebGPU device, which this
// environment does not have, so the library is replaced with mocks.
vi.mock("@babylonjs/lite", () => ({
    addMeshesToTask: vi.fn(),
    addTaskAtStart: vi.fn(),
    addTaskBefore: vi.fn(),
    createRenderTask: vi.fn((config: unknown) => ({ config })),
    createSurfaceRenderTargetTexture: vi.fn(() => ({ rt: { kind: "rt" }, texture: { kind: "texture" }, depthTexture: null })),
    enableRenderTaskMeshRefresh: vi.fn(),
    onBeforeRender: vi.fn(),
    onRenderTargetTextureResize: vi.fn(() => () => {}),
    setShaderTexture: vi.fn(),
}));

const mocked = vi.mocked(lite);

function makeScene(hasDefaultTask = true) {
    return {
        surface: { format: "bgra8unorm", canvas: {} },
        clearColor: { r: 0, g: 0, b: 0, a: 1 },
        defaultRenderTask: hasDefaultTask ? { name: "scene" } : undefined,
    } as unknown as SceneContext;
}

function makeMaterial(samplers: string[]) {
    return { samplerDecls: samplers.map((name) => ({ name })) };
}

function makeScreen(material: object = makeMaterial(["feed"])) {
    return { material } as unknown as Mesh;
}

const engine = { kind: "engine" } as unknown as EngineContext;

beforeEach(() => {
    vi.clearAllMocks();
});

describe("makeFeed", () => {
    it("sizes the target to the scene's surface, single-sampled, in the scene's format", () => {
        const scene = makeScene();
        makeFeed(engine, scene, []);

        expect(mocked.createSurfaceRenderTargetTexture).toHaveBeenCalledTimes(1);
        const [passedEngine, descriptor] = mocked.createSurfaceRenderTargetTexture.mock.calls[0];
        expect(passedEngine).toBe(engine);
        expect(descriptor).toMatchObject({
            format: "bgra8unorm",
            dFormat: "depth24plus-stencil8",
            samples: 1,
            size: scene.surface,
        });
    });

    it("draws only the subjects, with auto-mirroring off", () => {
        const scene = makeScene();
        const subjects = [{ id: "a" }, { id: "b" }] as unknown as Mesh[];
        makeFeed(engine, scene, subjects);

        expect(mocked.createRenderTask).toHaveBeenCalledTimes(1);
        const [config] = mocked.createRenderTask.mock.calls[0];
        expect(config).toMatchObject({ autoMirror: false, rt: { kind: "rt" } });

        const task = mocked.createRenderTask.mock.results[0].value;
        expect(mocked.enableRenderTaskMeshRefresh).toHaveBeenCalledWith(task);
        expect(mocked.addMeshesToTask).toHaveBeenCalledWith(task, subjects);
    });

    it("runs the feed before the scene's default pass", () => {
        const scene = makeScene();
        const defaultRenderTask = scene.defaultRenderTask;
        makeFeed(engine, scene, []);

        const task = mocked.createRenderTask.mock.results[0].value;
        expect(mocked.addTaskBefore).toHaveBeenCalledWith(scene, task, defaultRenderTask);
        expect(mocked.addTaskAtStart).not.toHaveBeenCalled();
    });

    it("falls back to the start of the frame when the scene has no default task", () => {
        const scene = makeScene(false);
        makeFeed(engine, scene, []);

        const task = mocked.createRenderTask.mock.results[0].value;
        expect(mocked.addTaskAtStart).toHaveBeenCalledWith(scene, task);
        expect(mocked.addTaskBefore).not.toHaveBeenCalled();
    });

    it("binds the feed to every screen it shows", () => {
        const feed = makeFeed(engine, makeScene(), []);
        const materialA = makeMaterial(["feed"]);
        const materialB = makeMaterial(["feed"]);
        feed.showOn(makeScreen(materialA));
        feed.showOn(makeScreen(materialB));

        const texture = mocked.createSurfaceRenderTargetTexture.mock.results[0].value.texture;
        expect(mocked.setShaderTexture).toHaveBeenCalledWith(materialA, "feed", texture);
        expect(mocked.setShaderTexture).toHaveBeenCalledWith(materialB, "feed", texture);
    });

    it("rebinds every shown screen after a resize", () => {
        const feed = makeFeed(engine, makeScene(), []);
        const materialA = makeMaterial(["feed"]);
        const materialB = makeMaterial(["feed"]);
        feed.showOn(makeScreen(materialA));
        feed.showOn(makeScreen(materialB));
        feed.showOn(makeScreen(materialB)); // same material twice: still one rebind

        const onResize = mocked.onRenderTargetTextureResize.mock.calls[0][1] as () => void;
        vi.clearAllMocks();
        onResize();

        expect(mocked.setShaderTexture).toHaveBeenCalledTimes(2);
        expect(mocked.setShaderTexture).toHaveBeenCalledWith(materialA, "feed", expect.anything());
        expect(mocked.setShaderTexture).toHaveBeenCalledWith(materialB, "feed", expect.anything());
    });

    it("refuses a screen whose material has no feed sampler", () => {
        const feed = makeFeed(engine, makeScene(), []);
        expect(() => feed.showOn(makeScreen(makeMaterial(["diffuse"])))).toThrow(/feed/);
        expect(() => feed.showOn(makeScreen({}))).toThrow(/feed/);
        expect(mocked.setShaderTexture).not.toHaveBeenCalled();
    });

    it("refuses a screen that is also a subject", () => {
        const screen = makeScreen();
        const feed = makeFeed(engine, makeScene(), [screen]);
        expect(() => feed.showOn(screen)).toThrow(/subject/);
        expect(mocked.setShaderTexture).not.toHaveBeenCalled();
    });
});
