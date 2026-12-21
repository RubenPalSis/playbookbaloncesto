function bitmap(source:SVGElement):Promise<{url:string;ratio:number}>{
 const clone=source.cloneNode(true) as SVGElement;
 clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
 const size=(clone.getAttribute('viewBox')??'0 0 100 94').split(/[ ,]+/).map(Number);
 const ratio=(size[3]||94)/(size[2]||100);
 const w=780,h=Math.round(w*ratio);
 clone.setAttribute('width',String(w));clone.setAttribute('height',String(h));
 const object=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
 return new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>{try{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas no disponible');ctx.drawImage(img,0,0,w,h);resolve({url:c.toDataURL('image/png'),ratio});}catch(e){reject(e)}finally{URL.revokeObjectURL(object)}};
  img.onerror=()=>{URL.revokeObjectURL(object);reject(Error('No se pudo renderizar el diagrama'))};img.src=object;
 });
}
export async function exportPdf(root:HTMLElement,title:string){
 const {jsPDF}=await import('jspdf');
 const doc=new jsPDF({unit:'mm',format:'a4',compress:true});
 const clean=(s:string)=>s.replace(/[→⇒]/g,'>').replace(/[•]/g,'-');
 let y=18;
 const page=()=>{doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(41,76,53);doc.text('PLAYBOOK BALONCESTO',15,12);doc.setTextColor(25,34,32);doc.setFont('helvetica','normal');};
 const next=()=>{doc.addPage();y=20;page()};
 page();
 for(const node of Array.from(root.querySelectorAll<HTMLElement>('[data-pdf]'))){
  const type=node.dataset.pdf;
  if(type==='court'){
   const svg=node.querySelector('svg');
   if(svg){const p=await bitmap(svg);const w=Math.min(104,88/p.ratio),h=w*p.ratio;if(y+h>277)next();doc.addImage(p.url,'PNG',15,y,w,h,undefined,'FAST');y+=h+6;}continue;
  }
  const size=type==='title'?21:type==='heading'?13:10.5, gap=type==='heading'?8:4;
  doc.setFontSize(size);doc.setFont('helvetica',type==='title'||type==='heading'?'bold':'normal');
  const lines=doc.splitTextToSize(clean(node.textContent??''),180) as string[];
  const lineHeight=size*0.43;
  if(y+lines.length*lineHeight+(type==='heading'?14:0)>276&&lines.length*lineHeight<240){
   next();doc.setFontSize(size);doc.setFont('helvetica',type==='title'||type==='heading'?'bold':'normal');
  }
  for(const s of lines){if(y+lineHeight>280){next();doc.setFontSize(size);doc.setFont('helvetica',type==='title'||type==='heading'?'bold':'normal');}doc.text(s,15,y+lineHeight);y+=lineHeight;}
  y+=gap;
 }
 const n=doc.getNumberOfPages(); for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(9);doc.text(i+' / '+n,195,289,{align:'right'});}
 doc.save((title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'playbook')+'.pdf');
}
