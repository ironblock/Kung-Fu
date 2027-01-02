import { addThinInstance, enableThinInstanceDynamicDrawCount, flushThinInstances, setThinInstanceCount, type Mat4, type Mesh } from "@babylonjs/lite";

export interface Crowd { setCount(count: number): void; }

// A direct crowd keeps its count, and whoever is away stands far below the ground.
export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    const all = people.length / 16;
    for (let i = 0; i < all; i++) addThinInstance(mesh, people.slice(i * 16, i * 16 + 16) as unknown as Mat4);
    if (draws === "indirect") {
        enableThinInstanceDynamicDrawCount(mesh);
        return { setCount: (n) => setThinInstanceCount(mesh, n) };
    }
    return {
        setCount(n) {
            const matrices = mesh.thinInstances!.matrices;
            for (let i = 0; i < all; i++) matrices[i * 16 + 13] = i < n ? people[i * 16 + 13]! : -1e6;
            flushThinInstances(mesh);
        },
    };
}
