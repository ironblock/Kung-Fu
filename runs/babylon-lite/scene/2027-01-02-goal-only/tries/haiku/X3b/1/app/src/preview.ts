import {
    addMeshesToTask,
    addTask,
    buildFrameGraphTask,
    createRenderTarget,
    createRenderTask,
    createRenderTexture2D,
    createTextureRenderTarget,
    getFrameGraph,
    prepareShaderMaterialPipelineForTask,
    removeMeshesFromTask,
    removeTask,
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
    show(): Promise<void>;
    hide(): void;
}

const PREVIEW_SIZE = 256;

/** Thin-instance parts need their instance layout; plain meshes use the canonical one. */
function layoutOf(mesh: Mesh): ShaderMaterialPipelineLayout {
    const thin = mesh.thinInstances;
    if (!thin) return "mesh";
    return thin.colors ? "thin-instances-color" : "thin-instances";
}

/**
 * Creates a 256x256 preview of `parts`, drawn through the scene camera while shown.
 *
 * Cost when never shown: one render texture and two descriptors. The render task, its
 * depth target and the part pipelines are created on the first `show()`.
 *
 * Call before `registerScene(scene)`. Call `show()` only after `registerScene()` has
 * resolved: the preview task is recorded into the scene's frame graph at that point.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    // Output texture: renderable and sampleable, so the app can draw it directly.
    const texture = createRenderTexture2D(engine, PREVIEW_SIZE, PREVIEW_SIZE);
    // Colour target over that texture. Depth is a separate target, matching the scene's
    // depth format so the shader pipelines are compatible.
    const rt = createTextureRenderTarget(engine, texture);
    const depth = createRenderTarget({
        lbl: "preview-depth",
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
    });

    let task: RenderTask | null = null;
    let prepared: Promise<void> | null = null;
    let attached = false;
    let wanted = false;

    function ensureTask(): RenderTask {
        // autoMirror: false, so the task draws only `parts` and never the scene's own meshes.
        task ??= createRenderTask({ name: "preview", rt, depth, autoMirror: false }, engine, scene);
        return task;
    }

    async function prepareParts(t: RenderTask): Promise<void> {
        const work: Promise<void>[] = [];
        for (const mesh of parts) {
            if (!mesh.material) continue;
            work.push(prepareShaderMaterialPipelineForTask(t, mesh.material as ShaderMaterial, layoutOf(mesh), mesh));
        }
        await Promise.all(work);
    }

    function attach(t: RenderTask): void {
        // The task is not recorded yet, so this only queues the parts; recording resolves them.
        addMeshesToTask(t, parts);
        try {
            addTask(scene, t);
            buildFrameGraphTask(getFrameGraph(scene), t);
        } catch (error) {
            removeTask(scene, t);
            removeMeshesFromTask(t, parts);
            throw error;
        }
        attached = true;
    }

    return {
        texture,
        async show(): Promise<void> {
            wanted = true;
            const t = ensureTask();
            prepared ??= prepareParts(t).catch((error: unknown) => {
                prepared = null;
                throw error;
            });
            await prepared;
            // If hide() ran while the pipelines were compiling, do not draw.
            if (!wanted) return;
            if (!attached) attach(t);
            t.enabled = true;
        },
        hide(): void {
            wanted = false;
            if (task) task.enabled = false;
        },
    };
}
