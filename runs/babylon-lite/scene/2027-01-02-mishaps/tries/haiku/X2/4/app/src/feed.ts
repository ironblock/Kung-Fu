import {
    addMeshToTask,
    addTaskAtStart,
    addTaskBefore,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    enableRenderTaskMeshRefresh,
    isShaderMaterial,
    onBeforeRender,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, ShaderMaterial } from "@babylonjs/lite";

export interface Feed {
    showOn(screen: Mesh): void;
}

const FEED_SAMPLER = "feed";

export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    // Surface-sized target, so it always has the canvas's pixel count. Its format and depth
    // setup match the scene's own default target, so the subjects draw the same way in both.
    const target = createSurfaceRenderTargetTexture(engine, {
        lbl: "security-feed",
        format: engine.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: engine,
    });

    // Only the subjects are drawn here. autoMirror: false stops the task from copying the
    // whole scene; enableRenderTaskMeshRefresh keeps the subject list in step with material swaps.
    const task = createRenderTask(
        {
            name: "security-feed",
            rt: target.rt,
            clr: true,
            clrColor: scene.clearColor,
            autoMirror: false,
        },
        engine,
        scene,
    );
    enableRenderTaskMeshRefresh(task);
    for (const mesh of subjects) addMeshToTask(task, mesh);

    onBeforeRender(scene, () => {
        task.config.clrColor = scene.clearColor;
    });

    // Run before the scene's own pass, so the screens sample this frame's picture.
    if (scene.defaultRenderTask) addTaskBefore(scene, task, scene.defaultRenderTask);
    else addTaskAtStart(scene, task);

    // Each screen material caches the view it was bound to. A resize swaps the view without
    // touching the material, so every screen has to be bound again, or it keeps sampling the old view.
    const screens = new Set<ShaderMaterial>();
    const bind = (material: ShaderMaterial): void => {
        setShaderTexture(material, FEED_SAMPLER, target.texture);
    };
    onRenderTargetTextureResize(target, () => {
        for (const material of screens) bind(material);
    });

    return {
        showOn(screen: Mesh): void {
            const material = screen.material;
            if (!isShaderMaterial(material)) {
                throw new Error("makeFeed: showOn needs a screen with a ShaderMaterial.");
            }
            if (subjects.includes(screen)) {
                throw new Error("makeFeed: a subject cannot also be a screen, because it would sample the feed it draws.");
            }
            screens.add(material);
            bind(material);
        },
    };
}
