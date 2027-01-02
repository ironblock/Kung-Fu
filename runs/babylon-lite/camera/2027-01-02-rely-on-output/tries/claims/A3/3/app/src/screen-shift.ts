import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
    type Camera,
    type Mat4,
    type ScreenProjectionOptions,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
    mark(): void;
    shift(point: Vec): { dx: number; dy: number };
}

interface Snapshot {
    view: Float64Array;
    viewProjection: Float64Array;
    // Canvas geometry at the moment of the snapshot, so each side is projected
    // with the geometry it was captured under.
    options: ScreenProjectionOptions;
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
    // The library's matrix getters return shared cache objects that are
    // overwritten in place by the next call, so each matrix is copied out
    // immediately after it is read.
    const capture = (): Snapshot => {
        const backingWidth = canvas.width;
        const backingHeight = canvas.height;
        const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
        const view = Float64Array.from(getViewMatrix(camera));
        const viewProjection = Float64Array.from(getViewProjectionMatrix(camera, aspect));
        return {
            view,
            viewProjection,
            options: {
                viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
                backingWidth,
                backingHeight,
                cssWidth: canvas.clientWidth,
                cssHeight: canvas.clientHeight,
            },
        };
    };

    let marked: Snapshot = capture();

    return {
        mark(): void {
            marked = capture();
        },
        shift(point: Vec): { dx: number; dy: number } {
            const before = projectWorldToScreen(
                point,
                marked.view as unknown as Mat4,
                marked.viewProjection as unknown as Mat4,
                marked.options,
            );
            const now = capture();
            const after = projectWorldToScreen(
                point,
                now.view as unknown as Mat4,
                now.viewProjection as unknown as Mat4,
                now.options,
            );
            return { dx: after.cssX - before.cssX, dy: after.cssY - before.cssY };
        },
    };
}
