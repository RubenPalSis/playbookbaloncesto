import {ages,normalize,type Block,type Drill,type Session} from '../model';
type Unit={label:string;focus:string;read:string;game:string;groups:string[];themes:string};
const units:Unit[]=[
 {label:'Control con balón',focus:'Bote',read:'Técnica individual',game:'Toma de decisiones',groups:ages.slice(0,5),themes:
 `Mirada al frente|Acabar 8 de 10 recorridos leyendo una señal sin bajar la vista.
 Alturas del bote|Mantener 6 de 8 cambios entre bote bajo y de avance sin perder el control.
 Mano menos hábil|Completar 5 posesiones con al menos dos botes útiles con la mano menos hábil.
 Cambio frontal protegido|Ganar una línea de carrera en 6 de 10 salidas sin exponer el balón.
 Cambiar de ritmo|Superar una puerta ante ventaja neutra con una pausa y una aceleración.
 Bote de retirada|Recuperar espacio y una opción de pase en 4 de 6 presiones.
 Salir de la banda|Evitar quedar atrapado en la esquina en 4 de 6 posesiones.
 Freno sin pasos|Encadenar 8 paradas a dos tiempos y salidas legales.
 Mirar dos apoyos|Identificar el apoyo libre antes del segundo bote en 6 de 8 repeticiones.
 Bote con contacto de espacio|Conservar el carril de avance sin empujar en 5 de 8 acciones.`},
 {label:'Conectar por pase',focus:'Pase',read:'Toma de decisiones',game:'Ataque',groups:ages.slice(1,7),themes:
 `Pase que adelanta|Entregar 7 de 10 balones delante de una recepción en carrera.
 Pasar con pie de pivote|Resolver 6 de 8 presiones protegiendo el balón sin levantar el pie de pivote.
 Pasar fuera del alcance|Reconocer la mano de negación y usar el ángulo alternativo.
 Pase picado útil|Encontrar un hueco bajo la mano activa en 6 de 8 intentos.
 Pase al corte|Servir antes de que el cortador llegue a la zona de finalización.
 Pasar y reemplazar|Dejar de ocupar la línea de pase inmediatamente tras soltar el balón.
 Pase extra|Renunciar al tiro punteado cuando el compañero contiguo está libre.
 Saltar una línea|Cambiar el balón de lado sin que flote al alcance de la ayuda.
 Recepción orientada|Recibir leyendo aro y defensor antes que el balón llegue.
 Jugar sin bote|Crear una finalización en 4 de 6 posesiones con cortes y apoyos, sin bote.`},
 {label:'Construir el tiro',focus:'Tiro',read:'Técnica individual',game:'Toma de decisiones',groups:ages.slice(2),themes:
 `Equilibrio desde cerca|Lograr 8 salidas de 10 con base estable y caída en el mismo sitio.
 Pies listos al recibir|Entrar en fase de tiro sin recolocar los dos pies en 6 de 8 recepciones.
 Tiro tras parada corta|Detener la inercia antes de elevarse en 7 de 10 botes.
 Tiro y reubicación|Volver a ofrecer un ángulo de pase al perder visión del balón.
 Castigar el cierre largo|Elegir un bote y tiro solo cuando el defensor sobrepasa el apoyo.
 Del pase al tiro extra|Codificar tiro propio o pase extra en voz alta y revisar la lectura.
 Tirar desde esquina|Mantenerse dentro de banda y recuperar equilibrio tras llegar en carrera.
 Tiro después de bloqueo|Preparar los pies para el ángulo real de salida del bloqueo.
 Ritmo y punteo|Repetir una rutina de inicio simple antes de un tiro con oposición controlada.
 Calidad de tiro bajo marcador|Renunciar al tiro forzado en 5 de 8 posesiones con reloj.`},
 {label:'Finalizar con ventaja',focus:'Finalizaciones',read:'Técnica individual',game:'Toma de decisiones',groups:ages.slice(1),themes:
 `Dos lados del aro|Anotar o usar tablero en 6 de 10 acciones por ambos perfiles.
 Proteger con el cuerpo|Separar balón y defensor sin extender el brazo libre.
 Mano interior o exterior|Cambiar de mano de finalización según el lado de la persecución.
 Paso largo y corto|Ajustar el último apoyo sin saltar hacia quien defiende.
 Dos apoyos y pausa|Usar parada equilibrada o salida directa según la posición de ayuda.
 Paso lateral|Cambiar el eje de entrada antes de recoger el balón.
 Finalizar pasado|Aprovechar el otro lado del aro cuando se cierra el primer hueco.
 Atracción y descarga|Soltar al apoyo cuando la segunda defensa pisa la zona.
 Finalizar sin mirar al defensor|Elegir el punto de tablero sin perder conciencia de la ayuda.
 Primer paso y ventaja|Mantener una ventaja de hombro tras el primer bote.`},
 {label:'Atacar en equipo',focus:'Ataque',read:'Pase',game:'Toma de decisiones',groups:ages.slice(3),themes:
 `Espacios de cinco abiertos|Mantener esquinas y reemplazos visibles en cuatro posesiones seguidas.
 Cortar por la espalda|Usar puerta atrás solo cuando se niega de frente la línea de pase.
 Penetración y reemplazo|Ocupar el hueco que deja la ayuda sin acercarse al balón.
 Sellar después del cambio|Ofrecer ventana de pase sin agarrar al defensor.
 Leer la caída en bloqueo|Distinguir si el defensor del interior baja y decidir tiro o pase.
 Leer dos al balón|Liberar el pase corto antes del cierre del segundo defensor.
 Abrirse tras bloquear|Ir a espacio útil detrás del balón sin estorbar al manejador.
 Lado débil activo|Ocupar esquina o corte según el origen de la ayuda.
 Tocar poste alto contra zona|Crear un pase interior con visión simultánea de fondo y lado débil.
 Sobrecargar y cambiar|Cambiar de lado después de fijar a dos defensores, no antes.`},
 {label:'Defender juntos',focus:'Defensa',read:'Rebote',game:'Juegos competitivos',groups:ages.slice(3),themes:
 `Cerrar el centro|Forzar 6 de 8 primeros botes fuera del carril central sin falta.
 Cierre con freno|Llegar con pasos cortos para evitar dos penetraciones seguidas.
 Ayudar y volver|Mostrar ayuda solo el tiempo necesario sin regalar el pase extra.
 Reemplazo tras penetración|Gritar y cubrir el receptor más cercano cuando alguien ayuda.
 Hablar el bloqueo|Nombrar lado y cobertura antes del contacto, no después.
 Negar recepción interior|Orientar el cuerpo para proteger aro y no perder visión del pase.
 Atrapar sin falta|Cerrar salidas del pase sin abrazar ni golpear el balón.
 Defensa zonal y esquinas|No enviar dos jugadores a una esquina dejando libre el poste alto.
 Recuperar tras desventaja|Priorizar aro, balón y luego pares en ese orden.
 Defensa del saque|No perder de vista el cortador mientras se disputa el primer pase.`},
 {label:'Correr y reorganizar',focus:'Contraataque',read:'Transiciones',game:'Toma de decisiones',groups:ages.slice(2),themes:
 `Primera salida lateral|Sacar 6 de 8 rebotes a un apoyo que ya mira campo contrario.
 Carriles amplios|Conservar anchura hasta rebasar media pista.
 Dos contra uno|Provocar un paso del defensor antes de decidir.
 Tres contra dos|Usar un segundo pase si el defensor de fondo sale al balón.
 Tráiler útil|Llegar con el segundo interior cuando hay ventana y no con el reboteador parado.
 Bloqueo llegando|Coordinar al tráiler y al conductor sin retrasar una ventaja existente.
 Ventaja que se agota|Entrar en ataque organizado si el defensor recupera el centro.
 Repliegue del primero|Correr al aro antes de perseguir su emparejamiento.
 Balance después de esquina|Definir y respetar quién protege media pista tras cada tiro.
 Segunda oleada|Conservar una opción de lado débil al llegar las últimas dos jugadoras.`},
 {label:'Controlar el rebote',focus:'Rebote',read:'Defensa',game:'Contraataque',groups:ages.slice(2),themes:
 `Cerrar al tirador|Ver balón y luego localizar al tirador antes de saltar.
 Primer contacto legal|Ganar posición con el cuerpo, sin extender los brazos.
 Rebote largo|Cubrir la caída exterior del tiro lejano sin abandonar el aro.
 Rebote en lado débil|Cerrar a quien llega desde esquina, no solo al par inicial.
 Saltar y aterrizar|Recoger arriba y caer con equilibrio antes de pivotar.
 Proteger y dar salida|Evitar bote tras rebote si un apoyo ya está libre.
 Bloqueo colectivo en zona|Asignar persona en el tiro, no quedarse defendiendo un espacio vacío.
 Canjear pares tras ayuda|Cerrar al rival más peligroso aunque no sea el emparejamiento inicial.
 Atacar rebote ofensivo|Entrar por hueco exterior sin cruzar el balance.
 Mantener segunda posesión|Decidir entre tiro inmediato y salida si la zona está cerrada.`},
 {label:'Preparación en pista',focus:'Coordinación',read:'Preparación física',game:'Calentamientos',groups:ages,themes:
 `Frenar y aterrizar|Controlar la caída con alineación y espacio seguro alrededor.
 Ritmo reactivo|Cambiar de frecuencia ante una señal sin atropellar al compañero.
 Pie de apoyo|Distinguir apoyo estable antes de cambiar de dirección.
 Aceleraciones cortas|Mantener calidad de los primeros pasos con recuperación suficiente.
 Frenada lateral|Recuperar postura sin cruzar pies cuando la tarea lo pide.
 Cadera y hombros|Mantener visión al cambiar orientación del cuerpo.
 Equilibrio con balón|Completar recepciones seguras sin sacrificar la base.
 Desacelerar en transición|Llegar a posición ofensiva sin correr hacia otra persona.
 Técnica al volver de una pausa|Repetir a baja intensidad y elevar solo si se conserva el control.
 Coordinación mano-ojo|Recibir mientras se identifica una señal sencilla sin aumentar colisiones.`},
 {label:'Decidir con marcador',focus:'Toma de decisiones',read:'Juegos competitivos',game:'Ataque',groups:ages.slice(3),themes:
 `Jugar con un punto de ventaja|Cuidar la posesión sin rechazar una bandeja clara.
 Abajo de dos|Distinguir cuándo llevar el balón al aro antes de buscar un triple.
 A seis segundos de final|Tener una salida para pase negado y otra para ayuda temprana.
 Saque de banda presionado|Definir receptor de seguridad antes de intentar la primera opción.
 Saque de fondo sin tiro|Conservar la posesión ante una defensa que cambia todo.
 Jugar con bonus rival|Proteger el balón y atacar hueco sin asumir que habrá falta.
 Seleccionar tiro tras pausa|Llegar a tiro deseado mediante máximo dos ventajas encadenadas.
 Cambiar plan tras dos errores|Explicar una alternativa concreta en la siguiente interrupción.
 Leer el emparejamiento|Atacar la ventaja sin parar el balón para aislar por costumbre.
 Competir con reglas variables|Identificar qué deja abierto el nuevo criterio antes de acelerar.`},
];
// Lead drill assigned by objective; the other blocks are selected for the same age and ranked by thematic fit.
const lead=[
['bote-07','bote-09','bote-01','bote-04','bote-05','bote-03','bote-13','tecnica-04','bote-02','bote-10'],
['pase-04','pase-02','pase-05','pase-03','pase-07','ataque-06','pase-14','pase-09','pase-01','pase-10'],
['tiro-01','tiro-02','tiro-06','tiro-04','tiro-13','tiro-11','tiro-03','tiro-08','tiro-07','tiro-14'],
['final-01','final-11','final-08','final-04','final-05','final-06','final-03','pase-11','final-02','final-09'],
['transiciones-13','ataque-01','ataque-09','ataque-07','ataque-14','pase-06','tiro-12','ataque-10','ataque-08','ataque-05'],
['defensa-03','defensa-01','defensa-02','defensa-05','defensa-13','defensa-06','defensa-10','defensa-14','defensa-08','defensa-04'],
['contraataque-04','contraataque-01','contraataque-02','contraataque-03','contraataque-05','transiciones-08','transiciones-13','transiciones-01','transiciones-02','contraataque-08'],
['rebote-05','rebote-01','rebote-02','rebote-06','rebote-11','rebote-03','rebote-07','rebote-06','rebote-13','rebote-09'],
['c-physical-2','c-coord-11','c-coord-3','c-physical-5','c-physical-7','c-warm-7','c-coord-8','c-physical-1','c-physical-14','c-coord-12'],
['transiciones-14','c-decision-10','tiro-14','c-decision-11','c-competitive-12','c-decision-14','c-decision-4','c-competitive-13','c-decision-9','c-decision-13'],
];
function choose(drills:Drill[],category:string,group:string[],index:number,excluded:Set<string>,theme:string){
 const pool=drills.filter(d=>d.category===category&&!excluded.has(d.id)&&group.every(a=>d.ages.includes(a)));
 const terms=normalize(theme).split(/[^a-z]+/).filter(w=>w.length>=5).map(w=>w.slice(0,5));
 const ranked=pool.map((d,k)=>({d,rank:terms.filter(w=>normalize(d.title).includes(w)).length*4+
  terms.filter(w=>normalize(d.description).includes(w)).length+(pool.length-((k+index)%pool.length))/100})).sort((a,b)=>b.rank-a.rank);
 const chosen=ranked[0]?.d; if(chosen)excluded.add(chosen.id);
 return chosen;
}
export function buildSessions(drills:Drill[]):Session[]{
 if(!drills.length)return [];
 return units.flatMap((u,j)=>u.themes.trim().split('\n').map((line,i)=>{
  const [title,objective]=line.trim().split('|');
  const anchor=drills.find(d=>d.id===lead[j][i]);
  if(!anchor)throw new Error('Falta el ejercicio principal de '+title);
  const candidates=u.groups.filter(a=>anchor.ages.includes(a));
  const offset=i%Math.max(1,candidates.length-2);
  const group=candidates.slice(offset,offset+3);
  const times=[[12,18,18,20,16,6],[10,20,15,20,18,7],[14,16,18,18,18,6],[12,16,18,22,17,5]][(i+j)%4];
  const parts=[
   ['Calentamientos','Activación','Elevar la intensidad de forma gradual. Explica qué se va a observar: '+objective],
   [u.focus,'Fundamento','Pausa cada 3–4 minutos. Corrige una sola consigna y repite antes de añadir oposición.'],
   [u.read,'Lectura guiada','Introduce una respuesta alternativa. Antes de repetir, pregunta cuál fue la señal que cambió la decisión.'],
   [u.game,'Aplicación','Alterna quién defiende. Cuenta únicamente repeticiones que respeten el objetivo: '+objective],
   ['Juegos competitivos','Transferencia','Juega por tandas cortas. Da un punto extra si la acción objetivo crea una ventaja, sin eliminar la puntuación normal.'],
   ['','Vuelta a la calma y revisión','Baja el ritmo, da agua y anota cuántas repeticiones cumplieron el objetivo. Pide un ajuste concreto para el próximo día.'],
  ];
  const id='ses-'+(j+1)+'-'+(i+1);
  // Prefer the planned audience; narrow it only if no complete set fits.
  // Never claim an age if any exercise in the plan does not support it.
  const subsets=(labels:string[])=>Array.from({length:2**labels.length-1},(_,n)=>labels.filter((_,k)=>(n+1)&(1<<k))).sort((a,b)=>b.length-a.length);
  const audiences=[...subsets(group),...subsets(candidates).filter(a=>a.length<=3&&!a.every(age=>group.includes(age)))];
  for(const audience of audiences){
   const used=new Set<string>([anchor.id]);
   const blocks:Block[]=parts.map(([category,name,cue],k)=>{
    const d=k===1?anchor:category?choose(drills,category,audience,j*3+i*5+k**2,used,title+' '+objective):undefined;
    return {id:id+'-'+k,drill:d?.id,name:d?name+' · '+d.title:name,minutes:times[k],cue};
   });
   if(blocks.slice(0,5).every(b=>b.drill))return {id,title,ages:audience,category:u.label,objective,blocks};
  }
  throw new Error('No hay una categoría de edad compatible con todos los bloques de '+title);
 }));
}
