import { useLayoutEffect, useRef } from 'react';
import { reef } from '../arcade/reef';
import { Btn } from '../ui';

export function FlagLink({ onPress, whale = false }: { onPress: () => void; whale?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const p = canvas.current?.getContext('2d');
    if (p) reef.hero(p,1,0,'idle',0);
  }, []);
  return <Btn className="flag-link" onPress={onPress}>
    <canvas ref={canvas} width="23" height="21" aria-hidden/>{whale ? 'Follow the whale' : 'Mari’s note'}
  </Btn>;
}
