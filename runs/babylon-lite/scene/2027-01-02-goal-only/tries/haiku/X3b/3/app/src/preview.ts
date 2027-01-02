import {
    addMeshesToTask,
    addTaskAtStart,
    createRenderTargetTexture,
    createRenderTask,
    isShaderMaterial,
    prepareShaderMaterialPipelineForTask,
    removeMeshesFromTask,
} from "@babylonjs/lite";
import type {
    EngineContext,
    Mesh,
    RenderTask,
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

/** The pipeline vertex layout a mesh will be drawn with. */
function layoutOf(mesh: Mesh): ShaderMaterialPipelineLayout {
    const instances = mesh.thinInstances;
    if (!instances) return "mesh";
    return instances.colors ? "thin-instances-color" : "thin-instances";
}

/**
 * Creates an offscreen preview of `parts`, drawn through the scene's camera into a
 * 256 x 256 texture while it is shown.
 *
 * Cost while hidden: the target is allocated once, and the frame graph skips the
 * task entirely (`executionEnabled = false`). The parts are not bound to the task
 * and no pipelines are compiled until the first `show()`.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const { rt, texture } = createRenderTargetTexture(engine, {
        lbl: "preview",
        format: engine.format,
        // Same depth format as the default scene path, so the shader pipelines match.
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
    });

    const task: RenderTask = createRenderTask(
        {
            name: "preview",
            rt,
            clr: true,
            clrColor: { ...scene.clearColor },
            // Only the parts passed in are drawn; the scene's own meshes are not.
            autoMirror: false,
        },
        engine,
        scene,
    );
    // Off until the first show(). The frame graph skips a task with this flag set.
    task.executionEnabled = false;
    // Run before the main scene so the texture is ready when the scene samples it.
    addTaskAtStart(scene, task);

    // Shader parts that need pipelines compiled before their first draw.
    const shaderParts = parts.flatMap((part) =>
        isShaderMaterial(part.material) ? [{ part, material: part.material }] : [],
    );

    let wanted = false;
    let attached = false;
    let ready: Promise<void> | null = null;

    function prepare(): Promise<void> {
        return Promise.all(
            shaderParts.map(({ part, material }) =>
                prepareShaderMaterialPipelineForTask(task, material, layoutOf(part), part),
            ),
        ).then(() => undefined);
    }

    function attach(): void {
        if (!attached) {
            addMeshesToTask(task, parts);
            attached = true;
        }
        task.executionEnabled = true;
    }

    function show(): Promise<void> {
        wanted = true;
        if (!ready) {
            // Reset on failure so the next show() retries the compile.
            ready = prepare().catch((error: unknown) => {
                ready = null;
                throw error;
            });
        }
        // If hide() runs while the pipelines compile, this resolves without drawing.
        return ready.then(() => {
            if (wanted) attach();
        });
    }

    function hide(): void {
        wanted = false;
        task.executionEnabled = false;
        if (attached) {
            attached = false;
            removeMeshesFromTask(task, parts);
        }
    }

    return { texture, show, hide };
}
