// A small event bus. Listeners hear about each job as it moves through the queue.

const listeners = [];

function emit(name, ...details) {
  listeners.forEach((listener) => listener(name, details));
  return name;
}

function emitAll(names) {
  names.forEach(emit);
  return names.length;
}

const bus = {
  emit(name, detail) {
    return emit(name, detail); // @T03
  },
};

function pair(left, right) {
  return [left, right];
}

const ledger = {
  pair(left, right) {
    return { left, right };
  },
};

function announce(job) {
  emit("start"); // @T03
  emit(); // @T03
  emit("done"); // @T03 @T04
  emit("done", job.name); // @T03 @T04
  emit("done", job.name, job.pages); // @T03 @T04
  emit( // @T03 @T04
    "done",
    "letter"
  );
  emit("ready", "done"); // @T03
  emit("done" + "!"); // @T03
  emit('done'); // @T03 @T04
  emit('done', job.name, job.pages, job.copies); // @T03 @T04
  emit("batch", // @T03
    emit("done", "inner")); // @T03 @T04
  bus.emit("done", job.name);
  emitAll(["done", "start"]);
  const fire = emit;
  listeners.push(emit);
  return fire;
}

const help = 'call emit("done") when a job leaves the queue';
// emit("done", job) is sent once for each job.

function match(job, row) {
  const total = job.pages;
  pair(total, total); // @T02
  pair(row.id, row.id); // @T02
  pair(row.id, row.ids);
  pair(total, row.id);
  pair(total);
  pair(total, total, total);
  ledger.pair(total, total);
  pair(Math.max(total, 1), Math.max(total, 1)); // @T02
  pair( // @T02
    row.id,
    row.id
  );
  pair([total], [total]); // @T02
  pair([total], [total, 1]);
  return "pair(total, total)";
}

module.exports = { emit, emitAll, bus, pair, ledger, announce, match, help };
