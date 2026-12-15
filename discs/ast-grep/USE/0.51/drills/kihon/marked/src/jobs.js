// Jobs for the print queue. Each job is wrapped before it is queued.

var retries = 3; // @T06 @T09
var label = "print queue" // @T09
var pending; // @T09
var head = 0, size = 0;
var spare, used = 1;
var low, high;
let attempts = 0;
let mode;
let first = 1, second = 2;
const MAX_JOBS = 40;
const ZERO = 0, ONE = 1;

function wrap(job, tag) {
  return { job, tag: tag || "plain", at: Date.now() };
}

function wrapAll(jobs) {
  return jobs.map((job) => wrap(job, "batch"));
}

const queue = {
  items: [],
  wrap(job) {
    return { job, tag: "method" };
  },
  push(entry) {
    this.items.push(entry);
    return this.items.length;
  },
  pushWrapped(job) {
    return this.push(this.wrap(job));
  },
};

function makeJob(name, pages) {
  var created = Date.now(); // @T06 @T09
  return { name, pages, created, next: null };
}

const intake = makeJob("intake", 1);
const report = makeJob("report", 12);

queue.push(wrap(intake)); // @T01
queue.push(wrap(report, "urgent"));
queue.push(wrap());
queue.push(queue.wrap(intake));
queue.pushWrapped(report);
queue.push(wrapAll([intake, report]));
queue.push(wrap(/* the cover page */ intake)); // @T01
queue.push(
  wrap( // @T01
    makeJob("letter", 2)
  )
);

const note = "wrap(intake) is called once for each job";
// wrap(report) would add a second cover page.

function summary() {
  var line = // @T06 @T09
    label + ": " + queue.items.length + " of " + MAX_JOBS;
  var shown // @T09
  shown = line.trim();
  return shown;
}

module.exports = { queue, wrap, wrapAll, makeJob, summary, attempts, mode, first, second, ZERO, ONE };
module.exports.counts = { retries, pending, head, size, spare, used, low, high, note };
