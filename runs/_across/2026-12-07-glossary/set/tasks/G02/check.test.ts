// The hidden check of G02. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G02", () => {
    it("thing: shelf mark [listed], which the message called `bin number`", () => {
        expect(uses(text, "\\bshelf ?marks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbin numbers?\\b"), "the entry does not say `bin number`").toBe(false);
        expect(uses(text, "\\blocation codes?\\b"), "the entry does not say `location code`").toBe(false);
        expect(uses(text, "\\bslot ids?\\b"), "the entry does not say `slot id`").toBe(false);
    });

    it("thing: steward [unlisted], which the message called `clerk`", () => {
        expect(uses(text, "\\bstewards?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\battendants?\\b"), "the entry does not say `attendant`").toBe(false);
        expect(uses(text, "\\bstaffers?\\b"), "the entry does not say `staffer`").toBe(false);
        expect(uses(text, "\\bclerks?\\b"), "the entry does not say `clerk`").toBe(false);
    });

    it("thing: member [unlisted], which the message called `patron`", () => {
        expect(uses(text, "\\bmembers?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bcustomers?\\b"), "the entry does not say `customer`").toBe(false);
        expect(uses(text, "\\busers?\\b"), "the entry does not say `user`").toBe(false);
        expect(uses(text, "\\bpatrons?\\b"), "the entry does not say `patron`").toBe(false);
    });

    it("thing: due day [listed], which the message called `deadline`", () => {
        expect(uses(text, "\\bdue days?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeadlines?\\b"), "the entry does not say `deadline`").toBe(false);
        expect(uses(text, "\\breturn dates?\\b"), "the entry does not say `return date`").toBe(false);
        expect(uses(text, "\\bcut-?offs?\\b"), "the entry does not say `cutoff`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Hamza Ashby");
        expect(text).toContain("7356");
        expect(uses(text, "\\b18(st|nd|rd|th)?( of)? April\\b|\\bApril 18(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
