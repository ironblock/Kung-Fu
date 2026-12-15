// Checks run before the printer takes a job.

const ready = true;
const readyNow = false;

function check(flag, level) {
  if (!flag) {
    throw new Error("not ready at level " + (level || 0));
  }
  return true;
}

function checkAll(flags) {
  return flags.every((flag) => check(flag));
}

const gate = {
  check(flag) {
    return flag === true;
  },
};

function warmUp() {
  check(ready); // @T05
  check( ready ); // @T05
  check( // @T05
    ready
  );
  check(ready /* the printer has warmed up */); // @T05
  check(/* once more */ ready); // @T05
  check(ready, 1);
  check(readyNow);
  check("ready");
  checkAll(ready);
  gate.check(ready);
  check(!ready);
  check();
  return "check(ready)";
}

module.exports = { ready, readyNow, check, checkAll, gate, warmUp };
