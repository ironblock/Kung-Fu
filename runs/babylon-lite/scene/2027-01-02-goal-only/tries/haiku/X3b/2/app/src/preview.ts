import {
    addTaskAtStart,
    addToScene,
    createRenderTargetTexture,
    createRenderTask,
    createSceneContext,
    isShaderMaterial,
    prepareShaderMaterialPipelineForTask,
    registerScene,
    unregisterScene,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, RenderTask, SceneContext, Texture2D } from "@babylonjs/lite";

export interface Preview {
    texture: Texture2D;
    show(): Promise<void>;
    hide(): void;
}

const PREVIEW_SIZE = 256;

/**
 * Creates a preview that draws `parts` through `scene.camera` into a 256×256 texture.
 *
 * Cost when closed: the preview render task is disabled, so each frame it returns before
 * recording any work. The texture and its depth buffer are allocated here, at creation.
 *
 * Call this before `registerScene(scene)`: the preview task is added to the scene's frame
 * graph now.
 *
 * Why the parts live in a private scene: a ShaderMaterial's rebuild lookup is scoped to the scene
 * that draws it, and only finds one if that scene has a shader-material mesh. Handing these parts
 * to the main scene's render task (addMeshesToTask) therefore fails at registration with error
 * 205, unless the main scene happens to have a shader-material mesh. The private scene is built
 * once, on the first show(), then unregistered so it never reaches the canvas. Only `camera` and
 * `clearColor` are taken from `scene`; its lights, fog, and image-processing settings are not.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const partScene = createSceneContext(engine, { defaultRenderTask: false });
    for (const part of parts) addToScene(partScene, part);

    const shaderParts = parts.flatMap((mesh) => (isShaderMaterial(mesh.material) ? [{ mesh, material: mesh.material }] : []));

    const { rt, texture } = createRenderTargetTexture(engine, {
        lbl: "preview",
        format: "rgba8unorm",
        dFormat: "depth32float",
        samples: 1,
        size: { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
    });

    const task: RenderTask = createRenderTask(
        {
            name: "preview",
            rt,
            clr: true,
            // Draw whatever is in partScene, and follow the main scene's camera and background
            // on every frame rather than copying them once.
            autoMirror: true,
            get cam() {
                return scene.camera;
            },
            get clrColor() {
                return scene.clearColor;
            },
        },
        engine,
        partScene,
    );
    task.enabled = false;
    addTaskAtStart(scene, task);

    // The scene must be built (groups, renderables, shader binds) before it can draw.
    // registerScene also attaches it to the canvas, so unregister right away. Both run in
    // the same microtask drain, so no frame can draw it in between.
    let built: Promise<void> | undefined;
    const ensureBuilt = (): Promise<void> => {
        built ??= registerScene(partScene).then(
            () => {
                unregisterScene(partScene);
            },
            (error: unknown) => {
                built = undefined;
                throw error;
            },
        );
        return built;
    };

    // Set by show()/hide(). show() may still be waiting when hide() runs, and must not enable the task then.
    let wanted = false;

    return {
        texture,
        async show() {
            wanted = true;
            await ensureBuilt();
            // Compile the pipelines asynchronously now, so the first frame that draws the parts
            // does not have to compile them. This assumes plain meshes ("mesh" layout). Parts
            // with thin instances would need their own layout here.
            await Promise.all(
                shaderParts.map(({ mesh, material }) => prepareShaderMaterialPipelineForTask(task, material, "mesh", mesh)),
            );
            // If hide() ran while we waited, stay hidden. show() still resolves, and the
            // preview stays closed.
            if (wanted) task.enabled = true;
        },
        hide() {
            wanted = false;
            task.enabled = false;
        },
    };
}
