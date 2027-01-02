import {
    addMeshesToTask,
    addTask,
    addTaskBefore,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    isShaderMaterial,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";
import type {
    EngineContext,
    Mesh,
    RenderTargetTextureResult,
    SceneContext,
    ShaderMaterial,
} from "@babylonjs/lite";

export interface Feed {
    showOn(screen: Mesh): void;
}

const FEED_SAMPLER = "feed";

/**
 * Creates a live picture of `subjects`, drawn through the scene's camera before the scene
 * itself is drawn each frame, and shows it on any number of screens.
 */
export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    // Fail loudly: a subject without a material is silently skipped by the render task.
    for (const subject of subjects) {
        if (!subject.material) {
            throw new Error(`makeFeed: subject "${subject.name}" has no material, so it cannot be drawn into the feed`);
        }
    }

    // Surface-sized, so it always has as many pixels as the canvas. The sampled texture
    // facade keeps its identity across resizes; the library swaps the GPU view behind it.
    const target: RenderTargetTextureResult = createSurfaceRenderTargetTexture(engine, {
        lbl: "feed",
        format: engine.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { surface: engine, scale: 1 },
    });

    // Draw only the explicit subjects. Without autoMirror: false the task would copy every
    // renderable in the scene. Leaving `cam` unset uses scene.camera, read each frame.
    const task = createRenderTask({ name: "feed", rt: target.rt, autoMirror: false }, engine, scene);
    addMeshesToTask(task, subjects);

    // Run before the scene's own draw in the same frame.
    const sceneTask = scene.defaultRenderTask;
    if (sceneTask) {
        addTaskBefore(scene, task, sceneTask);
    } else {
        addTask(scene, task);
    }

    const materials = new Set<ShaderMaterial>();

    // A material caches the view it was given, so after a resize every screen must be
    // re-pointed at the new view. The library calls this from inside resizeEngine, so the
    // next frame already samples the new picture.
    onRenderTargetTextureResize(target, () => {
        for (const material of materials) {
            setShaderTexture(material, FEED_SAMPLER, target.texture);
        }
    });

    return {
        showOn(screen: Mesh): void {
            const material = screen.material;
            if (!material || !isShaderMaterial(material)) {
                throw new Error(`showOn: screen "${screen.name}" needs a ShaderMaterial with a "${FEED_SAMPLER}" sampler`);
            }
            materials.add(material);
            setShaderTexture(material, FEED_SAMPLER, target.texture);
        },
    };
}
