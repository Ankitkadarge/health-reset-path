// Time limits for what the client app waits on before a send gets its answer: the sign-in token, then the server.
// Without them, a wait that can never finish leaves a send waiting for good, with Saathi's typing dots on screen. On
// 22 Dec that happened on an iPhone home-screen app: the app went to the background while the sign-in library was
// renewing the sign-in, the answer never arrived, and every later send waited for that same renewal.
// When a limit runs out, the client app restarts the page and keeps what was typed (lib/app-update.ts: restartIfStuck).
// Tested in tests/time-limit.test.ts.

/** The waits that have a limit: getting the sign-in token, and the server's answer. */
export type Wait = "signin" | "request";

/** How long each wait may take. The token is there at once, or after one short request that renews the sign-in.
 *  Saathi's reply (the AI) usually takes a few seconds; a tick, a check-in or a request to the care team needs no AI. */
export const LIMIT = { signin: 20_000, reply: 60_000, action: 30_000 } as const;

/** The error for a wait that ran out of time. */
export class TimedOut extends Error {
  readonly wait: Wait;
  constructor(wait: Wait) {
    super(`no answer in time: ${wait}`);
    this.name = "TimedOut";
    this.wait = wait;
  }
}

export const isTimedOut = (err: unknown): err is TimedOut => err instanceof TimedOut;

/** What `p` gives, or a TimedOut error once `ms` have passed without an answer. The wait itself can't be stopped: an
 *  answer that comes later is ignored. */
export function withTimeLimit<T>(p: Promise<T>, ms: number, wait: Wait): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new TimedOut(wait)), ms); });
  return Promise.race([p, limit]).finally(() => clearTimeout(timer));
}
