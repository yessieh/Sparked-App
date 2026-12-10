// The current time, re-read once a minute — a LOCAL tick only, never a
// backend poll (architecture lock #4). Every countdown and status surface
// (EventStub, EventDetailView, the Me hub's Saved preview) passes this `now`
// into lib/eventTime's eventStatus.
//
// THE TIME IS STATE, AND IS PASSED IN. React Compiler (app.json
// experiments.reactCompiler) memoizes a render's derived values on the inputs
// it can see. The old shape — `const [, setTick] = useState(0)` with
// eventCountdown reading `new Date()` inside — re-rendered every minute and
// re-used the cached countdown, because the discarded tick was not an input:
// cards stayed on their mount-time value until remounted (found 2026-11-27,
// stage 4a: a tick fired, the card re-rendered, the text did not change).
// With `now` as the argument, a new minute is a new input.

import { useEffect, useState } from 'react';

export function useMinuteNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
