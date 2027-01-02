import { addToScene, renderFrame, setShadowTaskCasterMeshes, whenSceneBuildsComplete, type EngineContext, type Mesh, type SceneContext, type ShadowGenerator } from "@babylonjs/lite";

export interface Booth { photograph(product: Mesh): Promise<void>; }

export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth {
    const all = [...set];
    return {
        async photograph(product) {
            addToScene(scene, product);
            all.push(product);
            setShadowTaskCasterMeshes(shadows, [...all]);
            await whenSceneBuildsComplete(scene);
            // The shadow map is drawn again when the camera moves.
            const at = (scene.camera as any).position;
            for (const by of [0.001, -0.001]) {
                at.x += by;
                renderFrame(engine, 0);
            }
        },
    };
}
