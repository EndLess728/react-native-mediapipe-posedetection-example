import { useCallback, useRef, useState } from 'react';

/**
 * Counts how many detection results arrive per second.
 * Call `tick()` from `onResults`; `fps` updates once a second.
 */
export function useFpsMeter() {
  const [fps, setFps] = useState(0);
  const frames = useRef(0);
  const windowStart = useRef(0);

  const tick = useCallback(() => {
    const now = Date.now();
    if (windowStart.current === 0) windowStart.current = now;
    frames.current += 1;
    const elapsed = now - windowStart.current;
    if (elapsed >= 1000) {
      setFps(Math.round((frames.current * 1000) / elapsed));
      frames.current = 0;
      windowStart.current = now;
    }
  }, []);

  const reset = useCallback(() => {
    frames.current = 0;
    windowStart.current = 0;
    setFps(0);
  }, []);

  return { fps, tick, reset };
}
