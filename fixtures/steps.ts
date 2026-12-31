/**
 * How much work something is, without the clock, which says more about the computer than about the code. The
 * work ends with an error at the step after `most`, so that a test of work without end does end.
 */
export class Steps {
  taken = 0;
  readonly most: number;
  constructor(most: number) {
    this.most = most;
  }

  readonly take = (): void => {
    if (++this.taken > this.most) throw new Error(`More than ${String(this.most)} steps`);
  };

  /** The same list, on which each look at an entry is a step. Its parts count as well. */
  of<T>(list: readonly T[]): readonly T[] {
    return new Proxy(list, {
      get: (target, name) => {
        if (name === 'slice')
          return (from?: number, to?: number) => this.of(target.slice(from, to));
        if (typeof name === 'string' && /^\d+$/.test(name)) this.take();
        return Reflect.get(target, name) as unknown;
      },
    });
  }

  /** Each call of a method is a step, while the work lasts. */
  ofCalls<R>(owner: object, name: string, work: () => R): R {
    const { take } = this;
    const original = Reflect.get(owner, name) as (...values: unknown[]) => unknown;
    Reflect.set(owner, name, function (this: unknown, ...values: unknown[]) {
      take();
      return Reflect.apply(original, this, values);
    });
    try {
      return work();
    } finally {
      Reflect.set(owner, name, original);
    }
  }
}
