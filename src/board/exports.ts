import type { Play } from '../model';
import { heightOf, positionAt } from './geometry';

const SVG_NS = 'http://www.w3.org/2000/svg';
function copySvg(svg: SVGSVGElement, court: Play['court']) {
  const clean = svg.cloneNode(true) as SVGSVGElement;
  clean.querySelectorAll('[data-board-ui]').forEach(node => node.remove());
  clean.setAttribute('width', '1000');
  clean.setAttribute('height', String(heightOf(court) * 10));
  clean.removeAttribute('class');
  return clean;
}

function downloadSvg(svg: SVGSVGElement, title: string) {
  const safe = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._ -]/g, '').trim().slice(0, 100) || 'jugada';
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], {type:'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safe}.svg`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function exportDiagram(svg: SVGSVGElement, board: Play, title:string) {
  downloadSvg(copySvg(svg, board.court), title);
}

export function exportAnimation(svg: SVGSVGElement, board: Play, title: string, speed = 1, allFrames:SVGSVGElement[] = []) {
  const clean = copySvg(svg, board.court);
  clean.querySelector('[data-board-traces]')?.remove();
  const present = new Set(Array.from(clean.querySelectorAll<SVGGElement>('[data-board-token]'),piece=>piece.dataset.boardToken));
  for (const stage of allFrames) for (const piece of stage.querySelectorAll<SVGGElement>('[data-board-token]')) {
    if (present.has(piece.dataset.boardToken)) continue;
    const clone = piece.cloneNode(true) as SVGGElement;
    clone.querySelectorAll('[data-board-ui]').forEach(node=>node.remove());
    clean.append(clone);
    present.add(piece.dataset.boardToken);
  }
  const segments = Math.max(0, board.frames.length - 1);
  if (!segments) return downloadSvg(clean, title);
  const samples = 20;
  const duration = `${(1.25 * segments + .4) / speed}s`;
  const total = samples * segments;
  const times = Array.from({length:total + 1}, (_, i) => (i / (total * (1 + .4 / (1.25 * segments)))).toFixed(7));
  times.push('1');
  for (const piece of clean.querySelectorAll<SVGGElement>('[data-board-token]')) {
    const id = piece.dataset.boardToken!;
    const translate = document.createElementNS(SVG_NS, 'animateTransform');
    const values: string[] = [];
    const shown: string[] = [];
    let last = '0 0';
    for (let i = 0; i <= total; i++) {
      const cursor = i / samples;
      const frame = Math.floor(cursor);
      const p = positionAt(board, frame, id, cursor - frame);
      if (p) last = p.map(n => n.toFixed(3)).join(' ');
      values.push(last);
      shown.push(p ? 'visible' : 'hidden');
    }
    values.push(last);
    shown.push(shown[shown.length - 1]);
    translate.setAttribute('attributeName', 'transform');
    translate.setAttribute('type', 'translate');
    translate.setAttribute('values', values.join(';'));
    translate.setAttribute('keyTimes', times.join(';'));
    translate.setAttribute('dur', duration);
    translate.setAttribute('repeatCount', 'indefinite');
    const visibility = document.createElementNS(SVG_NS,'animate');
    visibility.setAttribute('attributeName','visibility');
    visibility.setAttribute('calcMode','discrete');
    visibility.setAttribute('values',shown.join(';'));
    visibility.setAttribute('keyTimes',times.join(';'));
    visibility.setAttribute('dur',duration);
    visibility.setAttribute('repeatCount','indefinite');
    piece.append(translate, visibility);
  }
  downloadSvg(clean, `${title} - animación`);
}

async function toPNG(svg: SVGSVGElement, court: Play['court']) {
  const clean = copySvg(svg, court);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clean)], {type:'image/svg+xml;charset=utf-8'}));
  try {
    const img = new Image();
    const loaded = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Diagrama no disponible'));
    });
    img.src = url;
    await loaded;
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = heightOf(court) * 10;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('El navegador no puede convertir el diagrama');
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {URL.revokeObjectURL(url);}
}

export async function exportPDF(frames: SVGSVGElement[], board: Play, title:string) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({orientation:'portrait', unit:'mm', format:'a4', compress:true});
  doc.setProperties({title, creator:'Playbook Baloncesto'});
  for (let i=0;i<frames.length;i++) {
    if (i) doc.addPage();
    doc.setTextColor('#292929');
    doc.setFont('helvetica','bold');
    doc.setFontSize(19);
    const heading: string[] = doc.splitTextToSize(title,180);
    doc.text(heading,15,19);
    const offset = (heading.length - 1) * 8;
    doc.setFontSize(12);
    doc.setTextColor('#944021');
    doc.text(`Paso ${i+1} de ${frames.length} · ${board.court === 'half' ? 'Media pista' : 'Pista completa'}`,15,31+offset);
    doc.setTextColor('#292929');
    doc.setFontSize(11);
    doc.setFont('helvetica','normal');
    const note: string[] = doc.splitTextToSize(board.frames[i]?.note || ' ',180);
    doc.text(note,15,39+offset);
    const ratio = heightOf(board.court) / 100;
    const w = board.court === 'half' ? 160 : 100;
    doc.addImage(await toPNG(frames[i],board.court),'PNG',(210-w)/2,45+offset+note.length*4,w,w*ratio,undefined,'FAST');
    doc.setFontSize(9);
    doc.text('PLAYBOOK BALONCESTO',15,282);
  }
  doc.save(`${title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').trim() || 'Jugada táctica'}.pdf`);
}
