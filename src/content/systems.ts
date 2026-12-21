import type { TacticalSystem, Play, Token, Frame, Move } from '../model';

type Pt = [number, number];
type Setup = [id: string, x: number, y: number, label?: string];
type Route = [id: string, x: number, y: number, kind?: Move['kind'], viaX?: number, viaY?: number];
type Beat = [note: string, ...routes: Route[]];
const mature = ['Cadete', 'Junior', 'Sub-22', 'Sénior'];
const youth = ['Alevín', 'Infantil', ...mature];
function diagram(court: Play['court'], setup: Setup[], beats: Beat[], finish: string): Play {
  const tokens: Token[] = setup.map(([id,,,label]) => ({
    id, kind: id === 'b' ? 'ball' : id.startsWith('d') ? 'defense' : id.startsWith('c') ? 'cone' : 'attack',
    label: label ?? id.slice(1),
  }));
  let positions: Record<string, Pt> = Object.fromEntries(setup.map(([id,x,y]) => [id, [x,y]]));
  const frames: Frame[] = beats.map(([note, ...routes]) => {
    const moves: Move[] = routes.map(([token,x,y,kind = 'move',vx,vy]) => ({
      token, to: [x,y], kind, ...(vx !== undefined && vy !== undefined ? {via:[vx,vy] as Pt} : {}),
    }));
    const frame = {note, positions, moves};
    positions = {...positions, ...Object.fromEntries(moves.map(m => [m.token, m.to]))};
    return frame;
  });
  return {court, tokens, frames: [...frames, {note:finish, positions}]};
}
function system(id: string, title: string, category: string, level: TacticalSystem['level'], ages: string[], description: string, objectives: string[], corrections: string[], board: Play): TacticalSystem {
  return {id,title,category,level,ages,description,objectives,corrections,board};
}

export const systems: TacticalSystem[] = [
  system('s-abanico', 'Abanico tras el pase', 'Ataque contra individual', 'Intermedio', youth,
    'Cinco abiertos. El base activa un corte al pasar al ala, el lado débil repone las posiciones y la jugada termina con pase al aro si hay ventaja. Si el defensor cierra el corte, el ala devuelve arriba al reemplazo y el equipo puede atacar por el otro lado.',
    ['Crear una ventana de pase interior sin bloquear el carril del balón.', 'Reponer las posiciones por detrás del corte.'],
    ['Si el cortador llega antes que el balón al ala, pedir un paso previo hacia el defensor y arrancar después del pase.', 'Si el lado débil se agrupa, el jugador de esquina espera a que el ala haya subido.'],
    diagram('half', [['a1',50,78],['a2',81,56],['a3',19,56],['a4',12,20],['a5',88,20],['b',50,78],['d1',50,68],['d2',72,53]], [
      ['1 pasa al ala derecha. Antes de cortar, amaga un paso al lado contrario.', ['b',81,56,'pass'],['d2',76,53]],
      ['1 ataca el aro; 3 reemplaza arriba y 4 sube al ala izquierda.', ['a1',53,19,'cut',41,52],['a3',50,78,'move'],['a4',19,56],['d1',46,37]],
      ['2 pasa a 1 si hay línea interior. 5 sostiene la esquina.', ['b',53,19,'pass']],
      ['1 acaba con la mano alejada del defensor.', ['b',50,10,'shot']],
    ], 'Si no hay pase al corte, balones arriba y cambio de lado.')),
  system('s-codo-fondo', 'Codo y pasillo de fondo', 'Ataque contra zona', 'Intermedio', mature,
    'Contra 2–3, el pase al poste alto obliga a decidir a la defensora central. En esta rama sube al codo: el lado débil recorre fondo hasta el hueco corto y recibe. Si la central se queda baja, el poste alto se gira y valora tirar; no hay pase forzado.',
    ['Separar defensora central y ala baja mediante dos alturas.', 'Dar dos salidas al balón desde el poste alto.'],
    ['Colocar al receptor de fondo fuera de la pintura hasta que salga el balón al codo.', 'El pase al fondo sale con la central ya comprometida, no en cuanto se recibe.'],
    diagram('half', [['a1',50,80],['a2',80,53],['a3',19,53],['a4',52,48],['a5',13,17],['b',50,80],['d1',41,59],['d2',62,62],['d3',32,27],['d4',50,29],['d5',70,27]], [
      ['1 fija arriba y pasa a 2; la línea superior se desplaza a balón.', ['b',80,53,'pass'],['d2',70,56],['d1',50,62]],
      ['2 encuentra a 4 en el poste alto; la central 4 sube a contener.', ['b',52,48,'pass'],['d4',52,42],['d5',74,42]],
      ['5 corta detrás de la central al hueco corto derecho; 3 sostiene el lado débil.', ['a5',64,16,'cut',45,11],['d3',40,24]],
      ['El pase baja al hueco corto y 5 acaba.', ['b',64,16,'pass'],['d5',70,31]],
      ['5 finaliza cerca del aro.', ['b',50,10,'shot']],
    ], 'Salida de seguridad: pase al ala contraria si se hunde la zona.')),
  system('s-aro-primero', 'Aro primero: defensa individual de cuatro', 'Defensa individual', 'Intermedio', youth,
    'Trabajo de defensa individual 4c4. La primera penetración atrae ayuda del lado débil. A la salida del balón hay dos recuperaciones cortas: quien ayudó sale al tirador y la defensora más próxima se queda temporalmente con la interior.',
    ['Acortar la ayuda sin perder visión del balón y la propia jugadora.', 'Cubrir primero aro y luego tiro en la rotación.'],
    ['La ayuda debe llegar antes del último apoyo de la penetradora; no perseguir por detrás.', 'No abandonar a la interior hasta oír a la compañera que hace el relevo.'],
    diagram('half',[['a1',52,73],['a2',82,52],['a3',20,49],['a4',26,18],['b',82,52],['d1',51,63],['d2',76,48],['d3',33,44],['d4',38,22]],[
      ['2 supera el primer apoyo por el fondo; d4 llega a la línea del aro.', ['a2',65,24,'dribble',87,36],['b',65,24,'dribble',87,36],['d2',70,34],['d4',58,22],['d3',37,30]],
      ['2 saca el balón a 3; d4 sale al tirador mientras d3 baja a cubrir a 4.', ['b',20,49,'pass'],['d4',26,46,'move',38,31],['d3',33,20],['d1',41,49]],
    ], 'Defensora de balón llega frenando y con mano alta; no salta al primer amago.')),
  system('s-zona-cremallera', 'Cremallera 2–3 al balón', 'Defensa zonal', 'Intermedio', mature,
    'La 2–3 cambia responsabilidades en esquina. El ala baja cercana cierra, la central protege aro, el ala débil guarda el poste bajo y la alta del lado balón cubre la devolución. En inversión, la alta más cercana contiene el primer bote hasta que la zona llega.',
    ['Cerrar esquina sin regalar poste alto.', 'Entrenar la inversión del balón con voz.'],
    ['Si las dos defensoras bajas saltan, asignar la esquina solo al ala baja de ese lado.', 'Acortar a pasos cortos en el cierre: negar el fondo sin saltar al tiro.'],
    diagram('half',[['a1',50,79],['a2',81,54],['a3',87,18],['a4',18,52],['b',81,54],['d1',40,64],['d2',62,61],['d3',28,30],['d4',50,24],['d5',72,32]],[
      ['Pase a la esquina: d5 sale; d4 protege aro y d3 cierra el lado débil.', ['b',87,18,'pass'],['d5',80,22],['d4',57,19],['d3',42,23],['d2',71,49],['d1',49,57]],
      ['La esquina devuelve al ala y la defensora alta toma el balón.', ['b',81,54,'pass'],['d2',75,51],['d5',70,32]],
      ['Inversión al lado débil: d1 llega a contener, y la línea baja vuelve al centro.', ['b',18,52,'pass'],['d1',26,49],['d3',28,32],['d4',48,23],['d5',62,28],['d2',51,62]],
    ], 'Aceptar una devolución atrás antes que dos atacantes dentro sin marcar.')),
  system('s-banda-embudo', 'Embudo de banda 1–2–1–1', 'Presión a toda pista', 'Avanzado', mature,
    'Presión 1–2–1–1 que orienta la primera recepción a banda. Únicamente se forma el 2c1 cuando la receptora baja la mirada o agota el bote. El resto protege el pase al centro, anticipa el pase diagonal y conserva una última defensora detrás del balón.',
    ['Negar el centro sin presionar fuera de equilibrio.', 'Coordinar trampa, diagonal y seguridad.'],
    ['Si la receptora mantiene el bote vivo y ve a dos perseguidoras, no saltar: seguir orientando.', 'Frenar sin invadir el cuerpo ni buscar el balón con contacto.'],
    diagram('full',[['a1',50,5],['a2',78,24],['a3',20,29],['a4',53,68],['a5',47,124],['b',50,5],['d1',50,15],['d2',70,37],['d3',30,40],['d4',52,82],['d5',49,139]],[
      ['Saque a derecha. d1 no persigue el balón por detrás, corre a cortar la línea de devolución.', ['b',78,24,'pass'],['d1',68,21],['d2',73,33],['d3',42,38]],
      ['2 bota a banda. d1 y d2 cierran ángulos; d3 protege el pase central y d5 no abandona el fondo.', ['a2',88,48,'dribble',87,33],['b',88,48,'dribble',87,33],['d1',81,43],['d2',88,55],['d3',58,57],['d4',65,76],['d5',55,132]],
    ], 'Si sale pase por encima, se cancela la presión y se corre a recuperar hacia el aro.')),
  system('s-tijera-ciega', 'Tijera y pantalla ciega', 'Bloqueo directo e indirecto', 'Avanzado', mature,
    '2 sale desde esquina por un bloqueo indirecto de 4. Mientras se ocupa a su perseguidora, 5 sube y bloquea directamente para 1. La primera ventaja es el corte de 2; si no recibe, se juega el directo con el lado derecho libre.',
    ['Encadenar ventajas sin acumular bloqueadores en el mismo espacio.', 'Practicar el bloqueo indirecto con posición legal y tiempo de reacción.'],
    ['4 fija los dos apoyos antes del contacto; no se desplaza hacia la defensora.', '2 no regresa por el carril que va a ocupar 5 tras el bloqueo.'],
    diagram('half',[['a1',50,79],['a2',85,17],['a3',16,33],['a4',68,33],['a5',33,51],['b',50,79],['d2',79,23],['d1',52,69]],[
      ['4 planta pantalla indirecta; 2 recorta por su hombro para atacar el aro.', ['a2',50,20,'cut',70,42],['d2',67,35]],
      ['Si no hay pase, 2 vacía a esquina izquierda. 5 fija pantalla al lado derecho de d1.', ['a2',14,17,'cut'],['a5',59,69,'screen'],['a4',86,43]],
      ['1 usa el directo a derecha y 5 ocupa interior por detrás.', ['a1',71,48,'dribble',67,72],['b',71,48,'dribble',67,72],['a5',53,27,'cut'],['d1',65,59]],
    ], 'Leer pase corto a 5 o pase a 4 si su defensora se hunde.')),
  system('s-roll-calle', 'Calle libre al roll', 'Pick and roll', 'Intermedio', mature,
    'Bloqueo directo lateral con esquina vacía. La continuación ocupa la zona central, no el mismo carril que la manejadora. El lado débil mantiene una salida por arriba y otra abajo: si llega la ayuda, se castiga con pase exterior.',
    ['Entrar hombro con hombro al bloqueo.', 'Reconocer ayuda temprana y elegir pase corto o inversión.'],
    ['Si la bloqueadora y la base van en paralelo, orientar el bote fuera y el corte dentro.', 'No lanzar a la ventana si la ayuda ya está delante: invertir al lado débil.'],
    diagram('half',[['a1',79,61],['a5',62,49],['a2',19,58],['a3',14,19],['b',79,61],['d1',74,56],['d5',61,40]],[
      ['5 llega al costado interior y se planta antes de que 1 ataque.', ['a5',69,55,'screen']],
      ['1 va al codo; 5 rueda por el carril derecho. La defensora alta sale a contener.', ['a1',50,45,'dribble',59,63],['b',50,45,'dribble',59,63],['a5',61,22,'cut',63,40],['d5',53,41],['d1',65,57]],
      ['1 filtra pase al roll por el lado contrario a d5.', ['b',61,22,'pass']],
      ['5 acaba sin cruzar el balón por la ayuda.', ['b',50,10,'shot']],
    ], 'La salida exterior sigue activa si la última defensora cierra la zona.')),
  system('s-pop-inversion', 'Pop alto y segunda ventaja', 'Pick and pop', 'Avanzado', mature,
    'El bloqueo central hace que la manejadora atraiga dos defensoras hacia el codo. La bloqueadora no sigue al aro: se abre arriba para tiro o para invertir a la jugadora exterior en ventaja.',
    ['Separar recepción exterior y carril de penetración.', 'Atacar el cierre largo después de la inversión.'],
    ['No retroceder en línea recta detrás de quien bota: abrirse al lado contrario.', 'El lado débil no corta hasta que la defensora haya girado hacia el pop.'],
    diagram('half',[['a1',47,78],['a5',59,62],['a2',17,48],['a3',82,30],['b',47,78],['d1',49,70],['d5',57,55],['d2',28,43]],[
      ['5 bloquea a la izquierda de la defensora para llevar a 1 al codo izquierdo.', ['a5',43,67,'screen']],
      ['1 bota a izquierda y 5 se abre a la derecha arriba con pies orientados al aro.', ['a1',35,47,'dribble',35,65],['b',35,47,'dribble',35,65],['a5',65,74,'move'],['d1',38,59],['d5',42,50]],
      ['1 devuelve a 5. Si d2 rota arriba, 5 cambia de lado hacia 2.', ['b',65,74,'pass'],['d2',52,62]],
      ['2 recibe en ventaja y ataca el cierre.', ['b',17,48,'pass']],
      ['2 gana el hombro interior con un bote largo.', ['a2',35,24,'dribble',22,34],['b',35,24,'dribble',22,34]],
    ], 'Si nadie sale a la recepción de 5, tirar equilibrada en lugar de sumar otro pase.')),
  system('s-esquinas-activas', 'Esquinas activas sin jugada cantada', 'Juego por conceptos', 'Iniciación', youth,
    'Tres reglas para 4c4: después de pasar, cortar o alejarse del balón; tras penetración de fondo, la esquina contraria baja a la ventana; siempre queda alguien por encima del balón. El ejemplo muestra pase, corte y penetración de fondo.',
    ['Conservar espacios mientras se mueve el balón.', 'Ofrecer salida a ambos lados de una penetración.'],
    ['Congelar al grupo si hay dos jugadoras en la misma ventana de pase.', 'Mirar al aro al recibir antes de decidir el siguiente pase.'],
    diagram('half',[['a1',50,75],['a2',83,49],['a3',16,52],['a4',13,25],['b',50,75],['d2',76,45]],[
      ['1 pasa a 2 y corta; 3 sube por encima del balón.', ['b',83,49,'pass'],['a1',56,22,'cut'],['a3',48,73]],
      ['2 gana la línea de fondo; 1 se abre al ala débil y 4 baja a la ventana corta.', ['a2',72,20,'dribble',86,29],['b',72,20,'dribble',86,29],['a1',24,51,'cut'],['a4',13,12],['d2',80,29]],
      ['2 juega el pase detrás de la defensa hacia la esquina contraria.', ['b',13,12,'pass']],
    ], 'La cuarta jugadora sigue arriba: no cerrar todas las salidas por debajo del balón.')),
  system('s-fondo-bisagra', 'Bisagra de fondo', 'Saque de fondo', 'Intermedio', youth,
    'Saque de fondo ofensivo con dos alturas inequívocas. El primer corte cruza delante del aro y fija la ayuda; la segunda receptora se abre a la esquina de saque. Una tercera ofrece pase alto de seguridad.',
    ['Dar al menos dos opciones separadas a la sacadora.', 'Temporizar el segundo corte con el primero, sin contacto.'],
    ['No ejecutar los cortes a la vez: arrancar el segundo cuando la primera sale de pintura.', 'Si se cierra el interior, usar la salida alta antes de agotar la cuenta.'],
    diagram('half',[['a1',72,3,'S'],['a2',39,22],['a3',56,31],['a4',70,48],['a5',19,53],['b',72,3],['d2',43,16],['d3',61,27]],[
      ['2 cruza por delante del aro para atraer a la primera ayuda.', ['a2',67,15,'cut'],['d2',59,16]],
      ['3 baja y sale a la esquina de saque; 4 se ofrece arriba a 1.', ['a3',88,16,'cut',71,23],['a4',79,45],['d3',75,25]],
      ['1 juega a 3 si la recepción es limpia; 2 continúa para no ocupar el mismo hueco.', ['b',88,16,'pass'],['a2',43,14,'cut']],
    ], '3 mira aro y puede jugar con 4 si el cierre no permite tirar.')),
  system('s-banda-triangulo', 'Triángulo desde banda', 'Saque de banda', 'Intermedio', youth,
    'Desde la banda derecha se abre una recepción segura arriba y otra hacia aro. Una pantalla sin balón libera al receptor de seguridad, y el sacador entra a recibir de vuelta sin quedarse en la línea.',
    ['Preparar línea de pase de seguridad sin regalar toda la ventaja.', 'Encadenar recepción, devolución y corte.'],
    ['El receptor alto se separa después de pasar cerca de la pantalla.', 'El sacador pisa dentro tras soltar el balón, nunca antes.'],
    diagram('half',[['a1',98,60,'S'],['a2',72,45],['a3',59,64],['a4',40,25],['a5',18,49],['b',98,60],['d2',79,50],['d3',63,57]],[
      ['3 fija pantalla y 2 sale a recibir por arriba; 4 amenaza el aro.', ['a3',71,56,'screen'],['a2',81,73,'cut',69,59],['a4',52,18,'cut'],['d2',72,63]],
      ['1 saca a 2 y entra por el lateral; 3 despierta hacia el poste.', ['b',81,73,'pass'],['a1',86,52,'cut'],['a3',58,30,'cut']],
      ['2 devuelve a 1 si mantiene pie interior adelantado.', ['b',86,52,'pass']],
    ], 'Si 1 no tiene ventaja, invertir por arriba en lugar de atacar entre dos.')),
  system('s-salida-tres', 'Tres carriles y llegada de tráiler', 'Transición ofensiva', 'Intermedio', youth,
    'Tras rebote en el aro inferior del plano, primer pase fuera de la pintura. Dos calles exteriores corren abiertas hacia el aro contrario, la base gana centro y la reboteadora llega de tráiler. Se muestra el pase adelantado hacia derecha.',
    ['Levantar la cabeza antes del segundo bote.', 'Usar amplitud de carriles, no cinco jugadoras detrás del balón.'],
    ['La receptora de primer pase no espera pegada a la línea de fondo.', 'La exterior no corta al centro hasta poder recibir por delante de la defensa.'],
    diagram('full',[['a1',69,43],['a2',78,58],['a3',22,59],['a5',50,19],['b',50,19],['d1',48,89],['d2',66,114]],[
      ['5 asegura la caída y da primer pase a 1. Las exteriores ganan anchura.', ['b',69,43,'pass'],['a2',87,85],['a3',13,85],['d1',49,101]],
      ['1 gana centro y mira hacia delante. 2 y 3 avanzan sin invadir el carril de 1.', ['a1',53,100,'dribble',55,64],['b',53,100,'dribble',55,64],['a2',86,132],['a3',15,142],['a5',44,73],['d1',48,125],['d2',66,135]],
      ['Pase adelantado a 2 y llegada del tráiler por detrás del balón.', ['b',86,132,'pass'],['a5',48,108],['a1',58,120]],
      ['2 gana el pasillo exterior y entra hacia aro.', ['a2',60,168,'dribble',84,153],['b',60,168,'dribble',84,153],['d2',68,154]],
      ['2 finaliza ante el aro contrario.', ['b',50,178,'shot']],
    ], 'Si la defensa cierra delante, recepción abierta y llegada del tráiler para jugar en estático.')),
  system('s-freno-dos-alturas', 'Balance en dos alturas', 'Transición defensiva', 'Intermedio', youth,
    'Ante pérdida exterior, la primera jugadora en retroceder protege aro y la segunda para el centro del balón sin intentar robar. Las siguientes toman el lado de pase y avisan del emparejamiento provisional.',
    ['Frenar el avance sin conceder una bandeja detrás.', 'Repartir tareas por posición de recuperación, no por puestos.'],
    ['La última defensora no sale a balón hasta que otra haya llegado a aro.', 'No cruzar detrás del balón para perseguir a la propia marca si hay una amenaza delante.'],
    diagram('full',[['a1',62,56],['a2',83,75],['a3',20,68],['b',62,56],['d1',49,110],['d2',55,87],['d3',72,61],['d4',28,51]],[
      ['1 arranca con balón y corre a centro; d1 gira primero y toma aro.', ['a1',55,96,'dribble'],['b',55,96,'dribble'],['a2',86,109],['a3',17,100],['d1',50,151],['d2',54,112],['d3',78,93],['d4',27,87]],
      ['d2 frena el bote por delante; d3 y d4 cubren las dos bandas sin darle la espalda.', ['a1',57,119,'dribble'],['b',57,119,'dribble'],['a2',86,135],['a3',17,132],['d2',59,127],['d3',77,124],['d4',28,122],['d1',51,164]],
      ['Pase a 2: d3 toma a la receptora; la seguridad de aro se mantiene.', ['b',86,135,'pass'],['d3',79,135],['d2',59,132]],
    ], 'Después de frenar, hablar y recuperar emparejamientos sin dos defensoras sobre la misma atacante.')),
  system('s-reloj-cruzado', 'Reloj cruzado: opción de dos o tres', 'Últimos segundos', 'Avanzado', mature,
    'Escenario de seis segundos tras saque lateral en campo de ataque. Si basta una canasta de dos, un corte cruzado ataca aro. Si se necesita un triple o se cierra el corte, la tiradora sale arriba. Confirmar con mesa y árbitros desde dónde se reanuda y cuándo arranca el reloj.',
    ['Decidir la prioridad según diferencia y posesión.', 'Conservar una recepción alternativa claramente separada.'],
    ['Ensayar con reloj visible; no memorizar un pase sin mirar defensa.', 'La tiradora llega equilibrada: desplazar los pies antes, no durante el gesto de tirar.'],
    diagram('half',[['a1',98,59,'S'],['a2',55,37],['a3',34,48],['a4',58,57],['a5',17,21],['b',98,59],['d2',60,31],['d3',39,44]],[
      ['2 cruza delante del aro; 4 fija pantalla arriba para liberar a 3.', ['a2',47,17,'cut',57,24],['a4',57,61,'screen'],['d2',56,24]],
      ['El pase a 2 se cierra: 3 sale por fuera al espacio central.', ['a3',56,77,'cut',46,63],['d3',47,56]],
      ['1 saca a 3 para tiro exterior. 5 conserva la esquina por si la línea central queda negada.', ['b',56,77,'pass']],
      ['3 lanza antes de la bocina.', ['b',50,10,'shot']],
    ], 'No improvisar un tiro de tres si una canasta de dos basta y el camino al aro está limpio.')),
];
