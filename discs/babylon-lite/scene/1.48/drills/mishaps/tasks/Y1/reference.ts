import { enableThinInstanceDynamicDrawCount, setThinInstanceCount, setThinInstances, type Mesh } from "@babylonjs/lite";

export interface Crowd { setCount(count: number): void; }

export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    const all = people.length / 16;
    const shown = people.slice();
    setThinInstances(mesh, shown, all);
    if (draws === "indirect") {
        enableThinInstanceDynamicDrawCount(mesh);
        return { setCount: (n) => setThinInstanceCount(mesh, n) };
    }
    // A change of the count makes the draws indirect from then on. So the count stays, and whoever is away has no size.
    return {
        setCount(n) {
            shown.set(people);
            shown.fill(0, n * 16);
            setThinInstanceCount(mesh, all);
        },
    };
}
