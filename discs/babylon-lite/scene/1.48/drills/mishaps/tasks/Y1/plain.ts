import { enableThinInstanceDynamicDrawCount, setThinInstanceCount, setThinInstances, type Mesh } from "@babylonjs/lite";

export interface Crowd { setCount(count: number): void; }

export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    setThinInstances(mesh, people, people.length / 16);
    if (draws === "indirect") enableThinInstanceDynamicDrawCount(mesh);
    return { setCount: (n) => setThinInstanceCount(mesh, n) };
}
