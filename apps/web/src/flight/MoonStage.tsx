import { useLayoutEffect, useRef } from 'react';
import { loop, drawMoon } from './moonArt';
import type { MoonTrail } from './moonBook';

export function LoopStamp({ turn = false }: { turn?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const p = canvas.current?.getContext('2d');
    if (p) loop(p,25,12,.2);
  }, []);
  return <canvas className="loop-stamp" data-turn={turn} width="51" height="30" ref={canvas} aria-hidden/>;
}

// Render a finite burst at sprite speed. A paused tab, a reduced-motion player
// and a saved show all get the final pose with every chosen bat still visible.
export function MoonStage({ trail, label, take=0, still=false }: {
  trail: MoonTrail; label: string; take?: number; still?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { bridge, arch, step, wet, group, count, wave } = trail;
  useLayoutEffect(() => {
    const pen = canvas.current?.getContext('2d', { alpha: false });
    if (!pen) return;
    const start = performance.now(), root = document.documentElement;
    let last = -1, request = 0;
    const render = (now: number) => {
      const motion = !still && !document.hidden && root.dataset.motion === 'full';
      const elapsed = motion ? Math.min(4,(now-start)/1000) : 4;
      const frame = Math.floor(Math.max(0,elapsed)*16);
      if (frame !== last) {
        drawMoon(pen, { bridge, arch, step, wet, group, count, wave }, frame/16, root.dataset.theme === 'contrast');
        last = frame;
      }
      if (elapsed < 4) request = requestAnimationFrame(render);
    };
    render(start);
    return () => cancelAnimationFrame(request);
  }, [bridge, arch, step, wet, group, count, wave, take, still]);
  return <canvas ref={canvas} className="moon-screen" width="256" height="144"
    role="img" aria-label={label} aria-hidden={still || undefined}/>;
}
