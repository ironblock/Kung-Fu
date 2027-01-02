import {
	addTask,
	addToScene,
	createRenderTargetTexture,
	createRenderTask,
	createSceneContext,
	isShaderMaterial,
	onBeforeRender,
	prepareShaderMaterialPipeline,
	registerScene,
	unregisterScene,
} from "@babylonjs/lite";
import type {
	EngineContext,
	Mesh,
	SceneContext,
	ShaderMaterialPipelineLayout,
	Texture2D,
} from "@babylonjs/lite";

export interface Preview {
	texture: Texture2D;
	show(): Promise<void>;
	hide(): void;
}

const PREVIEW_SIZE = 256;

/** Pipeline layouts a part can be drawn with, matching the ones the library selects for a mesh. */
function layoutsFor(part: Mesh): ShaderMaterialPipelineLayout[] {
	const instances = part.thinInstances;
	if (!instances) return ["mesh"];
	return instances.colors ? ["thin-instances", "thin-instances-color"] : ["thin-instances"];
}

/**
 * Creates a 256x256 preview of `parts` drawn through `scene.camera`.
 *
 * Nothing is compiled here. `show()` compiles the parts' pipelines off the frame loop,
 * then registers a private preview scene that holds the parts. That scene is attached
 * to the same surface as `scene`, so the caller's loop draws it. `hide()` disables its
 * render task and unregisters it, so no frame draws the parts while closed.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
	const shaded = parts.map((part, index) => {
		const material = part.material;
		if (!material || !isShaderMaterial(material)) {
			throw new Error(`makePreview: part ${index} does not use a ShaderMaterial`);
		}
		return { part, material };
	});

	const target = createRenderTargetTexture(engine, {
		lbl: "preview",
		format: "rgba8unorm",
		dFormat: "depth24plus",
		samples: 1,
		size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
	});

	const previewScene = createSceneContext(scene.surface, { defaultRenderTask: false });
	for (const { part } of shaded) addToScene(previewScene, part);

	// Disabled until show() has prepared and registered everything. `enabled` is checked
	// before any per-frame work, so a disabled task draws nothing.
	const task = createRenderTask({ name: "preview", rt: target.rt }, engine, previewScene);
	task.enabled = false;
	addTask(previewScene, task);

	// Follow the main camera, including changes made while the preview is open.
	onBeforeRender(previewScene, () => {
		previewScene.camera = scene.camera;
	});

	// Latest request from show()/hide(). Every open attempt checks it before it commits.
	let wanted = false;
	// Whether previewScene is currently attached to the surface.
	let registered = false;
	// Serializes open attempts so registerScene never runs twice at once.
	let queue: Promise<void> = Promise.resolve();

	const cancelled = () => new Error("Preview was hidden before it finished opening.");

	const detach = () => {
		if (registered) {
			unregisterScene(previewScene);
			registered = false;
		}
	};

	const open = async (): Promise<void> => {
		// Compile off the frame loop. Registering then binds these cached pipelines,
		// so no frame waits on a shader compile.
		await Promise.all(
			shaded.flatMap(({ part, material }) =>
				layoutsFor(part).map((layout) =>
					prepareShaderMaterialPipeline(engine, material, layout, target.rt, part),
				),
			),
		);
		if (!wanted) throw cancelled();

		if (!registered) {
			previewScene.camera = scene.camera;
			await registerScene(previewScene);
			registered = true;
		}
		// hide() ran while registerScene was pending. Undo the registration it could not.
		if (!wanted) {
			detach();
			throw cancelled();
		}
		task.enabled = true;
	};

	const show = (): Promise<void> => {
		if (wanted && task.enabled) return Promise.resolve();
		wanted = true;
		const turn = queue.then(open);
		queue = turn.catch(() => undefined);
		return turn;
	};

	const hide = (): void => {
		wanted = false;
		task.enabled = false;
		detach();
	};

	return { texture: target.texture, show, hide };
}
