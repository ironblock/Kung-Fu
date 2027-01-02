import {
    addMeshesToTask,
    addTaskAtStart,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    enableRenderTaskMeshRefresh,
    isShaderMaterial,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";
import type { EngineContext, Material, Mesh, SceneContext, ShaderMaterial } from "@babylonjs/lite";

export interface Feed {
    showOn(screen: Mesh): void;
}

/** Name of the sampler every screen material declares for the live picture. */
const SAMPLER_NAME = "feed";

/**
 * Creates a live picture of `subjects`, seen through the scene's camera.
 *
 * Each frame, before the scene is drawn, only `subjects` are drawn into a texture
 * that always matches the canvas size. `showOn` binds that texture to a screen's
 * `ShaderMaterial` sampler named `feed`.
 *
 * Call this before `registerScene`. Subjects are read when the feed is built, so
 * they must be in the list up front. Screens may be shown on at any time.
 */
export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    // Same color format and depth format as the scene's own direct target.
    // Single-sample, because the texture is sampled by screens later.
    // Sized to the surface, so it follows canvas resizes and stays sharp.
    const target = createSurfaceRenderTargetTexture(engine, {
        lbl: "feed",
        format: scene.surface.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: scene.surface,
    });

    // autoMirror: false keeps this pass to the listed subjects only. No clrColor is
    // set, so the pass clears with scene.clearColor, and no cam is set, so it uses
    // scene.camera, read each frame.
    const task = createRenderTask({ name: "feed", rt: target.rt, autoMirror: false }, engine, scene);
    // Keep subjects up to date when their geometry or material is rebuilt.
    enableRenderTaskMeshRefresh(task);
    addMeshesToTask(task, subjects);
    // Run before the scene's own task, so this picture is ready when the scene is drawn.
    addTaskAtStart(scene, task);

    const subjectSet = new Set<Mesh>(subjects);
    const subjectMaterials = new Set<Material>();
    for (const subject of subjects) {
        subjectMaterials.add(subject.material);
    }

    // Screen materials are tracked weakly, so screens that are removed and collected
    // are not kept alive by the feed over a long run.
    const tracked = new WeakSet<ShaderMaterial>();
    let refs: WeakRef<ShaderMaterial>[] = [];

    const track = (material: ShaderMaterial): void => {
        if (tracked.has(material)) {
            return;
        }
        tracked.add(material);
        refs.push(new WeakRef(material));
    };

    // Visits the live screen materials and drops the ones that were collected.
    const forEachLive = (visit: (material: ShaderMaterial) => void): void => {
        let live = 0;
        for (const ref of refs) {
            const material = ref.deref();
            if (material) {
                refs[live++] = ref;
                visit(material);
            }
        }
        refs.length = live;
    };

    // Resizing replaces the texture's GPU view. A material keeps the old view until it
    // is rebound, so rebind every screen once the new view is ready.
    onRenderTargetTextureResize(target, () => {
        forEachLive((material) => setShaderTexture(material, SAMPLER_NAME, target.texture));
    });

    return {
        showOn(screen: Mesh): void {
            const material = screen.material;
            if (!isShaderMaterial(material)) {
                throw new Error("feed: showOn needs a screen whose material is a ShaderMaterial with a 'feed' sampler.");
            }
            // A screen that is also drawn into the feed would sample the texture it is
            // writing to. WebGPU rejects that, so refuse it here.
            if (subjectSet.has(screen) || subjectMaterials.has(material)) {
                throw new Error("feed: a screen cannot be one of the subjects (or share their material), because it would show the picture it is drawing.");
            }
            setShaderTexture(material, SAMPLER_NAME, target.texture);
            track(material);
        },
    };
}
