import {
    addMeshesToTask,
    addTaskAtStart,
    addTaskBefore,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    enableRenderTaskMeshRefresh,
    onBeforeRender,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, ShaderMaterial } from "@babylonjs/lite";

export interface Feed {
    showOn(screen: Mesh): void;
}

const SAMPLER_NAME = "feed";

/**
 * Renders `subjects` only, through the scene camera, into a canvas-sized texture
 * before each frame's scene pass, and shows that texture on screens.
 *
 * Call before `registerScene(scene)`; `subjects` is read when the feed is built,
 * so add meshes to it before then.
 */
export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    // Same format and depth setup as the scene's own target. Single-sampled so that
    // the screens can sample it. Its size follows the canvas on every resize.
    const target = createSurfaceRenderTargetTexture(engine, {
        lbl: "feed",
        format: scene.surface.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: scene.surface,
    });
    const feedTexture = target.texture;

    // autoMirror: false means the task draws only the explicitly added subjects,
    // never the screens. Without that, a screen would sample the texture it is drawn into.
    const task = createRenderTask(
        {
            name: "feed",
            rt: target.rt,
            autoMirror: false,
            clr: true,
            clrColor: scene.clearColor,
        },
        engine,
        scene,
    );
    // Follow runtime geometry and material rebuilds of the subjects.
    enableRenderTaskMeshRefresh(task);
    addMeshesToTask(task, subjects);

    // Run before the scene's own pass, so the screens see this frame's picture.
    if (scene.defaultRenderTask) addTaskBefore(scene, task, scene.defaultRenderTask);
    else addTaskAtStart(scene, task);

    onBeforeRender(scene, () => {
        task.config.clrColor = scene.clearColor;
    });

    // Screens are held weakly, so a screen that is dropped can be collected.
    const screens = new Set<WeakRef<ShaderMaterial>>();
    const bound = new WeakSet<ShaderMaterial>();

    // On resize the texture's GPU view is replaced in place. A material slot caches
    // the view it was given, so every screen must be bound again.
    onRenderTargetTextureResize(target, () => {
        let failed = false;
        let failure: unknown;
        for (const ref of screens) {
            const material = ref.deref();
            if (!material) {
                screens.delete(ref);
                continue;
            }
            try {
                setShaderTexture(material, SAMPLER_NAME, feedTexture);
            } catch (error) {
                if (!failed) {
                    failed = true;
                    failure = error;
                }
            }
        }
        // Rethrow so the library retries the callback on the next build.
        if (failed) throw failure;
    });

    return {
        showOn(screen: Mesh): void {
            if (subjects.includes(screen)) {
                throw new Error("feed: a screen cannot also be a subject; it would sample its own output");
            }
            const material = screen.material as Partial<ShaderMaterial> | undefined;
            if (!material?.samplerDecls?.some((decl) => decl.name === SAMPLER_NAME)) {
                throw new Error(`feed: screen material must be a ShaderMaterial declaring a "${SAMPLER_NAME}" sampler`);
            }
            const shader = material as ShaderMaterial;
            setShaderTexture(shader, SAMPLER_NAME, feedTexture);
            if (!bound.has(shader)) {
                bound.add(shader);
                for (const ref of screens) if (!ref.deref()) screens.delete(ref);
                screens.add(new WeakRef(shader));
            }
        },
    };
}
