export interface Top {
  size: number;
}

namespace Kit {
  export interface Part {
    size: number;
  }
  export function part(): void {}
  class Crate {}
  const spare = 1;
}

function build(): void {
  interface Local {
    size: number;
  }
  class Helper {}
  type Side = number;
  enum Mode {
    Plain,
  }
  function step(): void {}
  const local = 1;
  let count = 0;
}

class Host {
  method(): void {
    interface Seen {
      size: number;
    }
    class Unseen {}
    function tick(): void {}
  }
}
