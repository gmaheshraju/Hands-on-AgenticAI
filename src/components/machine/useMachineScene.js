import { useEffect, useRef, useState } from 'react';

// Starts the 3D machine once the page has finished its own work, and cleans it up.
// Until then, and wherever WebGL is missing, the still picture in the HTML stands in.
//
// `state` is what the scene should show right now: { ev, windowK, shown }.
export function useMachineScene({ stageRef, canvasRef, labelRefs, onPick, state, follow = true }) {
  const sceneRef = useRef(null);
  const latest = useRef({});
  const [live, setLive] = useState(false);
  useEffect(() => { latest.current = { state, onPick }; });

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      import('./scene').then(({ createMachine }) => {
        if (cancelled || !canvasRef.current) return;
        const s = createMachine({
          canvas: canvasRef.current,
          container: stageRef.current,
          labels: labelRefs?.current || {},
          onPick: (id) => latest.current.onPick(id),
          canFollow: follow,
        });
        sceneRef.current = s;
        const now = latest.current.state;
        s.setPulled(now.shown, false);
        s.show(now.ev, { animate: false, windowK: now.windowK });
        setLive(true);
      }).catch(() => { /* no WebGL, or offline: the still picture stays */ });
    };
    const idle = 'requestIdleCallback' in window
      ? window.requestIdleCallback(start, { timeout: 1000 })
      : window.setTimeout(start, 200);
    return () => {
      cancelled = true;
      if ('cancelIdleCallback' in window) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [stageRef, canvasRef, labelRefs, follow]);

  return { sceneRef, live };
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
