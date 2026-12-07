// The hidden check of G11. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G11", () => {
    it("thing: kit [unlisted], which the message called `package`", () => {
        expect(uses(text, "\\bkits?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbundles?\\b"), "the entry does not say `bundle`").toBe(false);
        expect(uses(text, "\\bcombos?\\b"), "the entry does not say `combo`").toBe(false);
        expect(uses(text, "\\bpackages?\\b"), "the entry does not say `package`").toBe(false);
    });

    it("thing: mend [listed], which the message called `repair ticket`", () => {
        expect(uses(text, "\\bmend(s|ed|ing)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brepair tickets?\\b"), "the entry does not say `repair ticket`").toBe(false);
        expect(uses(text, "\\bwork orders?\\b"), "the entry does not say `work order`").toBe(false);
        expect(uses(text, "\\bfix-?ups?\\b"), "the entry does not say `fix-up`").toBe(false);
    });

    it("thing: overdue charge [unlisted], which the message called `penalty`", () => {
        expect(uses(text, "\\boverdue charges?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\blate fees?\\b"), "the entry does not say `late fee`").toBe(false);
        expect(uses(text, "\\blate charges?\\b"), "the entry does not say `late charge`").toBe(false);
        expect(uses(text, "\\bpenalt(y|ies)\\b"), "the entry does not say `penalty`").toBe(false);
    });

    it("thing: shelf mark [listed], which the message called `location code`", () => {
        expect(uses(text, "\\bshelf ?marks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbin numbers?\\b"), "the entry does not say `bin number`").toBe(false);
        expect(uses(text, "\\blocation codes?\\b"), "the entry does not say `location code`").toBe(false);
        expect(uses(text, "\\bslot ids?\\b"), "the entry does not say `slot id`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Nuala Moss");
        expect(text).toContain("8434");
        expect(uses(text, "\\b9(st|nd|rd|th)?( of)? March\\b|\\bMarch 9(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
