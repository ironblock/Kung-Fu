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

function shaderMaterialOf(part: Mesh): ShaderMaterial {
    const material = part.material;
    if (!isShaderMaterial(material)) {
        throw new Error("Preview parts must use a ShaderMaterial");
    }
    return material;
}

// Must match the layout the sync bind path derives for the same mesh, so the prepared pipeline is the one it finds.
function layoutOf(part: Mesh, material: ShaderMaterial): ShaderMaterialPipelineLayout {
    const instances = part.thinInstances;
    if (!instances) {
        return "mesh";
    }
    return instances.colors && material.useThinInstanceColors !== false ? "thin-instances-color" : "thin-instances";
}

function abortError(): Error {
    const error = new Error("Preview was hidden before it finished opening");
    error.name = "AbortError";
    return error;
}

/**
 * Offscreen preview of `parts`, drawn through the scene's camera into a 256x256 texture.
 *
 * Nothing is compiled until the first `show()`. `show()` compiles every part's pipeline
 * asynchronously, and only then adds the parts to the render task and enables it, so no
 * frame waits for a shader. `hide()` disables the task, so no frame draws the parts.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const target = createRenderTargetTexture(engine, {
        lbl: "preview",
        format: engine.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
    });

    // autoMirror: false keeps the scene's own meshes out of this pass; only `parts` are added.
    // Starts disabled, so it draws nothing until show().
    const task = createRenderTask({ name: "preview", rt: target.rt, autoMirror: false }, engine, scene);
    task.enabled = false;
    addTask(scene, task);

    let open = false;
    // The parts are added to the task once, after their pipelines are ready. Later opens only toggle `enabled`.
    let populated = false;
    // Bumped by hide(). A show() that started under an older value has been cancelled.
    let generation = 0;
    let pending: Promise<void> | null = null;

    const openPreview = async (token: number): Promise<void> => {
        if (!populated) {
            const materials = parts.map(shaderMaterialOf);
            // Prepare first. Adding a mesh whose pipeline is not cached compiles it synchronously.
            await Promise.all(
                parts.map((part, i) =>
                    prepareShaderMaterialPipelineForTask(task, materials[i], layoutOf(part, materials[i]), part),
                ),
            );
            if (token !== generation) {
                throw abortError();
            }
            addMeshesToTask(task, parts);
            populated = true;
        }
        open = true;
        task.enabled = true;
    };

    return {
        texture: target.texture,

        show(): Promise<void> {
            if (open) {
                return Promise.resolve();
            }
            if (pending) {
                return pending;
            }
            const run = openPreview(generation);
            const tracked: Promise<void> = run.finally(() => {
                if (pending === tracked) {
                    pending = null;
                }
            });
            pending = tracked;
            return tracked;
        },

        hide(): void {
            generation++;
            pending = null;
            open = false;
            task.enabled = false;
        },
    };
}
