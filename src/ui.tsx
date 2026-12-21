import type {ReactNode} from 'react';
export type IconName='home'|'library'|'calendar'|'board'|'target'|'book'|'scout'|'chart'|'folder'|'search'|'sun'|'moon'|'ball'|'arrow'|'star'|'plus'|'menu'|'check'|'close';
const paths:Record<IconName,ReactNode>={
 home:<><path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/></>,
 library:<><path d="M4 5h16M4 12h16M4 19h16"/><path d="M7 3v4m9 3v4m-5 3v4"/></>,
 calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/></>,
 board:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16m-9-6h4v-4H3m18 4h-4v-4h4"/><circle cx="12" cy="12" r="3"/></>,
 target:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
 book:<><path d="M12 6c-3-3-7-3-9-2v15c3-1 6-1 9 2 3-3 6-3 9-2V4c-2-1-6-1-9 2zm0 0v15"/></>,
 scout:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5M8 11l2 2 3-4"/></>,
 chart:<><path d="M3 3v18h18M7 16l4-4 3 2 5-7"/></>,
 folder:<path d="M3 6h7l2 2h9v12H3z"/>,
 search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5"/></>,
 sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>,
 moon:<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"/>,
 ball:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18m-6-15a8.8 8.8 0 0 1 0 12m12-12a8.8 8.8 0 0 0 0 12"/></>,
 arrow:<path d="M4 12h15m-5-5 5 5-5 5"/>,
 star:<path d="m12 3 2.6 5.4 6 .8-4.3 4.3 1 6-5.3-2.8-5.3 2.8 1-6L3.4 9.2l6-.8z"/>,
 plus:<path d="M12 5v14M5 12h14"/>,
 menu:<path d="M4 6h16M4 12h16M4 18h16"/>,
 check:<path d="m4 12 5 5 11-11"/>,
 close:<path d="m5 5 14 14m0-14L5 19"/>,
};
export function Icon({name,size=21}:{name:IconName;size?:number}){return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;}
export function Header({kicker,title,description,actions}:{kicker:string;title:string;description?:string;actions?:ReactNode}){return <header className="page-head"><div><p className="eyebrow">{kicker}</p><h1>{title}</h1>{description&&<p className="muted">{description}</p>}</div>{actions&&<div className="row">{actions}</div>}</header>}
export function Empty({children}:{children:ReactNode}){return <div className="empty panel"><Icon name="ball" size={31}/><p>{children}</p></div>}
export function Pagination({page,pages,onPage}:{page:number;pages:number;onPage:(i:number)=>void}){return pages>1?<nav className="pager" aria-label="Páginas de resultados"><button disabled={page<=0} onClick={()=>onPage(page-1)}>← Anterior</button><span>{page+1} de {pages}</span><button disabled={page>=pages-1} onClick={()=>onPage(page+1)}>Siguiente →</button></nav>:null}
export function SearchField({value,onChange,label='Buscar'}:{value:string;onChange:(s:string)=>void;label?:string}){return <label className="searchfield"><Icon name="search"/><input type="search" aria-label={label} placeholder={label} value={value} onChange={e=>onChange(e.target.value)}/></label>}
