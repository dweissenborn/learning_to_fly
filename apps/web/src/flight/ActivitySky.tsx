import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';
import pilot from './plane.webp';

const Leg = createContext<(value: number) => void>(() => {});

/** The plane follows the current page or step, including going back. No timing, points or new saves. */
export function useFlightLeg(step: number, length: number) {
  const move = useContext(Leg);
  const fraction = Math.max(0, Math.min(1, step / Math.max(1, length)));
  useLayoutEffect(() => {
    if (!length) return;
    move(fraction);
    return () => move(0);
  }, [move, fraction, length]);
}

export function ActivitySky({ scene, tools, children }: { scene: string; tools: ReactNode; children: ReactNode }) {
  const [leg, setLeg] = useState(0);
  return <Leg.Provider value={setLeg}>
    <div className="activity-tools no-print">
      {tools}
      <div className="vista" data-scene={scene} aria-hidden>
        <div className="horizon" />
        <div className="air-trail" style={{ width: (15 + 53 * leg) + '%' }} />
        <div className="air-pilot" style={{ left: (15 + 53 * leg) + '%' }}>
          <img src={pilot} alt="" />
          <i key={leg} className="wing-glint" />
        </div>
      </div>
    </div>
    {children}
  </Leg.Provider>;
}
