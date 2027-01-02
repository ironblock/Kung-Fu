import {
    addMeshesToTask,
    addTaskAtStart,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    onBeforeRender,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, ShaderMaterial } from "@babylonjs/lite";

export interface Feed {
    showOn(screen: Mesh): void;
}

/**
 * Builds a live picture of `subjects` as seen through the scene camera, and shows it on any
 * number of screens. Each screen's ShaderMaterial must declare a sampler named `feed`.
 *
 * The picture is drawn once per frame, before the scene itself is drawn. The texture always
 * matches the canvas size. After `resizeEngine`, the texture is replaced and every screen is
 * re-bound in that same call, so the first frame after a resize already shows the live picture.
 */
export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    // Surface-sized and eager: its size follows the canvas, and resizing replaces the GPU
    // attachments while this object's `texture` facade keeps its identity.
    const result = createSurfaceRenderTargetTexture(engine, {
        lbl: "feed",
        format: engine.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: engine,
    });

    // Explicit list of subjects only. `autoMirror: false` stops the task from also drawing the
    // scene's renderables, which would include the screens and would read the feed while writing it.
    const task = createRenderTask(
        { name: "feed", rt: result.rt, clr: true, autoMirror: false },
        engine,
        scene,
    );
    addMeshesToTask(task, subjects);
    // Run before the scene's own draw. Built-in system tasks (such as shadows) keep their leading slot.
    addTaskAtStart(scene, task);

    const texture = result.texture;
    const screens = new Set<Mesh>();

    const bind = (screen: Mesh): void => {
        // setShaderTexture caches the view it was given, so it must be called again whenever the
        // view changes. It does nothing when the binding is already current.
        setShaderTexture(screen.material as ShaderMaterial, "feed", texture);
    };

    // A resize replaces the texture's view before this callback runs. Re-binding here makes
    // the first frame after a resize use the new view.
    onRenderTargetTextureResize(result, () => {
        for (const screen of screens) bind(screen);
    });

    // Safety net: covers a screen whose material was swapped after showOn.
    onBeforeRender(scene, () => {
        for (const screen of screens) bind(screen);
    });

    return {
        showOn(screen: Mesh): void {
            // Binds first, so a material without a `feed` sampler throws here and is not tracked.
            bind(screen);
            screens.add(screen);
        },
    };
}
