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
    ShaderMaterialPipelineLayout,
    Texture2D,
} from "@babylonjs/lite";

export interface Preview {
    texture: Texture2D;
    show(): Promise<void>;
    hide(): void;
}

const PREVIEW_SIZE = 256;

/** Pipeline layouts a part can draw with, matching what the renderer binds for it. */
function layoutsFor(mesh: Mesh): ShaderMaterialPipelineLayout[] {
    const instances = mesh.thinInstances;
    if (!instances) return ["mesh"];
    // Whether colours are used also depends on the material's option, which is not public,
    // so both thin-instance variants are prepared when colours exist.
    return instances.colors ? ["thin-instances", "thin-instances-color"] : ["thin-instances"];
}

/**
 * Creates a 256x256 preview that draws `parts` through the scene camera into `texture`.
 *
 * Cost while hidden: the task stays registered but has `executionEnabled = false`, so the
 * frame graph skips it, and the parts are never bound. The parts' pipelines are compiled
 * and the parts are bound on the first `show()`, not here.
 *
 * Call this before `registerScene`. The render task ignores the scene's own meshes
 * (`autoMirror: false`), so only `parts` are drawn into the preview.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const { rt, texture } = createRenderTargetTexture(engine, {
        lbl: "preview",
        format: engine.format,
        dFormat: "depth24plus",
        samples: 1,
        size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
    });

    const task: RenderTask = createRenderTask(
        { name: "preview", rt, autoMirror: false },
        engine,
        scene,
    );
    task.executionEnabled = false;
    addTask(scene, task);

    let bound = false;
    // Token of the current show(); hide() clears it so a show() still loading does nothing.
    let active: object | null = null;
    let ready: Promise<void> | null = null;

    async function load(token: object): Promise<void> {
        if (!bound) {
            const jobs: Promise<void>[] = [];
            for (const mesh of parts) {
                const material = mesh.material;
                if (!isShaderMaterial(material)) continue;
                for (const layout of layoutsFor(mesh)) {
                    jobs.push(prepareShaderMaterialPipelineForTask(task, material, layout, mesh));
                }
            }
            await Promise.all(jobs);
            if (active !== token) return; // hidden while compiling
            addMeshesToTask(task, parts);
            bound = true;
        }
        task.executionEnabled = true;
    }

    return {
        texture,
        show(): Promise<void> {
            if (ready) return ready;
            const token = {};
            active = token;
            ready = load(token).catch((error: unknown) => {
                // Allow a retry after a failed load.
                if (active === token) {
                    active = null;
                    ready = null;
                }
                throw error;
            });
            return ready;
        },
        hide(): void {
            active = null;
            ready = null;
            task.executionEnabled = false;
        },
    };
}
