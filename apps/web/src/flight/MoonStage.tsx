import { useLayoutEffect, useRef } from 'react';
import { PixelStage } from './PixelStage';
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

export function MoonStage({ trail, label, take=0, still=false }: {
  trail: MoonTrail; label: string; take?: number; still?: boolean;
}) {
  const { bridge, arch, step, wet, group, count, wave } = trail;
  return <PixelStage scene={[bridge,arch,step,wet,group,count,wave,take].join('-')}
    draw={(p,t,contrast) => drawMoon(p,trail,t,contrast)} label={label} still={still}/>;
}
