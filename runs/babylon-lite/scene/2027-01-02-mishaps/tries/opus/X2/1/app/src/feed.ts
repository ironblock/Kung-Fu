import {
    addMeshesToTask,
    addTaskAtStart,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    enableRenderTaskMeshRefresh,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, ShaderMaterial } from "@babylonjs/lite";

export interface Feed {
    /** Show the live picture on `screen`, whose `ShaderMaterial` declares a `feed` sampler. */
    showOn(screen: Mesh): void;
}

/**
 * Draw `subjects`, and nothing else, through the scene's camera into a canvas-sized texture,
 * every frame before the scene itself is drawn. Call before registering the scene.
 */
export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    const picture = createSurfaceRenderTargetTexture(engine, {
        lbl: "feed",
        format: engine.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: engine,
    });

    // autoMirror: false keeps the rest of the scene out, even when there are no subjects.
    const task = createRenderTask({ name: "feed", rt: picture.rt, autoMirror: false }, engine, scene);
    // Follow subjects whose material or geometry is replaced while the app runs.
    enableRenderTaskMeshRefresh(task);
    addMeshesToTask(task, subjects);
    addTaskAtStart(scene, task);

    // A resize replaces the GPU texture behind `picture.texture`. A ShaderMaterial only notices
    // when the texture is set again, so every screen has to be told.
    const screens = new Set<ShaderMaterial>();
    const show = (material: ShaderMaterial): void => setShaderTexture(material, "feed", picture.texture);
    onRenderTargetTextureResize(picture, () => screens.forEach(show));

    return {
        showOn(screen) {
            const material = screen.material as ShaderMaterial;
            show(material);
            screens.add(material);
        },
    };
}
