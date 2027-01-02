import {
    addMeshesToTask,
    addTaskAtStart,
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

/** Sampler name that a screen's ShaderMaterial must declare to show the feed. */
const FEED_SAMPLER = "feed";

/**
 * Create a live, canvas-sized picture of `subjects` as seen through the scene camera.
 *
 * Each frame the picture is drawn just before the scene's default render task, so
 * screens that sample it show the current frame. Only `subjects` are drawn into the
 * picture; other meshes in the scene are not.
 *
 * Safe to call before `registerScene`, and `showOn` may be called at any time.
 */
export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    // Same format, depth format and depth convention as the scene's default render task,
    // so the subjects' pipelines match this target. The target follows canvas resizes.
    const target: RenderTargetTextureResult = createSurfaceRenderTargetTexture(engine, {
        lbl: "feed",
        format: scene.surface.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: scene.surface,
    });

    // autoMirror: false, so only meshes added below are drawn, not every scene renderable.
    const task = createRenderTask({ name: "feed", rt: target.rt, autoMirror: false }, engine, scene);
    addMeshesToTask(task, subjects);

    // Run before the scene's own draw. Falls back to the front of the list when the scene
    // was created without a default render task.
    const sceneTask = scene.defaultRenderTask;
    if (sceneTask) addTaskBefore(scene, task, sceneTask);
    else addTaskAtStart(scene, task);

    // Screens bound so far. Held weakly so that screens removed from the app can be collected.
    const bound = new Set<WeakRef<ShaderMaterial>>();
    const seen = new WeakSet<ShaderMaterial>();

    // A resize (or device-loss recovery) replaces the target's GPU view. Screens cache the
    // view they were bound with, so re-bind them to pick up the new one.
    onRenderTargetTextureResize(target, () => {
        for (const ref of bound) {
            const material = ref.deref();
            if (!material) {
                bound.delete(ref);
                continue;
            }
            setShaderTexture(material, FEED_SAMPLER, target.texture);
        }
    });

    return {
        showOn(screen: Mesh): void {
            if (subjects.includes(screen)) {
                throw new Error("feed: a screen cannot also be a subject; it would sample the picture it is drawn into.");
            }
            const material = screen.material;
            if (!isShaderMaterial(material)) {
                throw new Error("feed: a screen must use a ShaderMaterial that declares a 'feed' sampler.");
            }
            setShaderTexture(material, FEED_SAMPLER, target.texture);
            if (!seen.has(material)) {
                seen.add(material);
                bound.add(new WeakRef(material));
            }
        },
    };
}
