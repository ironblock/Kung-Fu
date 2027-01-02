import { beforeEach, describe, expect, it, vi } from "vitest";

const lite = vi.hoisted(() => ({
    createRenderTargetTexture: vi.fn(),
    createRenderTask: vi.fn(),
    addTaskAtStart: vi.fn(),
    addMeshesToTask: vi.fn(),
    removeMeshesFromTask: vi.fn(),
    prepareShaderMaterialPipelineForTask: vi.fn(),
    isShaderMaterial: vi.fn(),
}));

vi.mock("@babylonjs/lite", () => lite);

import { makePreview } from "./preview";

type Pending = { resolve: () => void; reject: (e: unknown) => void };

let task: { name: string; executionEnabled?: boolean };
let pendingPrepares: Pending[];
let engine: { format: string };
let scene: { clearColor: { r: number; g: number; b: number; a: number } };
const texture = { kind: "texture" };
const rt = { kind: "rt" };

function shaderMesh(id: string, thinInstances?: { colors?: Float32Array | null }) {
    return {
        id,
        material: { kind: "shader", id },
        thinInstances,
    } as unknown as import("@babylonjs/lite").Mesh;
}

function flush(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
    vi.clearAllMocks();
    task = { name: "preview" };
    pendingPrepares = [];
    engine = { format: "bgra8unorm" };
    scene = { clearColor: { r: 0, g: 0, b: 0, a: 1 } };
    lite.createRenderTargetTexture.mockReturnValue({ rt, texture, depthTexture: null });
    lite.createRenderTask.mockImplementation(() => task);
    lite.isShaderMaterial.mockImplementation(
        (m: { kind?: string }) => m.kind === "shader",
    );
    lite.prepareShaderMaterialPipelineForTask.mockImplementation(
        () =>
            new Promise<void>((resolve, reject) => {
                pendingPrepares.push({ resolve, reject });
            }),
    );
});

function resolveAllPrepares() {
    for (const p of pendingPrepares.splice(0)) p.resolve();
}

describe("makePreview", () => {
    it("allocates a 256x256 target and returns its texture", () => {
        makePreview(engine as never, scene as never, [shaderMesh("a")]);
        expect(lite.createRenderTargetTexture).toHaveBeenCalledWith(
            engine,
            expect.objectContaining({
                format: "bgra8unorm",
                samples: 1,
                size: { width: 256, height: 256 },
            }),
        );
    });

    it("creates a task that ignores the scene's own meshes and is off by default", () => {
        makePreview(engine as never, scene as never, []);
        expect(lite.createRenderTask).toHaveBeenCalledWith(
            expect.objectContaining({ rt, autoMirror: false }),
            engine,
            scene,
        );
        expect(task.executionEnabled).toBe(false);
        expect(lite.addTaskAtStart).toHaveBeenCalledWith(scene, task);
    });

    it("does no pipeline or mesh work until show()", () => {
        makePreview(engine as never, scene as never, [shaderMesh("a")]);
        expect(lite.prepareShaderMaterialPipelineForTask).not.toHaveBeenCalled();
        expect(lite.addMeshesToTask).not.toHaveBeenCalled();
    });
});

describe("show / hide", () => {
    it("resolves show() only after pipelines are prepared, then draws all parts", async () => {
        const a = shaderMesh("a");
        const b = shaderMesh("b", { colors: null });
        const preview = makePreview(engine as never, scene as never, [a, b]);

        let resolved = false;
        const shown = preview.show().then(() => {
            resolved = true;
        });
        await flush();
        expect(lite.prepareShaderMaterialPipelineForTask).toHaveBeenCalledWith(
            task,
            a.material,
            "mesh",
            a,
        );
        expect(lite.prepareShaderMaterialPipelineForTask).toHaveBeenCalledWith(
            task,
            b.material,
            "thin-instances",
            b,
        );
        expect(resolved).toBe(false);
        expect(lite.addMeshesToTask).not.toHaveBeenCalled();

        resolveAllPrepares();
        await shown;
        expect(task.executionEnabled).toBe(true);
        expect(lite.addMeshesToTask).toHaveBeenCalledWith(task, [a, b]);
    });

    it("hide() stops drawing and removes the parts; show() again draws them", async () => {
        const a = shaderMesh("a");
        const preview = makePreview(engine as never, scene as never, [a]);

        const first = preview.show();
        resolveAllPrepares();
        await first;

        preview.hide();
        expect(task.executionEnabled).toBe(false);
        expect(lite.removeMeshesFromTask).toHaveBeenCalledWith(task, [a]);

        const second = preview.show();
        await flush();
        // Pipelines are cached on the preview, so no second compile is requested.
        expect(lite.prepareShaderMaterialPipelineForTask).toHaveBeenCalledTimes(1);
        await second;
        expect(task.executionEnabled).toBe(true);
        expect(lite.addMeshesToTask).toHaveBeenCalledTimes(2);
    });

    it("does not draw if hidden while pipelines are still compiling", async () => {
        const preview = makePreview(engine as never, scene as never, [shaderMesh("a")]);
        const shown = preview.show();
        preview.hide();
        resolveAllPrepares();
        await shown;
        expect(task.executionEnabled).toBe(false);
        expect(lite.addMeshesToTask).not.toHaveBeenCalled();
    });

    it("retries pipeline preparation after a failure", async () => {
        const preview = makePreview(engine as never, scene as never, [shaderMesh("a")]);
        const first = preview.show();
        await flush();
        pendingPrepares.splice(0)[0].reject(new Error("compile failed"));
        await expect(first).rejects.toThrow("compile failed");
        expect(lite.addMeshesToTask).not.toHaveBeenCalled();

        const second = preview.show();
        await flush();
        expect(lite.prepareShaderMaterialPipelineForTask).toHaveBeenCalledTimes(2);
        resolveAllPrepares();
        await second;
        expect(task.executionEnabled).toBe(true);
    });

    it("skips pipeline preparation for non-shader parts but still draws them", async () => {
        const plain = { id: "plain", material: { kind: "standard" }, thinInstances: undefined };
        const preview = makePreview(engine as never, scene as never, [
            plain as unknown as import("@babylonjs/lite").Mesh,
        ]);
        await preview.show();
        expect(lite.prepareShaderMaterialPipelineForTask).not.toHaveBeenCalled();
        expect(lite.addMeshesToTask).toHaveBeenCalledWith(task, [plain]);
    });

    it("hide() before any show() is a no-op for the parts", () => {
        const preview = makePreview(engine as never, scene as never, [shaderMesh("a")]);
        preview.hide();
        expect(lite.removeMeshesFromTask).not.toHaveBeenCalled();
        expect(task.executionEnabled).toBe(false);
    });
});
