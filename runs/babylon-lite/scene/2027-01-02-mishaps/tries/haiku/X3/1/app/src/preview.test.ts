import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mesh } from "@babylonjs/lite";
import { makePreview } from "./preview";

// The library needs a GPU, so it is replaced with recording fakes. These tests check the
// order and gating rules of makePreview, not rendering output.
const fake = vi.hoisted(() => {
	type Deferred = { promise: Promise<void>; resolve(): void };
	const deferred = (): Deferred => {
		let resolve!: () => void;
		const promise = new Promise<void>((r) => (resolve = r));
		return { promise, resolve };
	};
	return {
		log: [] as string[],
		prepareGate: null as Deferred | null,
		registerGate: null as Deferred | null,
		previewScene: null as null | { camera: unknown },
		task: null as null | { enabled: boolean | undefined },
		beforeRender: null as null | (() => void),
		deferred,
	};
});

vi.mock("@babylonjs/lite", () => ({
	createRenderTargetTexture: (_engine: unknown, desc: { lbl?: string }) => {
		fake.log.push("createRenderTargetTexture");
		return { rt: { id: "rt", lbl: desc.lbl }, texture: { id: "texture" } };
	},
	createSceneContext: (_surface: unknown, _opts: unknown) => {
		fake.log.push("createSceneContext");
		fake.previewScene = { camera: null };
		return fake.previewScene;
	},
	addToScene: (_scene: unknown, _part: unknown) => {
		fake.log.push("addToScene");
	},
	createRenderTask: (_config: unknown, _engine: unknown, _scene: unknown) => {
		fake.log.push("createRenderTask");
		fake.task = { enabled: undefined };
		return fake.task;
	},
	addTask: (_scene: unknown, _task: unknown) => {
		fake.log.push("addTask");
	},
	onBeforeRender: (_scene: unknown, cb: () => void) => {
		fake.beforeRender = cb;
	},
	isShaderMaterial: (material: { isShader?: boolean }) => material.isShader === true,
	prepareShaderMaterialPipeline: async (_engine: unknown, _material: unknown, layout: string) => {
		fake.log.push(`prepare:${layout}`);
		if (fake.prepareGate) await fake.prepareGate.promise;
	},
	registerScene: async (_scene: unknown) => {
		fake.log.push("register");
		if (fake.registerGate) await fake.registerGate.promise;
	},
	unregisterScene: (_scene: unknown) => {
		fake.log.push("unregister");
	},
}));

const engine = { id: "engine" } as never;
const surface = { id: "surface" };
const mainCamera = { id: "camera-1" };
const mainScene = { surface, camera: mainCamera as unknown };

function shaderPart(thinInstances: unknown = null): Mesh {
	return { material: { isShader: true, id: "mat" }, thinInstances } as unknown as Mesh;
}

/** Lets pending microtasks run, so a gated step has reached its await. */
async function flush(): Promise<void> {
	for (let i = 0; i < 5; i++) await Promise.resolve();
}

describe("makePreview", () => {
	beforeEach(() => {
		fake.log.length = 0;
		fake.prepareGate = null;
		fake.registerGate = null;
		fake.beforeRender = null;
		fake.previewScene = null;
		fake.task = null;
		mainScene.camera = mainCamera;
	});

	it("compiles and registers nothing until show() is called", () => {
		makePreview(engine, mainScene as never, [shaderPart()]);
		expect(fake.log.some((entry) => entry.startsWith("prepare:"))).toBe(false);
		expect(fake.log).not.toContain("register");
		expect(fake.task?.enabled).toBe(false);
	});

	it("rejects parts that do not use a ShaderMaterial", () => {
		const plain = { material: { isShader: false } } as unknown as Mesh;
		expect(() => makePreview(engine, mainScene as never, [plain])).toThrow(/ShaderMaterial/);
	});

	it("prepares pipelines before registering, and enables the task only when shown", async () => {
		const preview = makePreview(engine, mainScene as never, [shaderPart()]);
		fake.prepareGate = fake.deferred();
		fake.registerGate = fake.deferred();

		const opening = preview.show();
		await flush();
		expect(fake.log).toContain("prepare:mesh");
		expect(fake.log).not.toContain("register");
		expect(fake.task?.enabled).toBe(false);

		fake.prepareGate.resolve();
		await flush();
		expect(fake.log).toContain("register");
		expect(fake.task?.enabled).toBe(false);

		fake.registerGate.resolve();
		await opening;
		expect(fake.task?.enabled).toBe(true);
	});

	it("prepares the colour thin-instance layout too when the part has colours", async () => {
		const preview = makePreview(engine, mainScene as never, [
			shaderPart({ matrices: new Float32Array(16), count: 1, colors: new Float32Array(4) }),
		]);
		await preview.show();
		expect(fake.log).toContain("prepare:thin-instances");
		expect(fake.log).toContain("prepare:thin-instances-color");
	});

	it("follows the main camera, including changes while open", async () => {
		const preview = makePreview(engine, mainScene as never, [shaderPart()]);
		await preview.show();
		expect(fake.previewScene?.camera).toBe(mainCamera);

		const next = { id: "camera-2" };
		mainScene.camera = next;
		fake.beforeRender?.();
		expect(fake.previewScene?.camera).toBe(next);
	});

	it("disables and unregisters on hide(), and can be opened again", async () => {
		const preview = makePreview(engine, mainScene as never, [shaderPart()]);
		await preview.show();
		preview.hide();
		expect(fake.task?.enabled).toBe(false);
		expect(fake.log.at(-1)).toBe("unregister");

		fake.log.length = 0;
		await preview.show();
		expect(fake.log).toContain("register");
		expect(fake.task?.enabled).toBe(true);
	});

	it("does not register when hidden while pipelines are still preparing", async () => {
		const preview = makePreview(engine, mainScene as never, [shaderPart()]);
		fake.prepareGate = fake.deferred();
		const opening = preview.show();
		preview.hide();
		fake.prepareGate.resolve();
		await expect(opening).rejects.toThrow(/hidden before/);
		expect(fake.log).not.toContain("register");
		expect(fake.task?.enabled).toBe(false);
	});

	it("unregisters when hidden while registration is still pending", async () => {
		const preview = makePreview(engine, mainScene as never, [shaderPart()]);
		fake.registerGate = fake.deferred();
		const opening = preview.show();
		await flush();
		preview.hide();
		fake.registerGate.resolve();
		await expect(opening).rejects.toThrow(/hidden before/);
		expect(fake.log.at(-1)).toBe("unregister");
		expect(fake.task?.enabled).toBe(false);
	});

	it("registers once when show() is called repeatedly", async () => {
		const preview = makePreview(engine, mainScene as never, [shaderPart()]);
		await Promise.all([preview.show(), preview.show()]);
		expect(fake.log.filter((entry) => entry === "register")).toHaveLength(1);
	});
});
