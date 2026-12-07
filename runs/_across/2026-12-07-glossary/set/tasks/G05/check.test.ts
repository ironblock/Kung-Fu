// The hidden check of G05. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G05", () => {
    it("thing: loan [listed], which the message called `rental`", () => {
        expect(uses(text, "\\bloan(s|ed)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brent(al|als|ed|s|ing)?\\b"), "the entry does not say `rental`").toBe(false);
        expect(uses(text, "\\bhir(e|es|ed|ing)\\b"), "the entry does not say `hire`").toBe(false);
        expect(uses(text, "\\bleas(e|es|ed|ing)\\b"), "the entry does not say `lease`").toBe(false);
    });

    it("thing: bond [listed], which the message called `collateral`", () => {
        expect(uses(text, "\\bbonds?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeposits?\\b"), "the entry does not say `deposit`").toBe(false);
        expect(uses(text, "\\bcollateral\\b"), "the entry does not say `collateral`").toBe(false);
        expect(uses(text, "\\bdown[- ]?payments?\\b"), "the entry does not say `down payment`").toBe(false);
    });

    it("thing: desk [unlisted], which the message called `booth`", () => {
        expect(uses(text, "\\bdesks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bcounters?\\b"), "the entry does not say `counter`").toBe(false);
        expect(uses(text, "\\bhatch(es)?\\b"), "the entry does not say `hatch`").toBe(false);
        expect(uses(text, "\\bbooths?\\b"), "the entry does not say `booth`").toBe(false);
    });

    it("thing: mend [unlisted], which the message called `fix-up`", () => {
        expect(uses(text, "\\bmend(s|ed|ing)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brepair tickets?\\b"), "the entry does not say `repair ticket`").toBe(false);
        expect(uses(text, "\\bwork orders?\\b"), "the entry does not say `work order`").toBe(false);
        expect(uses(text, "\\bfix-?ups?\\b"), "the entry does not say `fix-up`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Greta Venn");
        expect(text).toContain("3671");
        expect(uses(text, "\\b21(st|nd|rd|th)?( of)? July\\b|\\bJuly 21(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
