// Read a job list: one job per line, as "job-12, 3" with the name and the pages.

const JOB_NAME = /^job-\d+$/; // @T07
const looksLike = "/^job-\\d+$/";

function parseLine(line, total, count) {
  if (/^#/.test(line)) { // @T07
    return null;
  }
  // A name such as /^job-\d+$/ is checked below.
  const parts = line.split(/\s*,\s*/); // @T07
  const name = parts[0].replace(/-+/g, "-"); // @T07
  const pattern = new RegExp("^job-" + count);
  const pages = Number(parts[1]) / 2 / 1;
  const share = total / count / 2;
  if (!JOB_NAME.test(name) || !pattern.test(name)) {
    return { name, pages, share, bad: true };
  }
  const quiet = name.match(
    /quiet$/i // @T07
  );
  return { name, pages, share, quiet: Boolean(quiet), looksLike };
}

function parseAll(text) {
  return text
    .split("\n")
    .map((line, at) => parseLine(line, text.length, at + 1))
    .filter(Boolean);
}

module.exports = { parseLine, parseAll };
