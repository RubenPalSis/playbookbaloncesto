import { describe, expect, it } from 'vitest';
import type { Play } from '../model';
import { clampPoint, interpolate, pathFrom, positionAt } from './geometry';

describe('Geometría de pizarra', () => {
  it('pasa exactamente por el punto intermedio que arrastra el entrenador', () => {
    expect(interpolate([10,55],[90,55],.5,[50,17])).toEqual([50,17]);
    expect(pathFrom([10,55],[90,55],[50,17])).toBe('M 10 55 Q 50 -21 90 55');
  });
  it('anima dos jugadores simultáneamente y alcanza el destino en el último fotograma', () => {
    const board: Play={
      court:'half',tokens:[{id:'a',kind:'attack',label:'1'},{id:'b',kind:'defense',label:'2'}],
      frames:[
        {note:'Corte desde el ala',positions:{a:[10,55],b:[71,43]},moves:[
          {token:'a',kind:'cut',to:[90,55],via:[50,17]},{token:'b',kind:'move',to:[75,29]},
        ]},
        {note:'Recepción',positions:{a:[90,55],b:[75,29]}},
      ],
    };
    expect(positionAt(board,0,'a',.5)).toEqual([50,17]);
    expect(positionAt(board,0,'b',.5)).toEqual([73,36]);
    expect(positionAt(board,0,'a',1)).toEqual(positionAt(board,1,'a',0));
    expect(positionAt(board,0,'no-existe',.5)).toBeUndefined();
  });
  it('mantiene fichas dentro de la pista seleccionada', () => {
    expect(clampPoint([-6,140],'half')).toEqual([2,92]);
    expect(clampPoint([105,140],'full')).toEqual([98,140]);
  });
});
