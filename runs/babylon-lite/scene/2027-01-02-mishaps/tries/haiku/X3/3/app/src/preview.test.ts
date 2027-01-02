import { beforeEach, describe, expect, it, vi } from "vitest";

const lite = vi.hoisted(() => ({
    prepare: vi.fn(),
    addMeshes: vi.fn(),
    addTask: vi.fn(),
    createRenderTask: vi.fn(),
    createRenderTargetTexture: vi.fn(),
}));

vi.mock("@babylonjs/lite", () => ({
    addMeshesToTask: lite.addMeshes,
    addTask: lite.addTask,
    createRenderTargetTexture: lite.createRenderTargetTexture,
    createRenderTask: lite.createRenderTask,
    isShaderMaterial: (material: { kind?: string } | undefined) => material?.kind === "shader",
    prepareShaderMaterialPipelineForTask: lite.prepare,
}));

import { makePreview } from "./preview";

type FakeTask = { enabled?: boolean; config: { autoMirror?: boolean } };

function deferred() {
    let resolve!: () => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<void>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

function part(name: string, extra: Record<string, unknown> = {}) {
    return { name, material: { kind: "shader" }, ...extra } as any;
}

let task: FakeTask;
const texture = { fake: "texture2d" };
const engine = {} as any;
const scene = { surface: { format: "bgra8unorm" } } as any;

beforeEach(() => {
    vi.resetAllMocks();
    task = { enabled: undefined, config: {} };
    lite.createRenderTargetTexture.mockReturnValue({ rt: { fake: "rt" }, texture, depthTexture: null });
    lite.createRenderTask.mockImplementation((config: { autoMirror?: boolean }) => {
        task.config = config;
        return task;
    });
    lite.prepare.mockResolvedValue(undefined);
});

describe("makePreview", () => {
    it("compiles nothing and draws nothing until show() is called", () => {
        const preview = makePreview(engine, scene, [part("a"), part("b")]);

        expect(preview.texture).toBe(texture);
        expect(lite.prepare).not.toHaveBeenCalled();
        expect(lite.addMeshes).not.toHaveBeenCalled();
        expect(task.enabled).toBe(false);
        expect(task.config.autoMirror).toBe(false);
        expect(lite.addTask).toHaveBeenCalledWith(scene, task);
    });

    it("allocates the 256x256 target in the scene's colour format with the scene's depth format", () => {
        makePreview(engine, scene, [part("a")]);

        const [, descriptor] = lite.createRenderTargetTexture.mock.calls[0];
        expect(descriptor).toMatchObject({
            format: "bgra8unorm",
            dFormat: "depth24plus-stencil8",
            samples: 1,
            size: { width: 256, height: 256 },
        });
    });

    it("rejects a part whose material is not a ShaderMaterial", () => {
        expect(() => makePreview(engine, scene, [{ name: "std", material: { kind: "standard" } } as any])).toThrow(
            /ShaderMaterial/,
        );
    });

    it("passes the layout of each part to the preparation call", () => {
        const colored = part("colored", { thinInstances: { colors: new Float32Array(4), count: 1 } });
        const instanced = part("instanced", { thinInstances: { colors: null, count: 1 } });
        const plain = part("plain");
        const preview = makePreview(engine, scene, [colored, instanced, plain]);

        void preview.show();

        const layouts = lite.prepare.mock.calls.map(([, , layout]) => layout);
        expect(layouts).toEqual(["thin-instances-color", "thin-instances", "mesh"]);
        expect(lite.prepare.mock.calls.map(([, , , mesh]) => mesh)).toEqual([colored, instanced, plain]);
    });
});

describe("show", () => {
    it("does not resolve or attach parts until their pipelines are prepared", async () => {
        const gate = deferred();
        lite.prepare.mockReturnValue(gate.promise);
        const parts = [part("a")];
        const preview = makePreview(engine, scene, parts);

        let resolved = false;
        const opening = preview.show().then(() => {
            resolved = true;
        });
        await Promise.resolve();
        expect(resolved).toBe(false);
        expect(lite.addMeshes).not.toHaveBeenCalled();
        expect(task.enabled).toBe(false);

        gate.resolve();
        await opening;

        expect(lite.addMeshes).toHaveBeenCalledWith(task, parts);
        expect(task.enabled).toBe(true);
    });

    it("prepares before attaching and attaches before enabling", async () => {
        const preview = makePreview(engine, scene, [part("a")]);
        const enabledAtCall: Array<boolean | undefined> = [];
        lite.addMeshes.mockImplementation(() => enabledAtCall.push(task.enabled));

        await preview.show();

        const prepareOrder = lite.prepare.mock.invocationCallOrder[0];
        const attachOrder = lite.addMeshes.mock.invocationCallOrder[0];
        expect(prepareOrder).toBeLessThan(attachOrder);
        expect(enabledAtCall).toEqual([false]);
        expect(task.enabled).toBe(true);
    });

    it("returns the same promise for overlapping calls and does nothing when already open", async () => {
        const preview = makePreview(engine, scene, [part("a")]);

        const first = preview.show();
        const second = preview.show();
        expect(second).toBe(first);
        await first;

        await preview.show();
        expect(lite.prepare).toHaveBeenCalledTimes(1);
        expect(lite.addMeshes).toHaveBeenCalledTimes(1);
    });

    it("rejects when a pipeline fails and stays closed, then retries cleanly", async () => {
        lite.prepare.mockRejectedValueOnce(new Error("compile failed")).mockResolvedValue(undefined);
        const preview = makePreview(engine, scene, [part("a")]);

        await expect(preview.show()).rejects.toThrow("compile failed");
        expect(task.enabled).toBe(false);
        expect(lite.addMeshes).not.toHaveBeenCalled();

        await preview.show();
        expect(task.enabled).toBe(true);
        expect(lite.addMeshes).toHaveBeenCalledTimes(1);
    });
});

describe("hide", () => {
    it("stops drawing, and reopening reuses the attached parts", async () => {
        const parts = [part("a")];
        const preview = makePreview(engine, scene, parts);
        await preview.show();
        expect(task.enabled).toBe(true);

        preview.hide();
        expect(task.enabled).toBe(false);

        await preview.show();
        expect(task.enabled).toBe(true);
        expect(lite.addMeshes).toHaveBeenCalledTimes(1);
    });

    it("cancels a show() still preparing, so it never enables the parts", async () => {
        const gate = deferred();
        lite.prepare.mockReturnValue(gate.promise);
        const preview = makePreview(engine, scene, [part("a")]);

        const opening = preview.show();
        preview.hide();
        gate.resolve();

        await expect(opening).rejects.toThrow(/hide\(\) was called/);
        expect(task.enabled).toBe(false);
        expect(lite.addMeshes).not.toHaveBeenCalled();
    });

    it("lets a new show() after a cancelled one open the preview", async () => {
        const gate = deferred();
        lite.prepare.mockReturnValueOnce(gate.promise).mockResolvedValue(undefined);
        const preview = makePreview(engine, scene, [part("a")]);

        const cancelled = preview.show();
        preview.hide();
        const reopened = preview.show();
        gate.resolve();

        await expect(cancelled).rejects.toThrow();
        await reopened;
        expect(task.enabled).toBe(true);
    });
});
