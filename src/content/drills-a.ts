import type { Drill } from '../model';

type Pt = [number, number];
type Category = Drill['category'];
type LevelCode = 'I' | 'M' | 'A';
type Raw = [title:string, setup:string, objective:string, variant:string, progression:string, correction:string, initial:string, ...phases:[note:string, instructions:string][]];
const levels = { I: 'Iniciación', M: 'Intermedio', A: 'Avanzado' } as const;
const edades = ['Prebenjamín','Benjamín','Alevín','Infantil','Cadete','Junior','Sub-22','Sénior'];
const kinds = { m:'move', d:'dribble', p:'pass', s:'shot', c:'cut', k:'screen' } as const;
const attackIds = ['a','c','e','f','g'];
const defenseIds = ['x','y','z'];
const ballIds = ['b','h'];
const coord = (value:string):Pt => {
  const match = /^(\d+),(\d+)$/.exec(value);
  if (!match) throw new Error('Coordenadas inválidas: '+value);
  return [Number(match[1]), Number(match[2])];
};
function drill(category:Category,id:string,level:LevelCode,age:[number,number],minutes:number,players:[number,number],raw:Raw,court:Drill['board']['court']='half',extras:string[]=[]):Drill {
  const [title,description,objective,variant,progression,correction,initial,...phases] = raw;
  const tokens:Drill['board']['tokens'] = [];
  const first:Record<string,Pt> = {};
  for (const token of initial.split(' ')) {
    const id = token[0];
    const ai = attackIds.indexOf(id);
    const di = defenseIds.indexOf(id);
    const kind = ai>=0 ? 'attack' : di>=0 ? 'defense' : ballIds.includes(id) ? 'ball' : 'cone';
    if (first[id]) throw new Error('Ficha duplicada: '+id+' / '+title);
    tokens.push({id,kind,label:ai>=0?String(ai+1):di>=0?'D'+(di+1):kind==='ball'?'':'C'+(tokens.filter(t=>t.kind==='cone').length+1)});
    first[id] = coord(token.slice(1));
  }
  const frames:Drill['board']['frames'] = [{note:'Colocación inicial',positions:first}];
  for (const [note,instructions] of phases) {
    const current = frames[frames.length-1];
    const positions = {...current.positions};
    const moves:NonNullable<typeof current.moves> = [];
    for (const movement of instructions.split(' ').filter(Boolean)) {
      const [id,op,target,via] = movement.split(':');
      if (!positions[id] || !Object.hasOwn(kinds,op)) throw new Error('Movimiento inválido: '+movement+' / '+title);
      const to = coord(target);
      moves.push({token:id,to,kind:kinds[op as keyof typeof kinds],...(via?{via:coord(via)}:{})});
      positions[id] = to;
    }
    current.moves = moves;
    frames.push({note,positions});
  }
  const balls = tokens.filter(t=>t.kind==='ball').length;
  const cones = tokens.filter(t=>t.kind==='cone').length;
  const material = [...(balls?[balls===1?'1 balón por estación':balls+' balones por estación']:[]),...(cones?[cones===1?'1 cono por estación':cones+' conos por estación']:[]),...extras];
  return {id,title,category,level:levels[level],ages:edades.slice(age[0],age[1]+1),minutes,players,material,description,objectives:[objective],variants:[variant,progression],corrections:[correction],board:{court,tokens,frames}};
}

export const drillsA: Drill[] = [
drill('Bote','bote-01','I',[0,3],8,[1,10],[
'Semáforo en diagonal',
'Traza tres referencias en diagonal. Un jugador sale con balón por calle; verde significa avanzar, amarillo acortar el bote y rojo frenar sin recogerlo. Haz cinco pasadas de 15 segundos con 15 segundos de descanso.',
'Hacer cuatro paradas controladas sin perder el bote ni mirar el balón.',
'Los colores se muestran con tarjetas, sin aviso sonoro.',
'Combina rojo y verde seguidos para entrenar la primera aceleración.',
'Si se incorpora al frenar, pide cadera baja y un bote defensivo junto al pie.',
'a23,80 b27,80 o39,64 p55,47 q73,31',
['Verde: avanza al primer cono con bote cómodo.','a:d:36,66 b:d:40,66'],
['Amarillo: reduce longitud y ritmo de los botes al acercarte al segundo.','a:d:49,53 b:d:53,53'],
['Rojo: queda en base baja sin recoger el balón.',''],
['Verde: rechaza el segundo cono por fuera y acelera hasta pasar el tercero.','a:d:77,28:65,43 b:d:81,28:69,43']
], 'half', ['Tarjetas verde, amarilla y roja']),
drill('Bote','bote-02','I',[0,3],8,[2,12],[
'La puerta que aparece',
'Marca dos puertas descentradas. El compañero en el centro señala una cuando el portador entra en zona de decisión. Tras atravesarla con la mano exterior, entrega el balón al siguiente. Juega seis salidas por lado.',
'Ajustar ángulo y mano al estímulo en cinco de seis intentos.',
'El compañero debe mostrar la señal con los dedos mientras mantiene ambas manos altas.',
'El compañero da un paso tapando la puerta que no se puede usar.',
'Si cambia de mano después de entrar, adelanta la señal una zancada y orienta el pecho hacia la salida.',
'a51,84 b55,83 c52,50 o23,50 p33,50 q70,50 r80,50',
['Bota hacia el compañero sin mirar aún a ninguna puerta.','a:d:51,63 b:d:55,63'],
['La señal abre la izquierda: cambia y atraviesa el espacio entre C1 y C2.','a:d:28,46:36,63 b:d:24,46:32,61'],
['Conserva el balón en la mano exterior hasta alejarte de la puerta.','a:d:22,32 b:d:18,32']
]),
drill('Bote','bote-03','M',[2,7],10,[2,10],[
'Retirada al escapar de la banda',
'Coloca a un atacante a dos metros de la banda y a un defensor que prohíbe el avance. Se permiten dos botes de retirada y un máximo de dos de salida. Alterna lados cada cuatro repeticiones.',
'Salir hacia el centro sin pisar la banda ni dar la espalda al juego.',
'Usa una línea de conos como defensor para practicar sin oposición.',
'El defensor decide tapar el centro o la línea en lugar de anunciarlo.',
'Si el bote atrás cae entre los pies, desplázalo al exterior de la cadera y conserva una base ancha.',
'a16,48 b11,48 x19,35 o8,56 p39,60',
['D1 corta el camino por línea.','x:m:15,42'],
['Dos botes de retirada para abrir espacio frente al defensor.','a:d:22,64 b:d:17,64 x:m:19,53'],
['Cambia a la mano interior y ataca el centro por fuera del cono.','a:d:47,54:33,66 b:d:51,54:37,66']
]),
drill('Bote','bote-04','M',[2,7],10,[1,10],[
'Cambio bajo y tres pasos largos',
'Pon un cono frente al portador y otro como meta lateral adelantada. El cambio debe hacerse a una distancia que permita pasar rozando el primer cono sin tocarlo. Ajusta la mano exterior al lado elegido. Haz cuatro salidas por dirección.',
'Ganar velocidad en los tres primeros apoyos tras un cambio sin elevar el bote.',
'Ensaya primero a ritmo de trote y aumenta velocidad solo tras dos repeticiones consecutivas limpias.',
'Un compañero sustituye el primer cono y desplaza una pierna cuando llega el portador.',
'Si el bote se escapa hacia delante, haz el cambio más cerca del pie de salida.',
'a49,79 b54,78 o49,51 p26,29',
['Aproxima con la mano derecha y baja el centro de gravedad.','a:d:50,62 b:d:55,62'],
['Cruza delante del cuerpo y apoya hacia la izquierda.','a:d:43,54 b:d:38,54'],
['Separa del cono con tres apoyos largos en diagonal.','a:d:24,25 b:d:20,26']
]),
drill('Bote','bote-05','M',[2,7],11,[2,12],[
'Hesitación si te conceden medio metro',
'Inicia en 45 grados con D1 retrocediendo al mismo ritmo. Un bote alto y breve amenaza la parada; ataca si D1 carga el peso hacia delante. Si no cambia su base, mantén el bote y reinicia. Juega a cuatro ventajas por pareja.',
'Provocar un cambio de peso sin apoyar la mano debajo del balón.',
'Limita primero a D1 a retroceder y luego a recuperar.',
'Otorga dos puntos si el atacante rebasa la cadera con solo un bote de salida.',
'Si hay acompañamiento, empieza a velocidad moderada y mantén la mano encima o al lateral del balón.',
'a78,72 b82,71 x74,60',
['Aproximación al hombro exterior con bote derecho.','a:d:76,61 b:d:80,61 x:m:72,51'],
['Amenaza levantar el tiro; D1 carga su pie delantero.','x:m:75,54'],
['Bote largo hacia la línea y rebasa su cadera.','a:d:84,39:87,55 b:d:88,39:91,54 x:m:78,47']
]),
drill('Bote','bote-06','A',[4,7],12,[2,8],[
'Pausa lateral y ataque del pie alto',
'D1 empieza muy cerca y orientado en diagonal. El atacante crea separación lateral, aguanta medio tiempo sobre el bote y sale por el lado del pie adelantado si D1 se gira. Practica series de 25 segundos cambiando roles.',
'Encadenar desplazamiento lateral, lectura de pie alto y aceleración sin perder una postura útil.',
'Cambia la orientación inicial de D1 cada repetición, no el lado de salida por sistema.',
'D1 defiende en vivo desde el primer bote; el ataque tiene cuatro botes totales.',
'Si la pausa se convierte en bote alto y expuesto, colócalo junto al pie de apoyo y protege con el tronco.',
'a32,62 b28,62 x37,55 o17,60',
['Abre espacio con un bote lateral sin girar el tronco.','a:d:22,62 b:d:18,62 x:m:30,56'],
['D1 abre la cadera al intentar acompañar la pausa.','x:m:31,57'],
['Aprovecha la orientación para cruzar por delante y salir hacia el centro.','a:d:45,43:37,64 b:d:49,43:41,64 x:m:35,49']
]),
drill('Bote','bote-07','I',[0,4],7,[2,12],[
'Leer dedos en carrera',
'El portador recorre una calle desde el fondo hacia medio campo. El compañero muestra entre uno y cinco dedos en dos ventanas, sin hablar. Solo cuenta la pasada si el portador nombra ambas señales sin salir de la calle. Series de 20 segundos.',
'Levantar el campo visual y reconocer ambas señales manteniendo un bote regular.',
'Empieza con un número fijo y cambia únicamente en la segunda ventana.',
'Sustituye números por mano izquierda o derecha para obligar a cambiar de bote con la señal.',
'Si mira los dedos pero se va de la calle, reduce el avance antes de subir la dificultad de las señales.',
'a27,19 b23,20 c43,81 o18,40 p34,40 q18,62 r34,62',
['Primer número al entrar entre C1 y C2.','a:d:26,41 b:d:22,41'],
['Segundo número al cruzar el segundo par de conos.','a:d:27,63 b:d:23,63'],
['Di el número y termina la calle con control.','a:d:27,79 b:d:23,79']
]),

drill('Bote','bote-08','M',[3,7],10,[2,12],[
'Zigzag con perseguidor lateral',
'El defensor sigue a media zancada, sin adelantarse hasta el último cono. El portador cambia mano al cambiar de calle, no al llegar al cono. Repite cuatro secuencias desde cada perfil y deja libre la calle de vuelta.',
'Hacer tres cambios protegiendo el bote con el torso sin entorpecer al defensor con el brazo.',
'Empieza con el perseguidor solo en el último tramo.',
'En la tercera salida el perseguidor puede recuperar posición sin contacto.',
'Si el balón queda entre los dos cuerpos, cambia antes del cono y usa siempre la mano más alejada.',
'a25,86 b20,86 x31,88 o24,68 p47,50 q29,33',
['Primer cambio hacia el centro; D1 conserva media zancada de retraso.','a:d:42,62:27,71 b:d:46,62:31,71 x:m:39,72:31,76'],
['En la segunda referencia cambia al lado izquierdo.','a:d:32,43:47,54 b:d:28,43:43,54 x:m:41,50'],
['Supera el último cono hacia el centro, ya con D1 tratando de recuperar.','a:d:45,24:32,35 b:d:49,24:36,35 x:m:42,32']
]),
drill('Bote','bote-09','M',[2,7],8,[2,10],[
'Espejo con dos alturas',
'Dos jugadores con balón mirándose a dos metros. La líder bota bajo al moverse lateralmente y recupera a media altura al centro; su espejo replica en dirección opuesta en coordenadas de pista. Cambiad el liderazgo cada 20 segundos.',
'Coordinar cambio de altura y desplazamiento sin juntar los pies.',
'Practica primero con una sola mano y cambia al cambiar de turno.',
'Usa dos balones por jugadora; uno sigue bajo mientras el otro acompaña el paso lateral.',
'Si se cruzan los pies, acorta los desplazamientos y da la consigna de empujar con el pie contrario.',
'a38,69 b34,69 c62,69 h66,69',
['La líder se aparta con bote bajo; el espejo mantiene la separación.','a:d:27,69 b:d:23,69 c:d:73,69 h:d:77,69'],
['Vuelven a su punto con bote a media altura.','a:d:38,69 b:d:34,69 c:d:62,69 h:d:66,69'],
['La líder cambia la mano y amaga un paso diagonal; el espejo responde.','a:d:42,62 b:d:45,62 c:d:58,62 h:d:55,62']
]),
drill('Bote','bote-10','M',[2,7],9,[2,12],[
'Protección en el anillo',
'Forma un cuadrado de cuatro metros. D1 ocupa el interior e intenta tocar el balón sin agarrar, mientras el atacante recorre el perímetro. Vale cambiar el sentido, pero no acorralar ni empujar. Cambia roles cada 15 segundos.',
'Conservar el bote exterior al superar dos esquinas consecutivas.',
'Empieza con la defensa mostrando solamente una mano fija a la altura de la cintura.',
'Habilita una salida designada por el entrenador después de pasar dos esquinas.',
'Si usa el brazo libre para empujar, mantén el codo cerca del cuerpo y protege con la posición de hombros y cadera.',
'a38,70 b33,72 x50,61 o40,48 p60,48 q60,68 r40,68',
['Pasa la esquina baja sin soltar el bote exterior.','a:d:35,50 b:d:31,50 x:m:45,55'],
['Gira por la esquina alta con el cuerpo entre D1 y balón.','a:d:58,44:41,44 b:d:58,40:40,40 x:m:51,52'],
['Si D1 se anticipa, retrocede por el mismo lado sin recoger.','a:d:45,44 b:d:45,40 x:m:55,51']
]),
drill('Bote','bote-11','A',[4,7],12,[3,10],[
'Bote en serpiente detrás del bloqueo',
'Desde el ala, un bloqueador se coloca estable y D1 persigue por detrás. El portador usa el bloqueo y cruza al lado débil del carril antes de parar; no empieza el cruce hasta que D1 ha pasado al otro lado de la pantalla. Seis acciones y rotación.',
'Mantener al defensor detrás de la cadera mientras se gana el centro.',
'Sustituye el bloqueador por un cono y el defensor empieza con retraso pactado.',
'Un segundo defensor protege el aro y obliga a elegir el momento de la parada.',
'Si deja un hueco al pasar el bloqueo, acerca el hombro al bloqueador sin invadir su cilindro.',
'a79,61 b83,61 c62,53 x78,55',
['El bloqueador está colocado; el atacante lo usa hacia el codo.','a:d:55,56:66,58 b:d:51,56:64,60 x:m:69,59:75,60'],
['Cruza por el carril para colocar D1 detrás de la cadera.','a:d:46,41:48,53 b:d:42,41:44,53 x:m:53,52:63,54'],
['Mantén protección en bote vivo y queda equilibrado en el codo contrario.','a:d:42,37 b:d:38,37 x:m:49,45']
]),
drill('Bote','bote-12','M',[2,7],11,[3,15],[
'Carriles sin cruces',
'Tres jugadores salen del fondo. Solo el central lleva balón; los otros ocupan bandas y la calle central se estrecha al cruzar el medio. A la señal se cambia de banda sin que nadie atraviese la trayectoria del portador. Cuatro viajes con cada rol.',
'Avanzar con bote de carrera sin invadir un carril ya ocupado.',
'Antes de salir acuerda quién ajustará la calle al movimiento del portador.',
'Una defensora al centro obliga al portador a elegir qué carril ocupar después.',
'Si el balón queda atrás, impulsa el bote un paso por delante y cómoda distancia lateral.',
'a50,165 b54,165 c20,166 e80,166 o42,100 p58,100',
['Acelerad en paralelo, enviando el bote hacia delante.','a:d:51,115 b:d:55,111 c:m:20,112 e:m:80,112'],
['Tras el medio, el portador ocupa el pasillo izquierdo interior; su compañero permanece abierto.','a:d:38,72:45,94 b:d:42,68:49,90 c:m:15,70 e:m:83,70'],
['Desacelerad antes de la línea de tres sin juntar a los tres jugadores.','a:d:39,48 b:d:43,48 c:m:17,38 e:m:83,38']
], 'full'),
drill('Bote','bote-13','A',[4,7],12,[3,12],[
'Salir antes de que cierre el segundo',
'En medio campo D1 orienta al portador hacia la banda y D2 parte en ayuda a tres metros. El ataque gana si rebasa la ayuda por delante antes del cierre; si no hay hueco, puede regresar hacia centro. Usa calles separadas y rota cada tres intentos.',
'Reconocer cuándo la segunda defensora ya controla la salida y conservar la posesión.',
'D2 se activa únicamente al segundo bote para hacer visible el momento de decisión.',
'Añade una línea temporal: si el ataque frena, dispone de tres segundos para escapar hacia centro.',
'Si intenta pasar entre dos cuerpos juntos, exige un bote de retirada a campo abierto en vez de insistir.',
'a17,67 b13,67 x23,58 y28,41 o8,53',
['D1 empuja hacia banda; la ayuda inicia un paso al frente.','a:d:14,58 b:d:10,58 x:m:20,56 y:m:21,47'],
['Al cerrarse el hueco, retrocede sin recoger.','a:d:19,70 b:d:15,70 x:m:20,62 y:m:18,53'],
['Si la ayuda queda alta, acelera por el centro de vuelta.','a:d:44,55:32,71 b:d:48,55:36,71 x:m:35,59 y:m:23,57']
]),
drill('Bote','bote-14','I',[1,4],8,[2,10],[
'Caza la sombra',
'En una calle corta, cada pareja se orienta hacia el mismo fondo. La primera jugadora tiene balón; la sombra sale un paso tarde. El ataque acumula un punto si cruza la meta con la sombra detrás y mantiene el control al frenar. Cambios cada dos carreras.',
'Ajustar el bote de avance a la velocidad y terminar con control.',
'Usa la mano no dominante sin perseguidora al inicio.',
'La perseguidora elige al salir la calle izquierda o derecha; el ataque puede alejar su bote.',
'Si hay choque al llegar, coloca la frenada varios metros antes de la pared y separa los retornos.',
'a69,80 b73,79 x69,89 o56,34 p81,34',
['La portadora sale sin mirar por encima del hombro.','a:d:71,62 b:d:75,58 x:m:69,72'],
['La sombra acorta distancia; bota más hacia delante, cerca de la calle exterior.','a:d:75,40 b:d:79,37 x:m:73,49'],
['Cruza la meta y acorta el bote para frenar sin recogerlo.','a:d:76,28 b:d:79,28 x:m:73,34']
]),

drill('Pase','pase-01','I',[0,3],8,[2,14],[
'Pase a la mano que pide',
'Por parejas a tres metros, quien recibe enseña una mano a la altura del pecho y da un paso lateral. La otra persona entrega el balón al lado indicado. Cada pareja cuenta diez pases consecutivos cómodos, no solo completos.',
'Entregar ocho de diez balones a la altura y al lado solicitados.',
'Acerca la distancia a dos metros e identifica primero una sola mano.',
'Retrasa el gesto hasta que el emisor haya orientado pies y tronco, y pide que reajuste.',
'Si el balón llega al cuerpo en lugar de la mano, usa paso hacia el objetivo y termina con manos apuntando a la referencia.',
'a35,60 b39,60 c64,60',
['La receptora se desplaza y ofrece el lado que queda libre.','c:m:67,53'],
['Envía el balón a la mano por delante del hombro.','b:p:64,54'],
['Asegura y vuelve a equilibrar los pies antes de devolver.','b:m:64,53']
]),
drill('Pase','pase-02','I',[1,4],9,[3,15],[
'Triángulo con pivote de salida',
'Construye triángulos con cuatro metros entre vértices. Quien recibe mira al vértice vacío de balón antes de usar un pivote de frente. El pasador cambia de vértice tras la tercera entrega, sin cruzar la trayectoria del siguiente pase.',
'Mover tronco y balón hacia el receptor siguiente sin desplazar el pie de pivote.',
'Practica primero con marcas de pie y toda la secuencia sin pelota.',
'Añade una defensora quieta en el centro y puntúa pases que no pasen al alcance de sus manos.',
'Si gira sobre dos pies, pausa la recepción y nombra el pie que quedará fijado.',
'a50,78 b51,76 c77,51 e26,49',
['Pase de cabecera al vértice derecho.','b:p:74,52'],
['El receptor pivota y entrega al vértice contrario.','b:p:29,50'],
['El vértice izquierdo pivota para cerrar el triángulo.','b:p:50,75']
]),
drill('Pase','pase-03','M',[2,7],9,[3,12],[
'Picado al pie exterior del poste',
'Un atacante sella al defensor en poste medio. El pasador de alero no lanza hasta ver la mano del poste lejos de D1. Practicad cuatro pases por lado y rotad pasador, poste y defensor.',
'Meter cinco pases de seis que el poste controle con el defensor aún detrás.',
'Fija a D1 en media defensa y cambia quién ocupa el pie exterior.',
'Habilita defensa por delante: si D1 niega ese lado, el alero debe retener o invertir.',
'Si el balón sube a la cara del defensor tras botar, sitúa el bote más cerca del receptor y más lejos del pie de ayuda.',
'a82,56 b79,54 c59,34 x54,32',
['El poste gana el sello y extiende la mano exterior.','c:m:60,33 x:m:55,32'],
['Pasa abajo y afuera del defensor, con bote cerca del poste.','b:p:62,35:66,44'],
['El poste junta balón y estabiliza su base sin girar hacia el defensor.','b:m:61,34']
]),
drill('Pase','pase-04','I',[0,4],9,[2,14],[
'Entrega al paso siguiente',
'En parejas, el receptor corre en diagonal desde la banda hacia una puerta. El pasador envía el balón al lugar del siguiente apoyo, no a donde ve al compañero al comenzar el gesto. Seis carreras por lado, con retorno por fuera.',
'Recibir sin acortar la carrera en cuatro de seis intentos.',
'Aguarda a que el receptor marque el primer apoyo con voz para sincronizar.',
'Alterna carrera hacia delante y corte hacia atrás con una señal no anunciada.',
'Si el receptor recibe en la espalda, retrasa el inicio de su carrera o anticipa el destino del pase.',
'a24,66 b28,66 c72,78 o54,51 p68,45',
['El receptor comienza su diagonal.','c:c:65,64'],
['Entrega delante del receptor cuando aún faltan dos pasos a la puerta.','b:p:60,56 c:c:60,55'],
['Mantén la carrera tras la recepción al atravesar la puerta.','c:m:51,45 b:m:54,46']
]),
drill('Pase','pase-05','M',[2,7],10,[4,12],[
'Finta al carril vigilado',
'Coloca tres atacantes en triángulo exterior y un defensor flotando entre los receptores. El pasador amaga hacia un lado y solo entrega cuando el defensor ha comprometido un apoyo. Doce posesiones; suma un punto por pase sin desvío.',
'Desplazar un pie del defensor con la mirada y el balón antes de pasar a la mano libre.',
'Permite una sola finta y congela la posición defensiva tras el primer paso.',
'El defensor puede quedarse neutral: el pasador no está obligado a lanzar con la primera finta.',
'Si la finta tarda tanto que cierra las dos ventanas, reduce el recorrido del balón y usa primero la mirada.',
'a50,76 b51,73 c19,47 e79,47 x51,56',
['Mira al vértice izquierdo y amaga sin levantar el pie de pivote.','x:m:42,54'],
['D1 carga a la izquierda; entrega al receptor derecho.','b:p:76,48 e:m:79,46'],
['Recibe con base orientada a canasta, no hacia la banda.','b:m:76,45']
]),
drill('Pase','pase-06','A',[4,7],12,[4,12],[
'Pase al hueco de la continuación',
'Pide un bloqueo a 45 grados con D1 siguiendo y D2 a la altura de la pantalla. El jugador con balón retiene un bote adicional hasta separar las dos defensas y envía al rodador por el hueco. Entrena a ambos lados, seis intentos por perfil.',
'Encontrar el hueco antes de que D2 recupere, sin soltar el balón entre los pies de D1.',
'Empieza con D2 quieta; la línea de pase debe aparecer por decisión del portador.',
'D2 puede cambiar con D1 o retroceder: el pase solo puntúa si conserva ventaja.',
'Si el pase sale muy tarde, sincroniza el bote adicional con el primer paso del bloqueador hacia aro.',
'a80,62 b84,62 c65,53 x76,56 y61,48',
['Pantalla estable; el portador entra hacia el centro.','a:d:57,56:69,59 b:d:53,56:73,59 x:m:68,58 y:m:58,52'],
['El bloqueador abre hacia aro y busca el espacio entre defensores.','c:c:60,38 a:d:50,59 b:d:47,59 y:m:56,53 x:m:63,56'],
['Pase por debajo de las manos al lado libre de la continuación.','b:p:61,38:57,46 c:m:59,37']
]),
drill('Pase','pase-07','M',[2,7],11,[3,12],[
'Puerta atrás ante negación',
'D1 se adelanta para negar al alero. El alero enseña una recepción corta y planta el pie de arriba antes de cortar detrás. El jugador de cabecera espera a ver la mano abierta. Cinco ataques por cada lado.',
'Enviar el pase al paso del corte sin pasar por delante de D1.',
'Autoriza al defensor a negar solo con el brazo y no con todo el cuerpo.',
'D1 alterna negación y posición abierta: premiad tanto el corte como la recepción normal bien leída.',
'Si el corte se abre hacia la esquina, fija primero al defensor arriba y cambia el ángulo hacia el aro.',
'a50,73 b53,71 c79,47 x71,53',
['El alero finta recepción por fuera; la defensa la niega.','c:m:77,54 x:m:72,56'],
['Corte fuerte por la espalda y pase al llegar a la línea del codo.','c:c:63,38:79,44 x:m:71,48 b:p:62,37'],
['El receptor termina con el balón bajo control en el carril interior.','c:m:58,27 b:m:60,27']
]),

drill('Pase','pase-08','M',[3,7],10,[2,14],[
'Pase largo tras asegurar',
'El primer jugador simula capturar rebote y el segundo corre abierto por delante; no sale el pase hasta que se ha comprobado que la calle está libre. Practica envíos tensos de 10 a 14 metros. Cuatro recorridos cada uno, sin lanzar si hay gente cruzando.',
'Conectar con el corredor en carrera sin que gire atrás ni tenga que saltar.',
'Acorta la distancia y lanza a dos manos desde el pecho para fijar la recepción.',
'Pon un defensor en la calle central y obliga a pasar por la banda exterior.',
'Si el balón se eleva sin control, reduce la distancia y ajusta la pierna contraria a la mano de pase.',
'a51,161 b53,161 c79,145 o66,102 p91,102',
['Asegura y gira hacia fuera; el corredor se adelanta por su calle.','c:m:81,125 b:m:54,158'],
['Envía el balón al espacio exterior de la puerta, por delante del corredor.','b:p:85,102:81,130 c:m:82,104'],
['Recepción en carrera sin cambiar de calle.','c:m:81,85 b:m:85,84']
], 'full'),
drill('Pase','pase-09','A',[4,7],12,[4,12],[
'Pase saltando una línea',
'Tres atacantes abren el campo con un defensor de zona interior. Si D1 sube a la primera línea al mirar el alero al poste alto, el pasador salta esa línea al exterior contrario. Registra seis lecturas por lado.',
'Identificar la ventana de esquina contraria sin telegrafiar ni colgar el pase.',
'Reduce el ancho inicial para encontrar un pase firme, no bombeado.',
'Una segunda defensora de fondo alterna cerrar la esquina y proteger aro.',
'Si lanza desde encima de la cabeza sin ver a la receptora, orienta los pies al centro antes de decidir.',
'a78,54 b75,54 c49,45 e17,27 x58,43',
['El poste alto muestra manos y atrae a D1 arriba.','c:m:49,48 x:m:56,47'],
['El pase evita el poste alto y cruza al espacio de la esquina.','b:p:20,29 e:m:18,26'],
['La receptora engancha el balón con pies listos para continuar al aro.','b:m:21,26']
]),
drill('Pase','pase-10','M',[2,7],11,[4,12],[
'Inversión con reloj de un segundo',
'Tres exteriores y un defensor del lado fuerte. Tras tocar el ala, la pelota debe llegar al lado opuesto por la cabecera sin que ninguna receptora bote. No se cuenta una vuelta si recibe sin orientar los pies. Cambiad el sentido tras cinco inversiones.',
'Invertir con recepciones preparadas y dos pases antes de que D1 cruce el eje.',
'Quita el reloj hasta que los tres muestren manos útiles y miren antes de recibir.',
'La receptora final puede atacar un closeout en máximo dos botes.',
'Si la cabecera espera la pelota con el pecho hacia el primer pase, que ofrezca la mano interior y abra caderas antes del contacto.',
'a77,46 b74,47 c50,68 e21,46 x66,47',
['Desde el ala presionada, entrega a cabecera.','b:p:51,65 x:m:61,50'],
['La cabecera redirige sin bote hacia el ala abierta.','b:p:24,46 e:m:21,45 x:m:50,49'],
['Cierra la serie con recepción orientada al aro antes de que llegue la ayuda.','b:m:24,43 x:m:37,48']
]),
drill('Pase','pase-11','A',[4,7],13,[4,12],[
'Continuación corta y pase a esquina',
'El jugador que continúa se queda en tiro libre en lugar de ir directo al aro. Un defensor de lado débil debe elegir entre frenarlo o quedarse con la esquina. Seis lecturas por pareja de pasadores; registra si el tiro posterior sería liberado.',
'Pasar desde recepción de continuación corta cuando la ayuda se compromete, sin bajar el balón.',
'Alterna a D1 entre dos posiciones pactadas para hacer visible la lectura.',
'La esquina se levanta dos pasos si la línea de pase baja queda tapada.',
'Si el continuador mira siempre la esquina, que primero amenace aro para fijar la ayuda.',
'a79,59 b76,58 c55,47 e18,21 x42,34',
['Entrega a la continuación corta a la altura de tiro libre.','b:p:53,44 c:m:52,44'],
['D1 deja la esquina para salir al balón.','x:m:49,41'],
['La continuación atrae la ayuda y pasa a la esquina sin bote.','b:p:21,22 e:m:18,22']
]),
drill('Pase','pase-12','A',[3,7],12,[4,12],[
'Alto-bajo tras invertir',
'El balón cambia del ala al poste alto; el poste bajo espera hasta que su defensor gire la cabeza para ganar espacio entre D1 y aro. Practica cinco recepciones claras por lado sin contacto excesivo.',
'Coordinar el sello con la inversión y evitar pasar antes de que el poste bajo ofrezca blanco.',
'Usa una referencia estática para la posición de D1 y ensaya el tiempo del sello.',
'D1 defiende por delante después del primer pase y el alto decide si retener.',
'Si el poste alto envía un globo débil, pide una ventana de manos visible y descarta el pase cuando no exista.',
'a80,55 b77,54 c50,44 e37,24 x41,27',
['Recibe el poste alto orientado a ambos lados.','b:p:51,44'],
['El poste bajo gana un paso hacia el aro mientras D1 mira al alto.','e:c:42,20 x:m:43,27'],
['Entrega por el lado liberado al poste que pide el balón.','b:p:41,19']
]),
drill('Pase','pase-13','A',[4,7],14,[5,12],[
'Triángulo para salir del dos contra uno',
'Dos defensores cierran al jugador con balón en banda. Un compañero retrocede en diagonal para ser pase de seguridad y otro aparece en el centro por detrás de la segunda defensa. Da 4 segundos para salir; cinco repeticiones por posición.',
'Usar al receptor de seguridad o al del centro antes de que el trap cierre los dos ángulos.',
'Los dos defensores se paran cuando el balón llega a banda; laterales y apoyos ensayan su ubicación.',
'D2 puede amagar el trap y volver al centro; el receptor de seguridad se comunica y no se esconde en línea.',
'Si el receptor de seguridad queda alineado con el balón y un defensor, crea un ángulo de unos 45 grados hacia el centro.',
'a12,122 b15,122 c28,145 e39,108 x18,116 y24,119',
['La defensa cierra y los apoyos dibujan dos diagonales, no una fila.','x:m:15,118 y:m:19,123 c:m:29,138 e:c:43,111'],
['Pasa atrás al apoyo cuando D2 niega el centro.','b:p:26,136 y:m:24,127'],
['Desde el apoyo, usa la nueva ventana al centro sin devolver al trap.','b:p:40,112 e:m:43,110 x:m:22,117']
], 'full'),
drill('Pase','pase-14','M',[3,7],13,[5,15],[
'Un pase más en ventaja 3×2',
'Tres atacantes contra dos defensores. Busca una recepción con ventaja al lado opuesto de la primera ayuda. No cuentan más pases de los necesarios y está permitido finalizar si nadie protege aro. Juega ocho ataques antes de rotar.',
'Mover al último defensor una vez y entregar al atacante al que no puede recuperar.',
'Empieza con el defensor del balón fijo y solo permite reaccionar al de fondo.',
'Da dos puntos por elegir entre bandeja clara y pase extra sin acumular botes.',
'Si todos cortan al aro, fija un atacante abierto al lado débil hasta la segunda acción.',
'a49,73 b51,71 c81,48 e20,31 x57,55 y46,31',
['La base entrega al lado derecho; D1 sale a balón.','b:p:78,47 x:m:68,49'],
['La jugadora amenaza línea y obliga a la segunda defensora a ayudar.','c:d:75,32 b:d:78,32 y:m:60,29'],
['Pase extra al lado débil que mantuvo amplitud.','b:p:23,30 e:m:20,28']
]),

drill('Tiro','tiro-01','I',[0,4],7,[1,10],[
'La misma salida a tres pasos',
'Empieza a un paso de la canasta y alterna tres posiciones cercanas. Practica con mano de apoyo relajada y termina con dedos hacia el aro. Solo sube un paso la distancia tras cinco tiros con la misma salida, entren o no.',
'Repetir la salida y el equilibrio en cinco tiros seguidos sin empujar con la mano auxiliar.',
'Quita la mano auxiliar a corta distancia para identificar qué mano impulsa.',
'Añade una recepción breve desde debajo del aro antes de tirar.',
'Si el balón sale con giro lateral, reduce la distancia y comprueba que la mano auxiliar no empuja al final.',
'a43,19 b45,18 o40,18 p49,24 q58,19',
['Estabiliza los pies en el primer ángulo, con balón delante.','b:m:44,17'],
['Extiende sin inclinarte y acaba los dedos hacia el aro.','b:s:50,10'],
['Tras recoger, pasa a la segunda referencia y reconstruye la base.','a:m:49,24 b:m:51,23']
]),
drill('Tiro','tiro-02','I',[1,5],9,[2,12],[
'Parada a dos tiempos desde diagonal',
'El tirador corta desde el ala a media distancia para recibir en movimiento y parar con dos apoyos. El pasador espera a ver la mano adelantada. Realizad dos tandas de seis, alternando la diagonal de entrada.',
'Absorber inercia antes de elevarse, con caída dentro de la propia base.',
'Practica primero la secuencia de pies sin balón en las mismas marcas.',
'Cambia desde qué banda se recibe y mantén el mismo ángulo final al aro.',
'Si la segunda pisada abre demasiado y desvía el tiro, marca el hueco de ambos apoyos con dos tiras de cinta.',
'a78,63 c47,76 b49,74 o64,43',
['Corta en diagonal y muestra manos antes de llegar al cono.','a:c:69,52'],
['El pase llega al primer apoyo; el segundo completa la orientación.','a:m:63,43 b:p:65,42'],
['Eleva y cae equilibrado, sin seguir viajando hacia el centro.','b:s:50,10']
], 'half', ['Cinta de pista']),
drill('Tiro','tiro-03','M',[2,7],9,[2,12],[
'Esquina con espacio para los pies',
'Marca una línea segura entre esquina y banda. El tirador parte un par de pasos dentro, se abre y recibe desde el codo. Practica cinco recepciones desde cada perfil, sin caer hacia la banda. En minibasket acerca el punto de tiro.',
'Recibir y aterrizar dentro del campo en cinco intentos de cada lado.',
'Mueve la referencia hacia media distancia para trabajar los apoyos antes del alcance.',
'Añade una defensora que llega tarde desde la pintura para que el tirador valore si realmente tiene tiempo.',
'Si mira los pies al recibir, memoriza la referencia durante la salida y presenta manos antes de entrar.',
'a70,27 c59,43 b61,42 o87,21 p93,21',
['Salida corta hacia la esquina sin pisar el margen de seguridad.','a:c:86,21'],
['Pase del codo y recepción con los pies dentro.','b:p:84,20'],
['Tira o conserva según la ventaja; el ejemplo muestra tiro equilibrado.','b:s:50,10']
]),
drill('Tiro','tiro-04','M',[2,7],10,[2,12],[
'Después de pasar, abre una ventana',
'Desde el ala, pasa a cabecera y cambia de posición siguiendo el arco hacia esquina. El pasador devuelve solo después de que el tirador reaparezca fuera de la sombra de la ayuda. Haz cinco tiros por lado y luego cambia roles.',
'Preparar el tiro tras reubicación sin esperar en el mismo sitio del pase.',
'Ensaya con un cono como referencia visual de la línea cerrada.',
'La devolución puede llegar en un punto intermedio si la defensa pierde contacto antes.',
'Si el tirador corta hacia el balón y junta a dos atacantes, desplázate hacia el hueco contrario al pase inicial.',
'a76,53 b73,53 c49,68 o70,40',
['Pasa hacia cabecera.','b:p:51,66'],
['Deslízate hacia la esquina por fuera de C1.','a:c:84,25:83,43'],
['Devuelve a la ventana que acaba de abrirse.','b:p:82,25'],
['Tira en cuanto se estabilicen ambos apoyos.','b:s:50,10']
]),
drill('Tiro','tiro-05','M',[3,7],11,[3,12],[
'Subida desde esquina débil',
'Sobre penetración por banda del lado derecho, la jugadora de esquina izquierda sube hasta la prolongación del tiro libre. Se evita una devolución por la misma línea del balón y se crea una diagonal. El tercer jugador ayuda sin robar durante la primera serie.',
'Sincronizar la subida con el segundo bote y llegar orientada a canasta.',
'Comienza con la defensora quieta en ayuda y usa la línea de tiro libre como referencia.',
'La defensora puede salir a la subida; en ese caso el tirador debe abortar si no está libre.',
'Si sube antes de que arranque la penetración, espera a que el hombro del portador rebase la prolongación del codo.',
'a78,50 b82,50 c18,22 x52,28',
['Penetración de banda; la tiradora aún mantiene esquina.','a:d:79,37 b:d:83,37 x:m:56,26'],
['Sube al ala débil cuando la ayuda ya mira el balón.','c:c:21,45 x:m:59,28 a:d:75,28 b:d:79,28'],
['Pase diagonal al hombro exterior.','b:p:24,45'],
['Tiro si D1 no puede recuperar a tiempo.','b:s:50,10 x:m:39,36']
]),
drill('Tiro','tiro-06','M',[2,7],10,[1,12],[
'Bote fuerte y parada en el codo',
'Desde cabecera, ataca un hombro del cono central con un bote fuerte. Coloca los dos apoyos en el codo sin saltar hacia delante; tira a media distancia. Tres tandas de cuatro salidas por perfil, cada una desde reposo.',
'Realizar una parada estable sin añadir un bote pequeño de ajuste.',
'Ajusta la distancia al cono para poder llegar con un solo bote sin alargar demasiado la zancada.',
'Sustituye el cono por una defensa que cede o cierra la parada.',
'Si el último bote se queda alto, bájalo antes de colocar el primer apoyo para recoger cerca del cuerpo.',
'a52,77 b56,77 o52,60 p65,44',
['Ataca al hombro exterior con un solo bote.','a:d:62,50:62,62 b:d:67,51:67,63'],
['Recoge en el codo y termina la frenada antes de saltar.','a:m:64,44 b:m:65,42'],
['Tira vertical y cae sobre las huellas de la parada.','b:s:50,10']
]),
drill('Tiro','tiro-07','A',[4,7],12,[2,12],[
'Un metro lateral contra punteo',
'D1 parte en la pintura y cierra con la mano arriba. Si ocupa la vertical del tiro, el atacante crea un pequeño ángulo lateral con un bote y lanza equilibrado; si llega tarde, tira sin bote. Ocho lecturas por pareja, sin contacto en el aterrizaje.',
'Crear una línea de tiro nueva en un solo bote sin perder control de la caída.',
'Empieza con el defensor marcando una línea pero sin acercar la mano al balón.',
'Alterna cierres por izquierda y derecha; no predetermines la dirección lateral.',
'Si salta de lado para evitar la defensa, fuerza una parada estable antes de elevarse y acorta el bote.',
'a75,40 b72,40 x61,33',
['La defensa llega al eje de tiro y lo ocupa.','x:m:71,38'],
['Un único bote lateral para ganar un ángulo limpio.','a:d:85,43 b:d:88,43 x:m:75,40'],
['Vuelve a orientar el cuerpo y lanza sin desplazamiento lateral.','b:s:50,10']
]),

drill('Tiro','tiro-08','A',[4,7],13,[4,12],[
'Rizo al codo si persiguen',
'Pon una pantalla descendente y un defensor que empieza detrás del tirador. Si la defensa persigue, el tirador roza el hombro del bloqueador y riza hacia el codo para recibir. Cinco repeticiones por lectura antes de alternarlas.',
'Rizar sin empujar a D1 ni abrir la trayectoria que le permite recuperar.',
'Marca la recepción en el codo con cinta hasta poder entrar y frenar con los pies preparados.',
'Permite a D1 pasar por delante; responde abriéndote por fuera en lugar de automatizar el rizo.',
'Si recibe mirando al pasador, gira primero la cadera al aro antes de completar la parada.',
'a79,23 c71,34 e46,66 b48,64 x82,27',
['Pantalla estable; el tirador sube pegado al hombro exterior.','a:c:75,39:78,33 x:m:81,37'],
['Riza porque D1 va por detrás y presenta manos en el codo.','a:c:62,43:73,44 b:p:64,43 x:m:75,43'],
['Frena y tira cuando la defensa sigue por detrás.','b:s:50,10']
]),
drill('Tiro','tiro-09','M',[3,7],12,[3,12],[
'Tirador de segunda ola',
'El jugador con balón cruza media pista por un lateral y la primera ala corre hacia la esquina contraria. La tercera jugadora llega por detrás al centro para recibir sin invadir el carril del balón. Ensaya seis transiciones, alternando banda.',
'Llegar como segunda ola con pies orientados y distancia acorde al alcance del tirador.',
'Marca una parada un metro dentro del arco si el triple altera la mecánica.',
'Añade una defensora que elige entre proteger aro y puntear a la segunda ola.',
'Si la segunda ola adelanta al balón y congestiona, sal medio tiempo más tarde y conserva una calle central.',
'a78,108 b82,105 c22,94 e51,135',
['El balón progresa por fuera y la primera ala pasa por delante.','a:d:79,58 b:d:83,56 c:m:18,28 e:m:51,80'],
['El tirador llega solo a frontal y presenta manos frenando.','e:m:51,58 b:p:54,57'],
['Lanzamiento en ritmo tras la recepción de llegada.','b:s:50,10']
], 'full'),
drill('Tiro','tiro-10','M',[3,7],11,[3,12],[
'Deslizarse al fondo con la penetración',
'El portador va hacia línea de fondo desde el ala derecha. En el lado débil el tirador pasa de ala a esquina al mismo tiempo, sin llegar por detrás del tablero. Tercer jugador simula la ayuda. Haz seis pases con tiro y cambia lado.',
'Mostrar blanco en esquina sin pisar línea ni tapar el pase detrás del tablero.',
'Coloca una referencia más alta para jugadores sin alcance de triple.',
'El defensor puede quedarse en esquina: el portador deberá finalizar o conservar la pelota.',
'Si tirador y balón llegan al fondo a destiempo, desplázate cuando la penetradora rebase al defensor, no al empezar.',
'a80,50 b84,50 c19,43 x52,28',
['La portadora penetra por línea y D1 va a proteger el aro.','a:d:80,22 b:d:84,22 x:m:61,20'],
['La receptora busca esquina visible al balón, sin colocarse tras el tablero.','c:c:16,22'],
['Pase exterior lejos de las manos de ayuda.','b:p:19,22'],
['Recepción y tiro antes de que D1 recupere.','b:s:50,10 x:m:34,22']
]),
drill('Tiro','tiro-11','M',[2,7],10,[4,12],[
'Amenaza de tiro y pase extra',
'Tres exteriores reciben en cadena. La defensa sale al primer tirador desde la pintura; este hace una amenaza breve y entrega a la última jugadora, que mantiene distancia para no invitar a la recuperación. Seis acciones por lado.',
'Reconocer una defensa ya encima y crear un tiro mejor mediante un pase adicional.',
'Trabaja sin defensa y sincroniza manos, pies y dirección de recepción.',
'La defensa puede amagar salir y recuperar al último receptor: autoriza el tiro inicial si queda realmente libre.',
'Si el último recibe muy cerca del primero, marca al menos tres metros de separación funcional.',
'a51,68 b53,66 c72,50 e87,24 x56,35',
['La cabecera pasa a ala y D1 sale con decisión.','b:p:73,50 x:m:66,44'],
['La jugadora de ala amenaza y sirve el pase extra a esquina.','b:p:84,25 e:m:86,24 x:m:70,49'],
['Tiro liberado desde la esquina.','b:s:50,10']
]),
drill('Tiro','tiro-12','A',[4,7],13,[4,12],[
'Apertura de la bloqueadora',
'La portadora usa una pantalla hacia centro. Si su defensa queda por detrás y la defensora de la bloqueadora salta a contener, la bloqueadora se abre a un punto de tiro visible desde el balón. Busca seis recepciones preparadas por lado.',
'Abrirse sin perder la ventana de pase y frenar antes de pedir el balón.',
'Empieza a media distancia con la defensora de la bloqueadora parada en contención.',
'La defensora puede recuperar pronto: cambia el lanzamiento por penetración o inversión si la ventaja acaba.',
'Si la bloqueadora pisa hacia el mismo carril de la portadora, retoma la amplitud por detrás de la línea original.',
'a77,58 b81,58 c63,51 x75,51 y61,48',
['Pantalla en 45 grados; la portadora la usa hacia el centro.','a:d:53,56:65,59 b:d:49,56:64,61 x:m:66,58 y:m:56,52'],
['La bloqueadora se abre a media distancia del lado inicial.','c:m:79,43:73,49'],
['Pase atrás hacia la apertura cuando la defensora sigue conteniendo.','b:p:77,43'],
['Lanza desde una base estable; si hay alcance, trasladad la acción más allá del arco.','b:s:50,10 y:m:69,46']
]),
drill('Tiro','tiro-13','A',[3,7],12,[3,12],[
'Tiro o parada ante llegada tardía',
'El pasador de cabecera sirve al ala; la defensora sale desde pintura al escuchar el pase. Puede salir con mano alta y quedarse a un metro o llegar a la línea del tiro. La atacante debe decidir antes de elevarse. Diez repeticiones y rotación.',
'Diferenciar tiro cómodo, amago y salida sin iniciar un salto hacia el defensor.',
'Anuncia de antemano la distancia de cierre en las dos primeras pasadas.',
'La salida tras amago tiene un solo bote y acaba en tiro equilibrado.',
'Si decide con el balón aún lejos, espera hasta ver el último apoyo defensivo sin perder la preparación de pies.',
'a80,50 c49,69 b51,66 x59,34',
['Sale el pase y D1 inicia la carrera de cierre.','b:p:77,49 x:m:68,41'],
['En este cierre corto, el atacante conserva el espacio que necesita.','x:m:71,43'],
['Lanza vertical; D1 puntea sin invadir la caída.','b:s:50,10 x:m:73,44']
]),
drill('Tiro','tiro-14','A',[4,7],12,[3,12],[
'El tiro que cabe en cuatro segundos',
'Simula cuatro segundos de posesión desde saque de banda. Una jugadora se desmarca a cabecera y otra saca. D1 decide negar el primer pase o concederlo; en el ejemplo la recepción es limpia. Haz ocho repeticiones con reloj o cuenta audible.',
'Conseguir un lanzamiento legal y equilibrado antes de la señal en seis de ocho intentos.',
'Da seis segundos para aprender a orientar la recepción sin precipitarse.',
'Si se niega cabecera, acordad una opción corta desde la misma colocación en vez de contar una pérdida automáticamente.',
'Si espera a controlar para buscar el aro, prepara el giro antes de recibir y mantén una opción de pase visible a la sacadora.',
'a99,61 b100,60 c63,49 x66,54',
['El tirador cambia ritmo y sale hacia cabecera.','c:c:54,64:59,58 x:m:61,56'],
['Pase y orientación simultánea; se inicia la cuenta al tocar.','b:p:56,62 x:m:59,59'],
['Lanza antes de la señal manteniendo el cilindro de caída.','b:s:50,10']
], 'half', ['Cronómetro']),

drill('Finalizaciones','final-01','I',[0,4],8,[1,12],[
'La esquina alta del cuadrado',
'Parte a un paso de la zona de despegue, con un cono a 45 grados de la canasta. Ensaya desde posición controlada el apoyo y la extensión hacia la esquina superior cercana del tablero. Haz seis intentos por lado sin cruzar por debajo de otro tirador.',
'Encontrar el punto alto del tablero y aterrizar equilibrado cuatro veces seguidas.',
'Acerca el cono para lanzar sin tener que empujar el balón por falta de fuerza.',
'Añade un bote corto y conserva la misma referencia del tablero.',
'Si el balón golpea el centro del tablero con demasiada fuerza, suelta alto y deja que los dedos guíen el contacto.',
'a69,35 b71,35 o63,26',
['Desde el cono llega en diagonal a la primera huella.','a:m:63,27 b:m:65,27'],
['Despega fuera del eje del aro y extiende la mano exterior.','a:m:56,18 b:m:58,16'],
['Toca arriba en el tablero y deja caer la pelota al aro.','b:s:50,10']
]),
drill('Finalizaciones','final-02','I',[1,5],9,[1,12],[
'La izquierda contra la referencia alta',
'En el lado de la mano no dominante, comienza desde parado a un metro. Utiliza el punto alto de referencia del tablero sin cambiar el balón a la mano dominante. Tandas de cuatro aciertos por estación, con opción de reducir distancia.',
'Terminar con la mano no dominante y proteger el balón cerca del hombro sin cruzarlo delante del pecho.',
'Comienza sin desplazamiento: balón y hombro del lado débil forman una línea.',
'Un compañero se queda estirado en el centro de la zona sin saltar y obliga a acabar más alto.',
'Si el brazo débil se abre por fatiga, baja el ritmo y reduce distancia; no alargues la serie cambiando de mano.',
'a36,30 b32,29 o32,24',
['Avanza por fuera del eje sin llevar el balón delante del torso.','a:m:38,23 b:m:34,23'],
['Sube el balón por el lado débil y extiende al tablero.','a:m:41,18 b:m:39,15'],
['Suelta suave desde arriba y aterriza en tu calle.','b:s:50,10']
]),
drill('Finalizaciones','final-03','M',[2,7],10,[2,12],[
'Bajo el aro hacia el otro lado',
'Empieza desde línea de fondo con una defensora al lado cercano. La atacante pasa por delante del tablero sin cruzar bajo el punto de caída y finaliza del lado opuesto, usando el aro para separar la defensa. Repite a ambos lados seis veces.',
'Usar el lado opuesto del tablero con mano exterior y sin saltar hacia postes o pared.',
'Ensaya sin defensora y con la recogida ya hecha antes del último apoyo.',
'D1 persigue sin saltar al comienzo y después puede puntear desde su propio espacio.',
'Si se retuerce para tirar con la misma mano, gira la cabeza hacia el lado de salida antes de extender.',
'a77,19 b79,20 x64,19',
['Ataque por fondo; D1 protege el lado cercano.','a:d:64,16 b:d:66,17 x:m:59,18'],
['Cruza por el frente del aro y prepara la finalización con la mano exterior del otro lado.','a:c:42,18:53,20 b:m:40,16:51,18'],
['Acaba en el otro lado sin volver el hombro hacia la defensora.','b:s:50,10']
]),
drill('Finalizaciones','final-04','M',[2,7],10,[2,12],[
'Flotadora antes del protector',
'D1 se coloca cerca del aro y no sale más allá de la primera marca. El atacante entra desde el centro y lanza entre cuatro y seis metros, antes de llegar al cuerpo de D1. Alterna una y dos piernas de despegue dentro de series cortas.',
'Elevar una pelota suave desde el carril central sin chocar ni cambiar el punto de salida en el aire.',
'Acerca la salida al aro si la jugadora no puede lograr arco suave con su fuerza actual.',
'D1 decide salir alto o quedarse bajo; si sale alto, permite otra finalización apropiada.',
'Si el gesto se convierte en un lanzamiento recto, practica un recorrido corto de muñeca con intención de elevar antes de avanzar.',
'a49,67 b53,67 x50,20 o50,39',
['Entrada central controlada con pelota fuera de los pies.','a:d:51,46 b:d:55,46'],
['Recoge antes de C1 al ver a D1 profundo.','a:m:52,39 b:m:54,37'],
['Suelta en parábola sobre D1 sin entrar en su espacio.','b:s:50,10']
]),
drill('Finalizaciones','final-05','M',[2,7],11,[2,12],[
'Parada de dos pies en poste medio',
'Recibe cerca del poste medio. Un defensor pasivo ocupa el camino recto. El atacante usa un bote hacia el centro, recoge en parada de dos pies y finaliza vertical, sin usar el brazo libre para separar. Realiza seis recepciones desde cada perfil.',
'Llegar al salto con base simétrica y aterrizar bajo control.',
'Practica primero parada de dos pies sin defensa ni giro.',
'El defensor puede quedarse vertical al lado de lanzamiento; anima a elegir qué hombro tiene libre.',
'Si el atacante salta hacia el torso del defensor, aleja la parada un medio paso y exige que caiga sobre sus marcas.',
'a63,37 b65,38 x58,29',
['Un bote al centro, lejos de las manos de D1.','a:d:55,33 b:d:52,33 x:m:56,26'],
['Recoge con ambos pies estable y pelota a la altura de hombro.','a:m:53,30 b:m:51,29'],
['Finaliza vertical por el lado libre del defensor.','b:s:50,10']
]),
drill('Finalizaciones','final-06','A',[3,7],12,[2,12],[
'Paso europeo sin invadir al defensor',
'Una defensora se coloca cerca del semicírculo. La atacante reúne la pelota antes del primer apoyo, amenaza una dirección con el paso inicial y termina por la otra si el defensor desplaza su base. Empieza a velocidad moderada y da seis lecturas por lado.',
'Cambiar la trayectoria entre apoyos evitando contacto frontal y sin añadir un paso.',
'Usa marcas anchas y defensa estacionaria antes de pedir la lectura.',
'D1 puede no moverse: permite terminar directo o soltar antes si no abre la ruta.',
'Si los pasos se vuelven tan largos que hacen perder equilibrio, reduce la amplitud y decide dirección antes de alzar la pelota.',
'a66,55 b70,54 x54,27',
['Entra por el ángulo derecho sin acelerar hasta leer la base de D1.','a:d:61,39 b:d:64,39'],
['Primer apoyo al lado exterior; D1 acompaña un paso.','a:m:63,29 b:m:64,28 x:m:58,27'],
['Segundo apoyo hacia el hueco contrario, sin apuntar al torso de D1.','a:m:49,22 b:m:47,20'],
['Suelta al tablero antes del siguiente apoyo.','b:s:50,10']
]),
drill('Finalizaciones','final-07','A',[4,7],12,[2,10],[
'Giro ante cierre lateral',
'El atacante entra desde 45 grados. El defensor cierra su mano de bote y deja un espacio detrás sin contacto. El atacante gira sobre un apoyo, conserva la pelota junto al cuerpo y termina tras recolocar la mirada. Seis acciones por lado con pausa de corrección.',
'Completar un giro compacto sin exponer el balón ni perder el punto de aterrizaje.',
'Realiza la entrada a media velocidad con un cono en lugar de defensa.',
'El defensor alterna línea y centro; solo usa el giro cuando el otro hombro se abre de verdad.',
'Si amplía el radio con el balón lejos, recógelo junto al pecho y deja que el pie y el hombro encabecen el giro.',
'a77,51 b81,51 x66,35',
['Ataca al hombro que D1 parece conceder.','a:d:71,39 b:d:75,39 x:m:69,33'],
['D1 corta esa mano: giro compacto hacia el centro sin pasar sobre su pie.','a:c:62,31:65,42 b:m:61,31:63,41'],
['Avanza al lado libre y acaba sin salto lateral.','a:m:56,22 b:m:56,19'],
['Suelta al aro tras ver el tablero.','b:s:50,10']
]),

drill('Finalizaciones','final-08','M',[2,7],10,[2,12],[
'Mano interior contra la ayuda exterior',
'El atacante entra por derecha y la defensa recupera desde la banda hacia el balón. El atacante conserva el tronco entre ambos y finaliza con mano interior. Seis acciones por lado y cambios de rol. No uses la mano interior si ya hay ayuda delante.',
'Distinguir si el lado interior está libre y mantener el balón protegido durante la recogida.',
'Usa una defensa con brazos bajos para aprender la recogida por dentro.',
'Alterna defensor de banda y defensor de eje: la mano la decide la lectura, no el lado del ejercicio.',
'Si cambia de mano tarde y cruza el balón delante del defensor, recoge con las dos en el centro y libera la mano útil al subir.',
'a72,48 b76,48 x82,39',
['Conduce por el lado derecho sin abrir la trayectoria a D1.','a:d:68,32 b:d:72,32 x:m:77,30'],
['D1 llega desde fuera; protege con tu hombro exterior y recoge hacia dentro.','a:m:61,23 b:m:57,23 x:m:69,21'],
['Finaliza con mano interior mientras el camino al aro sigue libre.','b:s:50,10']
]),
drill('Finalizaciones','final-09','M',[3,7],11,[2,12],[
'Extensión rápida con persecución trasera',
'D1 parte un paso por detrás. El atacante sale desde el codo y termina adelantando el balón en su último apoyo, sin buscar choque ni balancear el brazo atrás. Cinco carreras a cada lado y relevo; D1 frena antes de la caída.',
'Lograr una salida adelantada sin recoger el balón demasiado lejos ni perder el control.',
'Juega con un espejo sin persecución a velocidad para fijar el gesto.',
'D1 sale medio tiempo antes o después para decidir entre extensión y parada estable.',
'Si el balón queda expuesto desde el primer paso, recógelo junto al cuerpo y extiende solo tras ganar la cadera.',
'a38,46 b34,46 x36,52',
['Acelera hacia el aro con D1 atrás, no a tu lado.','a:d:42,32 b:d:38,30 x:m:39,37'],
['Recoge, alarga el último apoyo y extiende al frente.','a:m:44,20 b:m:46,16 x:m:40,27'],
['Suelta antes de que D1 pueda puntear por detrás.','b:s:50,10']
]),
drill('Finalizaciones','final-10','A',[4,7],12,[2,12],[
'Despegue de pie no esperado',
'D1 llega desde atrás midiendo el ritmo de dos apoyos. La atacante aprende a terminar antes saltando con la pierna del mismo lado de la mano de tiro, tras una recogida legal. Practica primero al 50 % y cambia de lado cada cuatro repeticiones.',
'Cambiar el tiempo de despegue sin hacer un apoyo adicional ni saltar sobre una defensa estática.',
'Ensáyalo a una mano sin bote y nombra el pie de despegue antes de empezar.',
'D1 persigue con ritmos distintos, y el ataque valora si termina antes o si conserva la secuencia habitual.',
'Si el nuevo ritmo provoca pasos, reduce velocidad, marca el momento de recogida y vuelve a practicar la salida desde parado.',
'a69,40 b73,39 x73,47 o61,24',
['Acelera desde 45 grados; la defensa sigue retrasada.','a:d:63,29 b:d:67,28 x:m:70,36'],
['Recoge y despega antes de lo esperado con el pie del lado de tiro.','a:m:58,20 b:m:59,16 x:m:65,28'],
['Suelta sin dar otro apoyo y cae fuera del alcance de D1.','b:s:50,10']
]),
drill('Finalizaciones','final-11','A',[4,7],12,[2,10],[
'Piérdelo detrás de la cadera',
'Desde el ala, D1 acompaña a la misma altura sin invadir el cuerpo. Gana medio paso, recorta en diagonal por delante solo si ya hay espacio y termina. Si D1 mantiene posición, no lo cortes: usa la puerta exterior. Seis ataques por perfil.',
'Mantener al defensor detrás mediante trayectoria legal, sin apartarlo con brazo u hombro.',
'El defensor comienza a media zancada y se limita a acompañar los dos primeros botes.',
'D1 puede adelantarse; el atacante trata de detectar el cierre antes de recoger.',
'Si el atacante cruza demasiado pronto y hay choque, juega un bote paralelo más y cambia el ángulo solo con espacio visible.',
'a77,56 b81,55 x79,50',
['Acelera en paralelo por la calle exterior para ganar medio paso.','a:d:75,38 b:d:79,37 x:m:78,43'],
['Al aparecer espacio, cambia la diagonal sin empujar ni bloquear con un brazo.','a:d:63,25:72,31 b:d:67,25:76,31 x:m:72,32'],
['Recoge y termina con el defensor detrás de la cadera.','a:m:58,18 b:s:50,10']
]),
drill('Finalizaciones','final-12','A',[4,7],12,[2,10],[
'Arriba y por debajo en espacio libre',
'Recibe en poste, para y elige un pie de pivote. Muestra tiro sin saltar. Solo si la defensa abandona su posición se abre un paso de finalización. Levanta el pivote para lanzar sin volver a apoyarlo antes de soltar. Seis lecturas por lado.',
'Conservar el pivote durante el amago y terminar sin invadir a la defensora.',
'Defensa pasiva abre un lado pactado antes de introducir lectura.',
'La defensora puede mantenerse vertical: si no se mueve, conserva o pasa en vez de forzar.',
'Si se retoma apoyo tras levantar el pivote, ensaya sin defensa y presenta el balón más arriba antes del paso final.',
'a60,30 b61,29 x56,25',
['Planta los apoyos y amaga sin levantar los pies.','b:m:60,27 x:m:61,24'],
['La defensora se desplaza al amago y abre una calle interior.','a:m:54,24 b:m:53,23 x:m:64,23'],
['Suelta desde el hueco antes de volver a apoyar el pivote.','b:s:50,10']
]),
drill('Finalizaciones','final-13','M',[3,7],11,[3,12],[
'Corte corto a la espalda del poste',
'El alero sostiene el balón. Su compañera cruza desde poste bajo contrario y sella un instante, sin agarrar, cuando D1 gira la cabeza. Recibe lo bastante cerca para finalizar sin bote. Alternad roles cada cinco posesiones.',
'Coordinar sello, mano de recepción y tiro en dos segundos sin añadir bote.',
'El defensor mira siempre a balón; gradúa la dificultad cambiando su posición inicial.',
'Si el defensor gana por delante, el alero retiene y la interior cambia lado en lugar de disputar el mismo hueco.',
'Si la interior se mete demasiado debajo del tablero, frena en el lado bajo de la pintura con ángulo de lanzamiento.',
'a78,47 b75,46 c36,26 x48,24',
['La interior corta hacia lado fuerte a espaldas de D1.','c:c:58,23:44,17 x:m:51,23'],
['Gana posición legal y recibe alto desde el alero.','b:p:59,22 c:m:58,22'],
['Finaliza antes de que el defensor recupere su trayectoria.','b:s:50,10 x:m:55,23']
]),
drill('Finalizaciones','final-14','M',[3,7],11,[3,12],[
'Segunda opción tras rebote alto',
'Una jugadora suelta deliberadamente al tablero desde el codo. Dos jugadoras parten a lados opuestos y la atacante gana posición sin manos en la espalda. Captura alto y finaliza sin bajar el balón si tiene espacio. Haz ocho repeticiones y rota.',
'Hacer recepción alta y segunda finalización sin caer sobre la defensora.',
'El rebote se lanza suave al lado contrario y la defensora solo cierra un lado con su cuerpo.',
'Añade la opción de pase exterior si la defensora gana posición y no hay tiro claro.',
'Si baja la pelota a la cintura tras cogerla, pide recoger en triángulo encima de hombros y decidir antes de armar.',
'a40,29 c62,48 b64,47 x51,27',
['Tiro simulado al tablero; la atacante entra por la zona libre.','b:s:50,10 a:c:43,21 x:m:50,23'],
['El rebote cae al lado izquierdo y se recoge alto.','b:m:44,19 a:m:43,20'],
['La atacante repite salto vertical y termina sin bajar la pelota.','b:s:50,10']
]),

drill('Técnica individual','tecnica-01','I',[0,4],7,[1,12],[
'Pie fijo, manos libres',
'Una marca de cinta señala el pivote elegido. Con balón controlado y sin bote, el jugador gira sucesivamente para mirar ala, esquina y frontal, moviendo solo el pie libre. Haz 20 segundos por pie y pausa para corregir antes de rotar.',
'Mover la línea de mirada y entrega sin arrastrar ni cambiar el pie de pivote.',
'Practica primero sin balón colocando ambos pies sobre marcas.',
'Un compañero se mueve a tres ventanas y pide mostrarle el balón sin perder el pivote.',
'Si gira sobre el talón y se desplaza, flexiona y gira sobre la zona delantera del pie sin cambiar la huella.',
'a48,58 b53,58 o48,58 p31,43 q65,43',
['Orienta balón y hombros a un lado con el pie fijo sobre C1.','b:m:44,53'],
['Vuelve por el otro lado sin mover la huella marcada.','b:m:54,54'],
['Cierra de nuevo mirando al frente con el balón protegido.','b:m:50,55']
], 'half', ['Cinta de pista']),
drill('Técnica individual','tecnica-02','M',[2,7],9,[2,12],[
'Pivote de reverso ante cierre',
'Coloca una defensora junto al hombro del portador. Sin botar, este debe mantener la huella elegida, separar el balón de las manos rivales y girar hacia el lado ciego de la defensa. Tres secuencias por huella y rotación; D1 no golpea las manos.',
'Abrir una ventana de pase con un giro de reverso legal y controlado.',
'La defensa muestra un brazo fijo primero y solo cambia posición tras el movimiento.',
'Añade un segundo compañero que cambia de línea para recibir justo tras el giro.',
'Si pierde de vista el campo, dirige primero la cabeza hacia la salida y lleva el balón pegado al cuerpo.',
'a71,59 b68,58 x65,53 o71,59',
['D1 ocupa el hombro interior.','x:m:68,54'],
['El pie libre rodea la base; el balón se protege por el lado opuesto.','b:m:75,58'],
['Tras el giro aparece una ventana hacia la banda.','b:m:75,62 x:m:68,56']
]),
drill('Técnica individual','tecnica-03','M',[2,7],9,[2,12],[
'Paso de amenaza que provoca algo',
'Ala con balón en posición de triple amenaza y una defensa enfrente. El pie libre amaga hacia el hueco; el tronco acompaña sin perder la capacidad de volver. Si D1 no mueve un apoyo, reinicia. Seis acciones por lado con un solo paso de amenaza.',
'Provocar un apoyo defensivo sin desplazar el pivote ni estirar en exceso la base.',
'Marca una distancia de amago corta con cinta antes de añadir la defensa.',
'Permite atacar después con un solo bote hacia el lado que ha quedado libre.',
'Si extiende tanto el pie que ya no puede salir al otro lado, limita el amago a medio paso y baja la cadera.',
'a72,55 b70,52 x67,45 o72,55',
['Muestra tiro y conserva peso repartido.','b:m:70,51'],
['Amenaza hacia banda con el pie libre; la defensora abre un apoyo.','b:m:75,51 x:m:72,47'],
['Recupera la base baja lista para atacar el espacio contrario.','b:m:70,50']
], 'half', ['Cinta de pista']),
drill('Técnica individual','tecnica-04','I',[0,4],8,[2,12],[
'Frenar en dos huellas',
'Tres conos marcan aproximación, primer apoyo de frenado y zona final. Sin balón, trota hacia una pareja que muestra la mano a la que tendrás que orientar el pecho, desacelera con apoyos cortos y estabiliza sin salto extra. Seis pasadas por persona.',
'Frenar sin que las rodillas se junten y poder mantener la posición dos segundos.',
'Camina primero por la calle y detente sin señal visual.',
'Añade una recepción después de que se vea el equilibrio, no antes.',
'Si pisa rígido y el torso sigue hacia delante, empieza a acortar los apoyos una zancada antes.',
'a32,81 c52,39 o36,67 p39,54 q42,45',
['Aproxima a ritmo suave; la señal llega a la altura de C1.','a:m:36,66'],
['Acorta apoyos y frena en la segunda referencia.','a:m:39,53'],
['Estabiliza la base orientada antes de recibir cualquier pase.','a:m:42,45']
]),
drill('Técnica individual','tecnica-05','I',[1,4],8,[2,12],[
'Caer listo para elegir',
'Un pasador entrega corto al jugador que se desplaza lateralmente. El receptor realiza una parada simultánea controlada y señala una opción que el pasador muestra justo al recibir. Cuatro recepciones desde cada dirección; no se exige correr más rápido.',
'Llegar con pies separados, rodillas blandas, mirada al frente y balón cerca.',
'En la primera serie, el entrenador señala el destino antes del pase.',
'El receptor debe escoger un pivote y pasar al compañero por la opción indicada.',
'Si llega con los pies pegados, marca dos huellas de anchura cómoda y acorta el desplazamiento.',
'a26,65 c56,56 b54,57 o39,63 p45,63',
['Desplazamiento lateral hacia la zona de recepción.','a:m:36,65'],
['El pase llega al mismo tiempo que la base se estabiliza.','a:m:42,63 b:p:44,61'],
['Conserva el equilibrio y mira la opción señalada.','b:m:43,60']
]),
drill('Técnica individual','tecnica-06','M',[2,7],10,[2,12],[
'Primer paso sin regalar el balón',
'El entrenador marca con conos un lado de salida y un defensor a distancia real. Desde triple amenaza, el jugador libera el bote antes de levantar el pivote y gana un paso con tronco dentro de su carril. Seis arranques de cada perfil.',
'No incurrir en pasos y conservar el primer bote fuera del alcance de D1.',
'Usa cámara lenta sin oposición y nombra el orden «balón, pie».',
'D1 cambia el pie adelantado; adapta el paso y la mano sin decidirlo antes de recibir.',
'Si el balón golpea el pie adelantado, desplázalo hacia fuera de la rodilla y no lo lances cruzado demasiado pronto.',
'a62,69 b64,68 x57,59 o72,62 p78,47',
['Ubica el hueco exterior manteniendo el pivote estable.','b:m:67,68'],
['Suelta el primer bote antes de levantar el pivote para salir.','b:d:71,64 a:d:68,64 x:m:63,58'],
['Acelera por fuera con el torso entre el balón y la defensa.','a:d:77,48 b:d:81,47 x:m:69,50']
]),
drill('Técnica individual','tecnica-07','M',[2,7],10,[3,12],[
'Recibir y cuadrar sin traer los pies tarde',
'Un pasador entrega desde el frontal mientras la receptora corta hacia el ala. Una defensa llega un paso tarde. La receptora prepara caderas en el corte, frena y decide mirar aro o entregar al apoyo sin corregir los pies después. Seis recepciones por lado.',
'Unir desmarque, preparación de los pies y visión del aro en una sola recepción.',
'Quita la defensa hasta ver cinco repeticiones sin apoyos de corrección.',
'La defensa cambia el lado de cierre antes de la recepción; conserva la orientación sin forzar tiro.',
'Si recibe dando la espalda al aro, presenta la mano exterior y abre el torso antes de que llegue la pelota.',
'a66,36 c49,71 b51,69 x64,41',
['La receptora cambia ritmo para ganar el ala.','a:c:77,51:75,37 x:m:70,45'],
['Cuadra al aro al recibir y ocupa el espacio antes de que D1 llegue.','b:p:75,50 a:m:77,50 x:m:72,48'],
['Sin paso extra, vuelve a encontrar al apoyo.','b:p:51,69']
]),

drill('Técnica individual','tecnica-08','M',[2,7],9,[2,12],[
'Sello corto para recibir sin agarrar',
'Un atacante comienza junto a una defensora, con un compañero externo como pasador. Ocupa un espacio libre, frena y ofrece la mano más alejada. No bloquees a D1 con brazos o codos. Entrena 4 segundos de sello y cambia rol en cada recepción.',
'Crear una línea de pase manteniendo contacto únicamente dentro de una posición legal.',
'Ensaya hombro con hombro sin balón y con una línea como objetivo.',
'D1 cambia el lado por el que niega y el atacante relaja el sello para recolocarse.',
'Si intenta empujar para prolongar el sello, pide llegar antes al sitio y mostrar mano solo un instante.',
'a57,33 x52,30 c82,48 b79,47',
['Ocupa el espacio libre del lado del balón y asienta la base.','a:m:58,31 x:m:54,30'],
['Muestra arriba la mano exterior y recibe lejos de D1.','b:p:60,31'],
['Protege un segundo y deja que D1 se recoloque para la siguiente repetición.','b:m:60,29']
]),
drill('Técnica individual','tecnica-09','M',[2,7],10,[2,12],[
'Cierre que permite seguir defendiendo',
'D1 empieza con un pie en pintura y la atacante espera abierta. Al oír señal, D1 acelera al principio, acorta los últimos pasos, muestra mano alta sin saltar y se queda preparado para un paso lateral. Cuatro cierres por lado y rotación.',
'Acabar el cierre a distancia controlada y poder responder a un paso lateral inmediato.',
'Pon una marca a un metro de la atacante para practicar la distancia de frenado.',
'La atacante puede amagar tiro o dar un bote; la defensa no decide antes.',
'Si D1 pasa de largo, adelanta el punto de frenado y cambia el último salto por apoyos cortos.',
'a81,51 b79,50 x56,30 o69,43',
['Acelera hacia C1 mientras el balón sigue en el ala.','x:m:68,41'],
['Reduce pasos, sube una mano y no saltes hacia la atacante.','x:m:75,48'],
['La atacante se mueve lateral; la defensora aún puede acompañar.','a:d:84,42 b:d:88,42 x:m:78,42']
]),
drill('Técnica individual','tecnica-10','I',[1,5],9,[2,12],[
'Pecho a la línea del bote',
'Dos jugadores en una calle imaginaria de tres metros. Uno bota al trote y el otro ajusta con pasos laterales cortos para mantener el pecho frente a la línea de avance. Cambiad roles al cruzar el último cono; nadie intenta robar.',
'Acompañar tres cambios de trayectoria sin cruzar los pies a corta distancia.',
'Ensaya como espejo sin balón y a ritmo de caminar.',
'Alterna un amago corto y un desplazamiento largo para no anticipar todos los cambios.',
'Si D1 se acerca a robar y pierde la calle, vuelve a una distancia de un brazo y corrige con los pies.',
'a45,78 b41,78 x48,68 o37,79 p59,54',
['El atacante cambia levemente hacia la izquierda; D1 conserva el pecho delante.','a:d:40,68 b:d:36,68 x:m:42,61'],
['El atacante vuelve a la derecha; D1 empuja con el pie contrario.','a:d:50,62 b:d:54,62 x:m:50,55'],
['Mantén el control de distancia al cruzar la referencia.','a:d:56,55 b:d:60,55 x:m:57,49']
]),
drill('Técnica individual','tecnica-11','M',[2,7],10,[2,12],[
'Abrir cadera y recuperar la línea',
'Una defensora comienza cuadrada a una atacante que amenaza dirección. Cuando la atacante supera el pie exterior a velocidad creciente, la defensora abre cadera para correr dos pasos y vuelve a frenar delante de la línea de avance. Practica por parejas a ambos lados.',
'Distinguir cuándo dejar los pasos laterales y cuándo volver a una base de contención.',
'Marca un punto de apertura con cono y pon ritmo de trote.',
'La dirección real puede cambiar tras un amago; conserva la base hasta que la atacante gane el paso.',
'Si se queda deslizándose cuando ya ha perdido el hombro, abre la cadera al balón y corre a un punto por delante, no al cuerpo rival.',
'a51,72 b54,72 x51,62 o69,46',
['La atacante gana el pie exterior tras un cambio de ritmo.','a:d:65,59 b:d:69,59 x:m:57,57'],
['D1 abre cadera y corre hacia un espacio por delante.','a:d:71,51 b:d:75,51 x:m:69,43'],
['Recupera una base defensiva antes de que el ataque llegue a C1.','a:d:71,46 b:d:75,46 x:m:69,40']
]),
drill('Técnica individual','tecnica-12','A',[3,7],11,[2,12],[
'Amago de tiro sin perder la salida',
'El jugador recibe de vuelta en ala ante una defensora irregular. Simula la primera parte del tiro con pies en el suelo y espera a que la defensora abandone su línea. Practica cuatro cierres largos y cuatro cortos mezclados.',
'Levantar el balón sin levantarse del suelo y reconocer los cierres que no merecen un amago.',
'El defensor avisa si va a llegar corto o largo, solo en las primeras dos repeticiones.',
'Si la defensa no salta ni abre ángulo, conserva balón y encuentra otra salida.',
'Si levanta los dos pies en el amago, reduce el recorrido de balón y mantén flexión de cadera bajo el gesto.',
'a78,45 b75,45 x64,35',
['La defensa llega muy cerca y enseña una mano alta.','x:m:73,42'],
['Eleva solo el balón; D1 se desplaza a la línea de tiro.','b:m:75,43 x:m:75,40'],
['Arranca por el hueco, liberando el bote antes de levantar el pivote.','a:d:65,45 b:d:61,45 x:m:73,39']
]),
drill('Técnica individual','tecnica-13','M',[2,7],10,[2,12],[
'Giro de salida tras coger el rebote',
'Simula un rebote en un lado de la pintura. Un exterior se ofrece sin acercarse a los pies del reboteador y el defensor disputa solo después de la caída. Controla el aterrizaje, elige pivote y gira hacia el pasillo exterior. Seis secuencias por lado.',
'Asegurar caída, pelota y orientación antes de pasar sin pivotar hacia el tráfico.',
'Al principio el defensor no disputa: solo marca de qué lado simula el tráfico.',
'Mueve al exterior durante la recepción para obligar a conservar la pelota hasta verlo.',
'Si abre los codos al girar, acerca el balón al pecho y deja que el pie libre cree separación.',
'a42,21 b45,17 x53,22 c20,40',
['Asegura el rebote y baja a dos pies en base cómoda.','b:m:44,21 a:m:43,22'],
['Pivota hacia la banda con el balón cerca al ver a D1 por dentro.','b:m:39,22 x:m:49,23 c:m:17,38'],
['Salida al compañero sin lanzar de espaldas a su trayectoria.','b:p:20,38']
]),
drill('Técnica individual','tecnica-14','I',[0,4],8,[2,12],[
'Desmarque en V con cambio de ritmo',
'La receptora avanza hacia un punto interior caminando y vuelve rápido al espacio exterior para recibir. La pasadora espera a la aceleración final. Marca el cambio de dirección con cinta; seis acciones por banda y relevo.',
'Ganar separación con ritmo y ángulo en lugar de empujar o pedir desde una posición fija.',
'Practica dos velocidades sin balón, contando alto «lento, rápido».',
'Añade una defensora que puede negar el espacio exterior y permite la puerta atrás como lectura.',
'Si la vuelta dibuja un círculo grande, planta un apoyo breve hacia dentro y recupera una diagonal clara.',
'a78,49 c51,70 b54,68 o69,35',
['Acércate despacio a la referencia interior y mira al balón.','a:m:69,35'],
['Cambia dirección con un apoyo firme y acelera hacia fuera.','a:c:82,47'],
['Recibe en la nueva línea de pase mostrando la mano exterior.','b:p:79,47']
], 'half', ['Cinta de pista']),
];
