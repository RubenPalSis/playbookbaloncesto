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
 const colors={ink:[24,38,31] as const, muted:[69,87,75] as const, lime:[214,247,101] as const};
 let y=26;
 const header=()=>{
  doc.setFillColor(...colors.ink);doc.rect(0,0,210,17,'F');
  doc.setFillColor(...colors.lime);doc.circle(16.5,8.5,2,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(255,255,255);doc.text('PLAYBOOK BALONCESTO',22,10);
  doc.setTextColor(...colors.ink);
 };
 const next=()=>{doc.addPage();header();y=26;};
 const lines=(value:string,size:number,bold:boolean,width:number)=>{
  doc.setFontSize(size);doc.setFont('helvetica',bold?'bold':'normal');return doc.splitTextToSize(clean(value),width) as string[];
 };
 function paragraph(value:string,size:number,bold:boolean,width:number,gap:number){
  const step=size*.42, rows=lines(value,size,bold,width);
  for(const row of rows){
   if(y+step>280){next();doc.setFontSize(size);doc.setFont('helvetica',bold?'bold':'normal');}
   y+=step;doc.text(row,15,y);
  }y+=gap;
 }
 type Part={title:string;text:string[];svg?:SVGElement};
 const introduction:{text:string;kind:string}[]=[],parts:Part[]=[];
 let part:Part|undefined;
 for(const node of Array.from(root.querySelectorAll<HTMLElement>('[data-pdf]'))){
  const kind=node.dataset.pdf??'text';const value=node.textContent?.trim()??'';
  if(kind==='heading'){part={title:value,text:[]};parts.push(part);}
  else if(kind==='court'&&part)part.svg=node.querySelector('svg')??undefined;
  else if(value){if(part)part.text.push(value);else introduction.push({text:value,kind});}
 }
 header();
 for(const x of introduction)paragraph(x.text,x.kind==='title'?23:11,x.kind==='title',180,x.kind==='title'?3:4);
 y+=5;
 for(const [index,b] of parts.entries()){
  const diagram=b.svg?await bitmap(b.svg):undefined;
  const w=diagram?Math.min(66,69/diagram.ratio):0;
  const h=diagram?w*diagram.ratio:0;
  const width=diagram?176-w-7:180;
  const textHeight=lines(b.title,13,true,width).length*5.46+4+
   b.text.reduce((a,t)=>a+lines(t,10.5,false,width).length*4.41+4,0);
  const height=Math.max(h,textHeight)+11;
  if((height<240&&y+height>281)||y+Math.max(25,h+6)>281)next();
  const top=y, startPage=doc.getNumberOfPages();
  doc.setDrawColor(217,227,218);doc.line(15,top-3,195,top-3);
  if(diagram)doc.addImage(diagram.url,'PNG',195-w,top+2,w,h,undefined,'FAST');
  paragraph(String(index+1).padStart(2,'0')+'  '+b.title,13,true,width,4);
  for(const t of b.text)paragraph(t,10.5,false,width,4);
  if(doc.getNumberOfPages()===startPage)y=Math.max(y,top+h+3);
  y+=8;
 }
 const n=doc.getNumberOfPages(); for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...colors.muted);doc.text(i+' / '+n,195,290,{align:'right'});}
 doc.save((title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'playbook')+'.pdf');
}
