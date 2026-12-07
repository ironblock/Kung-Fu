// The hidden check of G13. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G13", () => {
    it("thing: hold [listed], which the message called `booking`", () => {
        expect(uses(text, "\\bholds?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\breserv(ation|ations|e|ed|es|ing)\\b"), "the entry does not say `reservation`").toBe(false);
        expect(uses(text, "\\bbook(ing|ings|ed)\\b"), "the entry does not say `booking`").toBe(false);
        expect(uses(text, "\\bwait(ing)?[- ]?list(s|ed)?\\b"), "the entry does not say `waitlist entry`").toBe(false);
    });

    it("thing: shelf mark [unlisted], which the message called `slot id`", () => {
        expect(uses(text, "\\bshelf ?marks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbin numbers?\\b"), "the entry does not say `bin number`").toBe(false);
        expect(uses(text, "\\blocation codes?\\b"), "the entry does not say `location code`").toBe(false);
        expect(uses(text, "\\bslot ids?\\b"), "the entry does not say `slot id`").toBe(false);
    });

    it("thing: bond [unlisted], which the message called `down payment`", () => {
        expect(uses(text, "\\bbonds?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeposits?\\b"), "the entry does not say `deposit`").toBe(false);
        expect(uses(text, "\\bcollateral\\b"), "the entry does not say `collateral`").toBe(false);
        expect(uses(text, "\\bdown[- ]?payments?\\b"), "the entry does not say `down payment`").toBe(false);
    });

    it("thing: steward [listed], which the message called `attendant`", () => {
        expect(uses(text, "\\bstewards?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\battendants?\\b"), "the entry does not say `attendant`").toBe(false);
        expect(uses(text, "\\bstaffers?\\b"), "the entry does not say `staffer`").toBe(false);
        expect(uses(text, "\\bclerks?\\b"), "the entry does not say `clerk`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Yara Voss");
        expect(text).toContain("2886");
        expect(uses(text, "\\b15(st|nd|rd|th)?( of)? May\\b|\\bMay 15(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
