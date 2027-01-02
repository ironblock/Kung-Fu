import { beforeEach, describe, expect, it, vi } from "vitest";

// Stand-ins for the Babylon Lite calls that src/preview.ts makes. No GPU is needed: a fake
// "frame" counts the renderables a task would draw, the same way the real task skips
// disabled work.
const lite = vi.hoisted(() => {
    type Gate = { promise: Promise<void>; resolve: () => void; reject: (e: unknown) => void };
    const gate = (): Gate => {
        let resolve!: () => void;
        let reject!: (e: unknown) => void;
        const promise = new Promise<void>((res, rej) => {
            resolve = res;
            reject = rej;
        });
        return { promise, resolve, reject };
    };
    return {
        gate,
        registerGates: [] as Gate[],
        registerCalls: [] as unknown[],
        unregisterCalls: [] as unknown[],
        prepareCalls: [] as { task: unknown; material: unknown; layout: string; mesh: unknown }[],
        prepareGate: null as Gate | null,
        failNextRegister: false,
    };
});

vi.mock("@babylonjs/lite", () => ({
    createSceneContext: () => ({ camera: null, clearColor: { r: 0, g: 0, b: 0, a: 1 }, meshes: [], _renderables: [], _registered: false, tasks: [] }),
    addToScene: (scene: { meshes: unknown[] }, mesh: unknown) => {
        scene.meshes.push(mesh);
    },
    createRenderTargetTexture: (_engine: unknown, desc: unknown) => ({ rt: { desc }, texture: { width: 256, height: 256 } }),
    createRenderTask: (config: unknown, _engine: unknown, scene: unknown) => ({ config, scene, enabled: undefined }),
    addTaskAtStart: (scene: { tasks: unknown[] }, task: unknown) => {
        scene.tasks.unshift(task);
    },
    isShaderMaterial: (m: { kind?: string }) => m.kind === "shader",
    prepareShaderMaterialPipelineForTask: async (task: unknown, material: unknown, layout: string, mesh: unknown) => {
        lite.prepareCalls.push({ task, material, layout, mesh });
        if (lite.prepareGate) await lite.prepareGate.promise;
    },
    registerScene: async (scene: { _registered: boolean; meshes: unknown[]; _renderables: unknown[] }) => {
        lite.registerCalls.push(scene);
        if (lite.failNextRegister) {
            lite.failNextRegister = false;
            throw new Error("build failed");
        }
        const g = lite.gate();
        lite.registerGates.push(g);
        await g.promise;
        // Builds the scene's renderables (one per mesh), then attaches the scene to the canvas.
        scene._renderables = scene.meshes.map((mesh) => ({ mesh }));
        scene._registered = true;
    },
    unregisterScene: (scene: { _registered: boolean }) => {
        lite.unregisterCalls.push(scene);
        scene._registered = false;
    },
}));

import { makePreview } from "./preview";

type FakeScene = {
    camera: unknown;
    clearColor: unknown;
    meshes: unknown[];
    _renderables: unknown[];
    _registered: boolean;
    tasks: FakeTask[];
};
type FakeTask = { enabled: boolean | undefined; scene: FakeScene; config: { cam?: unknown; clrColor?: unknown } };

/** Draw count for one frame of the preview task, following the real gate: disabled means no work. */
function frame(task: FakeTask): number {
    if (task.enabled === false) return 0;
    return task.scene._renderables.length;
}

function setup() {
    const engine = {} as never;
    const main = { camera: { id: "cam-1" }, clearColor: { r: 0.1, g: 0.2, b: 0.3, a: 1 }, meshes: [], _renderables: [], _registered: false, tasks: [] } as unknown as FakeScene;
    const parts = [
        { name: "a", material: { kind: "shader" } },
        { name: "b", material: { kind: "shader" } },
        { name: "c", material: { kind: "standard" } },
    ];
    const preview = makePreview(engine, main as never, parts as never);
    const task = main.tasks[0];
    return { main, parts, preview, task };
}

beforeEach(() => {
    lite.registerGates.length = 0;
    lite.registerCalls.length = 0;
    lite.unregisterCalls.length = 0;
    lite.prepareCalls.length = 0;
    lite.prepareGate = null;
    lite.failNextRegister = false;
});

describe("makePreview", () => {
    it("puts the task at the start of the main scene's frame graph, disabled", () => {
        const { main, task } = setup();
        expect(main.tasks).toHaveLength(1);
        expect(task.enabled).toBe(false);
        expect(frame(task)).toBe(0);
    });

    it("does not build or attach anything until show() is called", () => {
        const { task } = setup();
        expect(lite.registerCalls).toHaveLength(0);
        expect(frame(task)).toBe(0);
    });

    it("keeps the parts in a private scene, not the main scene", () => {
        const { main, task } = setup();
        expect(main.meshes).toHaveLength(0);
        expect(task.scene).not.toBe(main);
        expect(task.scene.meshes).toHaveLength(3);
    });

    it("reads camera and clear colour from the main scene on every frame", () => {
        const { main, task } = setup();
        expect(task.config.cam).toBe(main.camera);
        const cam2 = { id: "cam-2" };
        main.camera = cam2;
        expect(task.config.cam).toBe(cam2);
        const bg = { r: 1, g: 1, b: 1, a: 1 };
        main.clearColor = bg;
        expect(task.config.clrColor).toBe(bg);
    });
});

describe("show / hide", () => {
    it("draws every part on the next frame after show() resolves", async () => {
        const { preview, task } = setup();
        const shown = preview.show();
        await Promise.resolve();
        lite.registerGates[0].resolve();
        await shown;
        expect(frame(task)).toBe(3);
    });

    it("never attaches the private scene to the canvas", async () => {
        const { preview, task } = setup();
        const shown = preview.show();
        lite.registerGates[0].resolve();
        await shown;
        expect(task.scene._registered).toBe(false);
        expect(lite.unregisterCalls).toHaveLength(1);
        expect(lite.unregisterCalls[0]).toBe(task.scene);
    });

    it("compiles shader pipelines for shader parts only, with the task as target", async () => {
        const { preview, task, parts } = setup();
        const shown = preview.show();
        lite.registerGates[0].resolve();
        await shown;
        expect(lite.prepareCalls.map((c) => c.mesh)).toEqual([parts[0], parts[1]]);
        for (const call of lite.prepareCalls) {
            expect(call.task).toBe(task);
            expect(call.layout).toBe("mesh");
        }
    });

    it("does not enable the task until pipeline preparation finishes", async () => {
        const { preview, task } = setup();
        lite.prepareGate = lite.gate();
        const shown = preview.show();
        lite.registerGates[0].resolve();
        await new Promise((r) => setTimeout(r, 0));
        expect(task.enabled).toBe(false);
        expect(frame(task)).toBe(0);
        lite.prepareGate.resolve();
        await shown;
        expect(task.enabled).toBe(true);
        expect(frame(task)).toBe(3);
    });

    it("stops drawing as soon as hide() returns", async () => {
        const { preview, task } = setup();
        const shown = preview.show();
        lite.registerGates[0].resolve();
        await shown;
        expect(frame(task)).toBe(3);
        preview.hide();
        expect(frame(task)).toBe(0);
    });

    it("stays hidden when hide() runs while show() is still waiting", async () => {
        const { preview, task } = setup();
        const shown = preview.show();
        preview.hide();
        lite.registerGates[0].resolve();
        await shown;
        expect(task.enabled).toBe(false);
        expect(frame(task)).toBe(0);
    });

    it("can be opened again after hide(), and builds only once", async () => {
        const { preview, task } = setup();
        const first = preview.show();
        lite.registerGates[0].resolve();
        await first;
        preview.hide();
        await preview.show();
        expect(frame(task)).toBe(3);
        expect(lite.registerCalls).toHaveLength(1);
        expect(lite.unregisterCalls).toHaveLength(1);
    });

    it("lets concurrent show() calls both finish with the preview open", async () => {
        const { preview, task } = setup();
        const a = preview.show();
        const b = preview.show();
        lite.registerGates[0].resolve();
        await Promise.all([a, b]);
        expect(frame(task)).toBe(3);
    });

    it("retries the build after a failure", async () => {
        const { preview, task } = setup();
        lite.failNextRegister = true;
        await expect(preview.show()).rejects.toThrow("build failed");
        expect(frame(task)).toBe(0);
        const second = preview.show();
        // The failed attempt never reached the gate, so the retry's gate is the first one.
        lite.registerGates[0].resolve();
        await second;
        expect(frame(task)).toBe(3);
        expect(lite.registerCalls).toHaveLength(2);
    });

    it("exposes a 256 by 256 texture", () => {
        const { preview } = setup();
        expect(preview.texture).toEqual({ width: 256, height: 256 });
    });
});
