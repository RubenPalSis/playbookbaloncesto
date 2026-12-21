import { useEffect, useRef, useState } from 'react';
import type { Play } from '../model';
import { Court } from './Court';

export function Player({board}: {board: Play}) {
  const max = Math.max(0, board.frames.length - 1);
  const [cursor, setCursor] = useState(0);
  const cursorRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    cursorRef.current = 0;
    setCursor(0);
    setPlaying(false);
  }, [board]);

  useEffect(() => {
    if (!playing || !max) return;
    let raf = 0;
    let previous: number | undefined;
    function next(now: number) {
      const moved = previous === undefined ? 0 : (now - previous) * speed / 1250;
      previous = now;
      cursorRef.current = Math.min(max, cursorRef.current + moved);
      setCursor(cursorRef.current);
      if (cursorRef.current < max) raf = requestAnimationFrame(next);
      else setPlaying(false);
    }
    raf = requestAnimationFrame(next);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, max]);

  const seek = (value: number) => {
    setPlaying(false);
    cursorRef.current = Math.max(0, Math.min(max, value));
    setCursor(cursorRef.current);
  };

  const index = Math.floor(Math.min(cursor, max));
  return <section className="pb-player" aria-label="Reproductor de diagrama">
    <Court board={board} frame={index} progress={cursor - index} />
    {max > 0 && <div className="pb-player-controls">
      <button type="button" onClick={() => seek(Math.ceil(cursor) - 1)} disabled={cursor === 0} title="Paso anterior" aria-label="Paso anterior">⏮</button>
      <button type="button" onClick={() => {
        if (playing) setPlaying(false);
        else {
          if (cursor >= max) {cursorRef.current = 0; setCursor(0);}
          setPlaying(true);
        }
      }}>{playing ? 'Pausar' : 'Reproducir'}</button>
      <button type="button" onClick={() => seek(Math.floor(cursor) + 1)} disabled={cursor === max} title="Paso siguiente" aria-label="Paso siguiente">⏭</button>
      <input type="range" min="0" max={max} step="0.01" value={cursor} onChange={event => seek(Number(event.target.value))}
        aria-label="Posición en la animación" aria-valuetext={`Paso ${index + 1} de ${max + 1}`}/>
      <select aria-label="Velocidad de reproducción" value={speed} onChange={event => setSpeed(Number(event.target.value))}>
        <option value=".5">0,5×</option><option value="1">1×</option><option value="1.5">1,5×</option><option value="2">2×</option>
      </select>
    </div>}
    <div className="pb-caption"><span>Paso {index + 1} de {max + 1}</span> {board.frames[index]?.note}</div>
  </section>;
}
