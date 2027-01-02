import {
    addMeshToTask,
    addTaskAtStart,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    isShaderMaterial,
    onBeforeRender,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

export interface Feed {
    showOn(screen: Mesh): void;
}

/** Name of the sampler every screen's ShaderMaterial must declare. */
const FEED_SAMPLER = "feed";

/**
 * Creates a live picture of `subjects`, as seen through the scene's camera.
 *
 * The picture is drawn into a canvas-sized render target before the scene pass
 * in every frame. Only `subjects` are drawn into it. Call this before
 * `registerScene(scene)`, because the feed pass is added to the scene's frame
 * graph, which is built at registration.
 */
export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    const surface = scene.surface;

    // Canvas-sized color target with its own depth buffer. Its format and depth
    // format match the scene's default pass, so the subjects' pipelines are compatible.
    // The facade keeps its identity across resizes; only its GPU backing is swapped.
    const target = createSurfaceRenderTargetTexture(engine, {
        lbl: "feed",
        format: surface.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: surface,
    });
    const texture = target.texture;

    const screens = new Set<Mesh>();

    // Points one screen's material at the current feed. `setShaderTexture` only
    // bumps the material when the view actually changed, so calling this every
    // frame is cheap.
    const bindScreen = (screen: Mesh): void => {
        const material = screen.material;
        if (isShaderMaterial(material)) setShaderTexture(material, FEED_SAMPLER, texture);
    };

    // Draws only `subjects`. `autoMirror: false` keeps the scene's other meshes
    // (including the screens) out of this pass, so a screen never samples the
    // feed it is writing. The camera is not set, so the scene's camera is used.
    const task = createRenderTask({ name: "feed", rt: target.rt, autoMirror: false }, engine, scene);
    for (const subject of subjects) addMeshToTask(task, subject);

    // The front of the frame graph runs before the scene's own draw.
    addTaskAtStart(scene, task);

    // Resizes rebuild the target's GPU backing inside `resizeEngine`. Rebind
    // every screen right then, so none keeps a view that is about to be retired.
    onRenderTargetTextureResize(target, () => {
        for (const screen of screens) bindScreen(screen);
    });

    // Each frame runs this before the frame graph executes. It keeps every
    // screen on the live view, including screens added at any time.
    onBeforeRender(scene, () => {
        for (const screen of screens) bindScreen(screen);
    });

    return {
        showOn(screen: Mesh): void {
            const material = screen.material;
            if (!isShaderMaterial(material)) {
                throw new Error("feed: showOn needs a screen whose material is a ShaderMaterial with a 'feed' sampler");
            }
            setShaderTexture(material, FEED_SAMPLER, texture);
            screens.add(screen);
        },
    };
}
