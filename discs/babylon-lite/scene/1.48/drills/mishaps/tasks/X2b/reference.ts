import { addMeshToTask, addTaskAtStart, createRenderTask, createSurfaceRenderTargetTexture, onRenderTargetTextureResize, setShaderTexture, type EngineContext, type Mesh, type SceneContext, type ShaderMaterial } from "@babylonjs/lite";

export interface Feed { showOn(screen: Mesh): void; }

export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    const feed = createSurfaceRenderTargetTexture(engine, { lbl: "feed", format: "rgba8unorm", samples: 1, size: engine });
    const task = createRenderTask({ name: "feed", rt: feed.rt, autoMirror: false, clrColor: { r: 0, g: 0, b: 0, a: 1 } }, engine, scene);
    for (const m of subjects) addMeshToTask(task, m);
    addTaskAtStart(scene, task);

    const screens = new Set<Mesh>();
    const hand = (m: Mesh) => setShaderTexture(m.material as ShaderMaterial, "feed", feed.texture);
    // A material holds the view that it was given. After a resize that is the old one, so each is given the new one,
    // before the scene is drawn.
    onRenderTargetTextureResize(feed, () => screens.forEach(hand));
    return {
        showOn(screen) {
            screens.add(screen);
            hand(screen);
        },
    };
}
