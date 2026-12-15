export interface Top {
  size: number;
}

namespace Kit {
  export interface Part {
    size: number;
  }
}

function build(): void {
  interface Local {
    size: number;
  }
  class Helper {}
}
