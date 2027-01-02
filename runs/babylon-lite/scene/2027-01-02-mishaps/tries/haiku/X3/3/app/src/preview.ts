import {
    addMeshesToTask,
    addTask,
    createRenderTargetTexture,
    createRenderTask,
    isShaderMaterial,
    prepareShaderMaterialPipelineForTask,
} from "@babylonjs/lite";
import type {
    EngineContext,
    Mesh,
    RenderTask,
    SceneContext,
    ShaderMaterial,
    ShaderMaterialPipelineLayout,
    Texture2D,
} from "@babylonjs/lite";

export interface Preview {
    texture: Texture2D;
    /**
     * Opens the preview. Compiles the parts' pipelines first, so no frame waits on a shader.
     * Resolves once the next frame draws all the parts. Rejects if a pipeline fails to compile,
     * or if `hide()` is called before the preview finishes opening.
     */
    show(): Promise<void>;
    /** Closes the preview. No frame draws the parts until `show()` is called again. */
    hide(): void;
}

const PREVIEW_SIZE = 256;

interface PreparedPart {
    readonly mesh: Mesh;
    readonly material: ShaderMaterial;
    readonly layout: ShaderMaterialPipelineLayout;
}

function layoutOf(mesh: Mesh): ShaderMaterialPipelineLayout {
    const instances = mesh.thinInstances;
    if (!instances) return "mesh";
    return instances.colors ? "thin-instances-color" : "thin-instances";
}

/**
 * Builds a preview that draws `parts` through the scene's camera into a 256x256 texture while open.
 *
 * Nothing is compiled here. The parts are not added to the render task until `show()`, because
 * recording a task binds every renderable it holds, and binding compiles its pipeline. Call this
 * before `registerScene`; the returned task is added to the scene's frame graph now.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const list = [...parts];
    const prepared: PreparedPart[] = list.map((mesh) => {
        const material = mesh.material;
        if (!isShaderMaterial(material)) {
            throw new Error(`makePreview: part "${mesh.name}" must use a ShaderMaterial`);
        }
        return { mesh, material, layout: layoutOf(mesh) };
    });

    // Same colour format and depth format as the scene's own pass, so the parts' pipelines match.
    // The texture is allocated eagerly, so the `texture` handle is valid before the first open.
    const { texture, rt } = createRenderTargetTexture(engine, {
        lbl: "preview",
        format: scene.surface.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
    });

    // `autoMirror: false` keeps the task from drawing the scene's renderables; only the parts are drawn.
    const task: RenderTask = createRenderTask({ name: "preview", rt, autoMirror: false }, engine, scene);
    task.enabled = false;
    addTask(scene, task);

    let open = false;
    let attached = false;
    let pending: Promise<void> | null = null;
    // Identifies the latest show() request, so hide() can cancel one still in progress.
    let request: object | null = null;

    function show(): Promise<void> {
        if (open) return Promise.resolve();
        if (pending) return pending;

        const current = {};
        request = current;
        const job: Promise<void> = Promise.all(
            prepared.map((part) => prepareShaderMaterialPipelineForTask(task, part.material, part.layout, part.mesh)),
        )
            .then(() => {
                if (request !== current) {
                    throw new Error("preview: hide() was called before show() finished preparing");
                }
                // Attaching after preparation means the draw finds its pipelines already cached.
                // The call is atomic: if it throws, nothing is attached and a later show() retries it.
                if (!attached) {
                    addMeshesToTask(task, list);
                    attached = true;
                }
                task.enabled = true;
                open = true;
            })
            .finally(() => {
                if (pending === job) pending = null;
            });
        pending = job;
        return job;
    }

    function hide(): void {
        request = null;
        pending = null;
        open = false;
        task.enabled = false;
    }

    return { texture, show, hide };
}
