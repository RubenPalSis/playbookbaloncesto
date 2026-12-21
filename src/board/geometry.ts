import type { Move, Play } from '../model';

export type Point = [number, number];
export const heightOf = (court: Play['court']) => court === 'full' ? 188 : 94;
export const clampPoint = ([x, y]: Point, court: Play['court']): Point => [
  Math.max(2, Math.min(98, x)), Math.max(2, Math.min(heightOf(court) - 2, y)),
];
export const midpoint = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const controlPoint = (a: Point, b: Point, via: Point): Point => [
  2 * via[0] - (a[0] + b[0]) / 2, 2 * via[1] - (a[1] + b[1]) / 2,
];
export function pathFrom(a: Point, b: Point, via?: Point) {
  if (!via) return `M ${a.join(' ')} L ${b.join(' ')}`;
  return `M ${a.join(' ')} Q ${controlPoint(a, b, via).join(' ')} ${b.join(' ')}`;
}

export function interpolate(a: Point, b: Point, t: number, via?: Point): Point {
  if (!via) return [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t];
  const c = controlPoint(a, b, via);
  return [
    (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t ** 2 * b[0],
    (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t ** 2 * b[1],
  ];
}

export function positionAt(board: Play, frame: number, id: string, fraction: number): Point | undefined {
  const curr = board.frames[frame];
  const next = board.frames[frame + 1];
  if (!curr) return undefined;
  const start = Object.hasOwn(curr.positions,id) ? curr.positions[id] : undefined;
  const arrow = curr.moves?.find(move => move.token === id);
  const end = (next && Object.hasOwn(next.positions,id) ? next.positions[id] : undefined) ?? arrow?.to ?? start;
  if (!start || !end || fraction <= 0) return start;
  return interpolate(start, end, Math.min(1, fraction), arrow?.via);
}

export const movesText: Record<Move['kind'], string> = {
  move: 'Desplazamiento', dribble: 'Bote', pass: 'Pase', shot: 'Tiro', screen: 'Bloqueo', cut: 'Corte',
};
