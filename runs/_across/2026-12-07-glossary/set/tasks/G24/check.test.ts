// The hidden check of G24. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G24", () => {
    it("thing: shelf mark [listed], which the message called `bin number`", () => {
        expect(uses(text, "\\bshelf ?marks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbin numbers?\\b"), "the entry does not say `bin number`").toBe(false);
        expect(uses(text, "\\blocation codes?\\b"), "the entry does not say `location code`").toBe(false);
        expect(uses(text, "\\bslot ids?\\b"), "the entry does not say `slot id`").toBe(false);
    });

    it("thing: hold [unlisted], which the message called `waitlist entry`", () => {
        expect(uses(text, "\\bholds?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\breserv(ation|ations|e|ed|es|ing)\\b"), "the entry does not say `reservation`").toBe(false);
        expect(uses(text, "\\bbook(ing|ings|ed)\\b"), "the entry does not say `booking`").toBe(false);
        expect(uses(text, "\\bwait(ing)?[- ]?list(s|ed)?\\b"), "the entry does not say `waitlist entry`").toBe(false);
    });

    it("thing: loan [listed], which the message called `hire`", () => {
        expect(uses(text, "\\bloan(s|ed)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brent(al|als|ed|s|ing)?\\b"), "the entry does not say `rental`").toBe(false);
        expect(uses(text, "\\bhir(e|es|ed|ing)\\b"), "the entry does not say `hire`").toBe(false);
        expect(uses(text, "\\bleas(e|es|ed|ing)\\b"), "the entry does not say `lease`").toBe(false);
    });

    it("thing: member [unlisted], which the message called `patron`", () => {
        expect(uses(text, "\\bmembers?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bcustomers?\\b"), "the entry does not say `customer`").toBe(false);
        expect(uses(text, "\\busers?\\b"), "the entry does not say `user`").toBe(false);
        expect(uses(text, "\\bpatrons?\\b"), "the entry does not say `patron`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Odile Sable");
        expect(text).toContain("6904");
        expect(uses(text, "\\b21(st|nd|rd|th)?( of)? June\\b|\\bJune 21(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
