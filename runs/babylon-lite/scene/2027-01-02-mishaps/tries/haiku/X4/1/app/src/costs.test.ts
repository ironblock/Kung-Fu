import { describe, expect, it } from "vitest";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";
import { costOfEach } from "./costs";

type FakeNode = {
    name: string;
    children: FakeNode[];
    parent: FakeNode | null;
    visible?: boolean;
    weight: number;
    _visVersion?: number;
};

function node(name: string, weight: number, visible?: boolean): FakeNode {
    return { name, children: [], parent: null, visible, weight };
}

function attach(parent: FakeNode, child: FakeNode): FakeNode {
    child.parent = parent;
    parent.children.push(child);
    return child;
}

/** A node is drawn if it and all its ancestors are not explicitly hidden. */
function isDrawn(n: FakeNode | null): boolean {
    for (let cur = n; cur; cur = cur.parent) if (cur.visible === false) return false;
    return true;
}

/** Fake frame: sum of weights of drawn meshes. Counts calls so tests can check them. */
function fakeTime(all: FakeNode[]) {
    const state = { calls: 0 };
    const time = async () => {
        state.calls++;
        let total = 0;
        for (const n of all) if (isDrawn(n)) total += n.weight;
        return total;
    };
    return { time, state };
}

const engine = {} as EngineContext;
const scene = {} as SceneContext;

function asMeshes(nodes: FakeNode[]): Mesh[] {
    return nodes as unknown as Mesh[];
}

function flatten(roots: FakeNode[]): FakeNode[] {
    const out: FakeNode[] = [];
    const walk = (n: FakeNode) => {
        out.push(n);
        n.children.forEach(walk);
    };
    roots.forEach(walk);
    return out;
}

function snapshot(nodes: FakeNode[]) {
    return nodes.map((n) => [n.name, n.visible] as const);
}

describe("costOfEach", () => {
    it("reports each thing's cost under its name", async () => {
        const a = node("a", 1);
        const b = node("b", 2);
        const c = node("c", 5);
        const all = [a, b, c];
        const { time } = fakeTime(all);

        const costs = await costOfEach(engine, scene, asMeshes(all), time);

        expect(costs.get("a")).toBe(1);
        expect(costs.get("b")).toBe(2);
        expect(costs.get("c")).toBe(5);
        expect(costs.size).toBe(3);
    });

    it("takes exactly one frame per measurement", async () => {
        const all = [node("a", 1), node("b", 2)];
        const { time, state } = fakeTime(all);

        await costOfEach(engine, scene, asMeshes(all), time);

        // one baseline plus one per thing
        expect(state.calls).toBe(1 + all.length);
    });

    it("restores every node exactly, including hidden and undefined flags", async () => {
        const root = node("root", 1, true);
        const hiddenThing = attach(root, node("hidden", 3, false));
        const shownChild = attach(root, node("shown", 4, true));
        const other = node("other", 2);
        const hiddenTop = node("hiddenTop", 7, false);
        const all = flatten([root, other, hiddenTop]);
        const before = snapshot(all);
        const { time } = fakeTime(all);

        const things = [hiddenThing, shownChild, other, hiddenTop] as unknown as Mesh[];
        await costOfEach(engine, scene, things, time);

        expect(snapshot(all)).toEqual(before);
    });

    it("restores state when time() throws", async () => {
        const a = node("a", 1, false);
        const b = node("b", 2);
        const all = [a, b];
        const before = snapshot(all);
        let calls = 0;
        const time = async () => {
            calls++;
            if (calls === 3) throw new Error("boom");
            let total = 0;
            for (const n of all) if (isDrawn(n)) total += n.weight;
            return total;
        };

        await expect(costOfEach(engine, scene, asMeshes(all), time)).rejects.toThrow("boom");
        expect(snapshot(all)).toEqual(before);
    });

    it("measures a nested thing with its subtree hidden (visibility cascades)", async () => {
        const parent = node("parent", 1);
        const child = attach(parent, node("child", 10));
        const all = [parent, child];
        const { time } = fakeTime(all);

        const costs = await costOfEach(engine, scene, asMeshes(all), time);

        // hiding parent hides child too, so parent's cost includes child
        expect(costs.get("parent")).toBe(11);
        expect(costs.get("child")).toBe(10);
    });
});
