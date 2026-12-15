// The runner takes jobs off the queue. With `last` it puts one job at the end.

const { queue, wrap, wrapAll, makeJob } = require("./jobs.js");

function drain(jobs, last) {
  var count = Math.min(jobs.length, 40); // @T06 @T09
  for (var i = 0; i < count; i++) { // @T06 @T09
    queue.push(wrap(jobs[i], i));
  }
  for (var j = 0, n = jobs.length; j < n; j++) {
    queue.push(wrap(jobs[j], last)); // @T08
  }
  for (var key in jobs) {
    queue.push(wrap(key, "key"));
  }
  for (var job of jobs) {
    queue.push(wrap(job, job.name));
  }
  for (let k = 0; k < count; k++) {
    queue.push(wrap(jobs[k], "copy"));
  }
  for (const item of jobs) {
    queue.push(wrap(item, "item"));
  }
  return count;
}

function finish(last, lastly) {
  queue.push(wrap(last)); // @T01 @T08
  queue.push(wrap(last, last)); // @T08
  queue.push(wrap(makeJob("spare", 1), last, last)); // @T08
  queue.push(wrap(last, 1));
  queue.push(wrap(job, job.name, job.pages, job.copies, "late", last)); // @T08
  queue.push(wrap(last, last, last)); // @T08
  queue.push(wrap(job, last, job.name, last)); // @T08
  queue.push(wrap(last.next)); // @T01
  queue.push(wrap(lastly)); // @T01
  queue.push(wrap(...last)); // @T01
  queue.push(queue.wrap(last));
  queue.push(wrapAll(last));
  queue.push(
    wrap( // @T08
      makeJob("first", 1),
      makeJob("middle", 3),
      last
    )
  );
  queue.push(
    wrap( // @T01
      wrap(last) // @T01 @T08
    )
  );
}

var runs = 0 // @T09
var started = Date.now(), stopped;
var width = 80, height = 24
var paused, resumed

module.exports = { drain, finish, runs, started, stopped, width, height, paused, resumed };
