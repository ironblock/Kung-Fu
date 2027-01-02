import {
    addMeshToTask,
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

/** The pipeline vertex layout a mesh draws with; must match what addMeshToTask will build. */
function pipelineLayoutOf(mesh: Mesh): ShaderMaterialPipelineLayout {
    const thin = mesh.thinInstances;
    if (!thin) {
        return "mesh";
    }
    return thin.colors ? "thin-instances-color" : "thin-instances";
}

/**
 * Create a 256x256 preview of `parts`, drawn through the scene's camera each frame while open.
 *
 * Nothing is compiled here. `show()` compiles the parts' pipelines asynchronously for the
 * preview's render target, and only then attaches the parts to the preview's render task and
 * enables it. Because the pipelines are already cached when the parts are attached, no frame
 * waits on a shader compile. `hide()` disables the task, so no frame draws the parts.
 *
 * The parts must use ShaderMaterial; any other material would compile on first draw, inside a frame.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const shaderParts = parts.map((mesh, index) => {
        const material = mesh.material;
        if (!isShaderMaterial(material)) {
            throw new Error(`makePreview: part ${index} does not use a ShaderMaterial`);
        }
        return { mesh, material };
    });

    const { rt, texture } = createRenderTargetTexture(engine, {
        lbl: "preview",
        format: engine.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
    });

    // autoMirror: false keeps the scene's own meshes out of the preview; only `parts` are drawn.
    const task: RenderTask = createRenderTask({ name: "preview", rt, clr: true, autoMirror: false }, engine, scene);
    task.enabled = false;
    // Added now, with no meshes: the scene's registration compiles nothing for it.
    addTask(scene, task);

    let wanted = false; // the visitor wants the preview open
    let drawing = false; // the task is enabled and draws the parts
    let attached = false; // the parts have been added to the task (once, then kept)
    let opening: Promise<void> | null = null;

    async function openWhenReady(): Promise<void> {
        await Promise.all(
            shaderParts.map(({ mesh, material }) => prepareShaderMaterialPipelineForTask(task, material, pipelineLayoutOf(mesh), mesh))
        );
        // hide() may have run while the pipelines were compiling; in that case stay closed.
        if (!wanted || drawing) {
            return;
        }
        if (!attached) {
            for (const { mesh } of shaderParts) {
                addMeshToTask(task, mesh);
            }
            attached = true;
        }
        task.enabled = true;
        drawing = true;
    }

    return {
        texture,

        show(): Promise<void> {
            wanted = true;
            if (drawing) {
                return Promise.resolve();
            }
            // Concurrent show() calls share one opening, so each promise reflects the same outcome.
            if (!opening) {
                opening = openWhenReady().finally(() => {
                    opening = null;
                });
            }
            return opening;
        },

        hide(): void {
            wanted = false;
            drawing = false;
            task.enabled = false;
        },
    };
}
