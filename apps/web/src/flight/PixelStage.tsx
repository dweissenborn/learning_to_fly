import { useLayoutEffect, useRef } from 'react';
import type { Pen } from '../arcade/pixels';

// Render a finite burst at sprite speed. A paused tab, a reduced-motion player
// and a saved scene get the final pose with every chosen object still visible.
export function PixelStage({ scene, draw, label, still=false }: {
  scene:string; draw:(p:Pen, t:number, contrast:boolean) => void; label:string; still?:boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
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
        draw(pen, frame/16, root.dataset.theme === 'contrast');
        last = frame;
      }
      if (elapsed < 4) request = requestAnimationFrame(render);
    };
    render(start);
    return () => cancelAnimationFrame(request);
  }, [scene,still]);
  return <canvas ref={canvas} className="island-pixels" width="256" height="144"
    role="img" aria-label={label} aria-hidden={still || undefined}/>;
}
