// The hidden check of G10. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G10", () => {
    it("thing: member [unlisted], which the message called `patron`", () => {
        expect(uses(text, "\\bmembers?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bcustomers?\\b"), "the entry does not say `customer`").toBe(false);
        expect(uses(text, "\\busers?\\b"), "the entry does not say `user`").toBe(false);
        expect(uses(text, "\\bpatrons?\\b"), "the entry does not say `patron`").toBe(false);
    });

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

    it("thing: steward [unlisted], which the message called `clerk`", () => {
        expect(uses(text, "\\bstewards?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\battendants?\\b"), "the entry does not say `attendant`").toBe(false);
        expect(uses(text, "\\bstaffers?\\b"), "the entry does not say `staffer`").toBe(false);
        expect(uses(text, "\\bclerks?\\b"), "the entry does not say `clerk`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Maren Lowry");
        expect(text).toContain("2389");
        expect(uses(text, "\\b11(st|nd|rd|th)?( of)? October\\b|\\bOctober 11(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
