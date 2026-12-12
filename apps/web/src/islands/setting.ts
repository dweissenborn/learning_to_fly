import type { Region } from '../art';
export type Spot = [number, number];

export type Setting = Record<Region, Spot[]> & { places: Record<string, Spot> };
