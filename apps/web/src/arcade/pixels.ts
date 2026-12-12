export type Pen = CanvasRenderingContext2D;
export type Pose = 'idle' | 'run' | 'jump' | 'cheer';
export interface Theme {
  sky: (p: Pen, t: number, pan: number) => void;
  hero: (p: Pen, x: number, y: number, pose: Pose, frame: number) => void;
  delivery: (p: Pen, t: number, total: number, item: (x: number, y: number, scale?: number) => void) => void;
  turf: readonly [string, string, string, string];
}

// All scene and character art uses the same 256 by 144 pixel grid.
export function rect(p: Pen, x: number, y: number, w: number, h: number, hex: string) {
  p.fillStyle = hex;
  p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function sprite(p: Pen, x: number, y: number, rows: readonly string[], colors: Record<string, string>) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length;) {
      const mark = row[i];
      let end = i + 1;
      while (row[end] === mark) end++;
      if (colors[mark]) rect(p, x + i, y + j, end - i, 1, colors[mark]);
      i = end;
    }
  });
}
