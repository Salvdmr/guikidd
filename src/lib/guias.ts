import type { Mision, Paso } from '@/lib/datos';

/**
 * Guía para que el niño sepa qué hacer en cada misión, no solo marcar pasos:
 * - "Antes de empezar": lo que necesita tener a mano (lista que va marcando).
 * - "¿Cómo lo hago?": una idea y un ejemplo para cada paso, que también se pueden escuchar.
 * - Contador: si el paso tiene una cantidad ("escribir 5 pistas", "3 vueltas"), la va sumando de a una.
 *
 * El contenido está escrito para las misiones de ejemplo y las actividades de la Biblioteca.
 * Se busca por el texto (sin tildes ni mayúsculas): si el tutor cambia el texto de un paso,
 * ese paso simplemente se ve como antes. La lista "Antes de empezar" que escribe el tutor
 * queda guardada en la misión (Mision.preparar) y tiene prioridad.
 */

export type Guia = { idea: string; ejemplo?: string };

const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Lo que conviene tener listo, por título de misión o actividad. */
const PREPARAR: Record<string, string[]> = {
  // Misiones de ejemplo
  'Leer un cuento': ['Tu cuento favorito', 'Un lugar cómodo y con luz'],
  'Jugar afuera': ['Zapatillas cómodas', 'Una botella con agua', 'Avisarle a un adulto adónde vas'],
  'Ordenar tu pieza': ['Un canasto para la ropa sucia', 'Las cajas de tus juguetes'],
  'Poner la mesa': ['Saber cuántas personas van a comer'],
  'Dibujar a tu familia': ['Una hoja', 'Lápices de colores'],
  'Regar las plantas': ['Una botella o regadera'],
  // Misiones de ejemplo anteriores (por si quedaron guardadas en un teléfono)
  'Volcán en erupción': ['Bicarbonato y vinagre', 'Colorante (si tienes)', 'Una bandeja o fuente', 'Un adulto cerca'],
  'Jugar afuera 30 minutos': ['Zapatillas cómodas', 'Una botella con agua', 'Avisarle a un adulto adónde vas'],
  'Circuito ninja': ['Cojines y 2 sillas', 'Un espacio sin cosas que se rompan', 'Un cronómetro (puede ser el de un adulto)'],
  'Búsqueda del tesoro': ['Un objeto que será el tesoro', '5 papelitos y un lápiz', 'Permiso de un adulto para esconder cosas', 'Avisarle a Sofía que no mire'],
  'Práctica de guitarra 20 min': ['Tu guitarra', 'Un lugar tranquilo', 'La canción de la semana a mano'],
  'Auto a globo': ['Una caja chica', '4 tapas de botella', '2 bombillas', 'Un globo y cinta adhesiva'],
  'Safari de bichitos': ['Una lupa', 'Tu cuaderno y un lápiz', 'Un adulto que te acompañe afuera'],
  'Dibujo libre con témperas': ['Témperas y un pincel', 'Cartulina', 'Un vasito con agua', 'Diario o mantel para la mesa'],
  'Teatro de títeres': ['2 calcetines viejos', 'Botones o lana para las caras', 'Pegamento o cinta', 'Un sillón o caja para el escenario'],
  // Biblioteca
  'Leer un capítulo': ['Tu libro', 'Un lugar cómodo y con luz', 'Un marcador de páginas'],
  'Cuento dibujado': ['Hojas', 'Lápices de colores'],
  'Circuito de saltos': ['Ropa cómoda', 'Agua', 'Cojines o tiza para marcar el circuito'],
  'Paseo en bicicleta': ['Tu bicicleta', 'Casco', 'Un adulto que te acompañe'],
  'Pases con la pelota': ['Una pelota', 'Alguien con quien jugar', 'Un espacio abierto'],
  'Volcán de bicarbonato': ['Bicarbonato y vinagre', 'Un vaso', 'Una bandeja', 'Un adulto cerca'],
  'Observar el cielo': ['Hoja y lápiz', 'Una ventana o el patio'],
  'Cuidar las plantas': ['Una regadera o botella con agua'],
  'Cuidar a la mascota': ['Su comida', 'Agua limpia', 'Un juguete para ella'],
  'Ficha de un animal': ['Un libro de animales (o un adulto que busque contigo)', 'Hoja', 'Lápices'],
  'Aprender una canción': ['Un adulto que te ponga la canción', 'Un lugar tranquilo'],
  'Coreografía corta': ['Una canción', 'Espacio para moverte'],
  'Ayudante de cocina': ['Manos limpias', 'Un delantal (si tienes)', 'Un adulto que cocine contigo'],
  'Construir una torre': ['Bloques, cajas o vasos plásticos', 'Un piso plano'],
  'Manualidad con cartón': ['Cajas o cartón', 'Cinta adhesiva', 'Lápices o plumones', 'Tijeras con ayuda de un adulto'],
  'Juego de mesa en familia': ['Un juego de mesa', 'Una mesa despejada', 'Al menos una persona más'],
  'Inventar un juego': ['Hoja y lápiz', 'Objetos de la casa para jugar'],
  'Ordenar la pieza': ['Un canasto para la ropa sucia', 'Las cajas de tus juguetes'],
  'Carta para alguien querido': ['Una hoja bonita', 'Lápices de colores', 'Un sobre (si tienes)'],
};

/** Una idea y un ejemplo por paso (por el texto del paso). */
const GUIAS: Record<string, Guia> = {
  // Leer un cuento
  'Elegir un cuento': { idea: 'Busca uno que te guste o que tengas ganas de leer.', ejemplo: 'Puede ser uno que ya leíste: ¡igual vale!' },
  'Leer 15 minutos': { idea: 'Siéntate cómodo y lee con calma. Pide a un adulto que te avise cuando pasen los 15 minutos.' },
  'Contar de qué se trataba': { idea: 'Cuéntale a tu tutor quién era el personaje y qué le pasó.', ejemplo: '"Era un perro que se perdió y al final volvió a su casa".' },
  // Jugar afuera
  'Salir a jugar 30 minutos': { idea: 'Elige un juego: pelota, bici, tombo o columpios.', ejemplo: 'Pídele a un adulto que te avise cuando pasen los 30 minutos.' },
  'Volver y contar qué jugaste': { idea: 'Al llegar, cuéntale a tu tutor a qué jugaste y con quién.' },
  // Ordenar tu pieza
  'Hacer la cama': { idea: 'Estira la sábana y el plumón, y deja la almohada arriba.' },
  'Guardar ropa y juguetes': { idea: 'La ropa sucia al canasto y cada juguete a su caja.', ejemplo: 'Empieza por lo que está en el suelo.' },
  'Mostrar cómo quedó': { idea: 'Llama a tu tutor para que vea tu pieza ordenada.' },
  // Poner la mesa
  'Poner platos, vasos y cubiertos': { idea: 'Un plato, un vaso, un tenedor y un cuchillo por cada persona.' },
  'Avisar que la mesa está lista': { idea: 'Di en voz alta: "¡A comer, la mesa está lista!".' },
  // Dibujar a tu familia
  'Dibujar a tu familia': { idea: 'Dibuja a cada persona de tu casa. Puedes agregar a tu mascota.', ejemplo: 'Ponle a cada uno algo que le guste: una pelota, un libro, una flor.' },
  'Mostrar tu dibujo': { idea: 'Enséñale tu dibujo a tu familia y cuéntales quién es quién.' },
  // Regar las plantas
  'Llenar una botella con agua': { idea: 'Llénala hasta la mitad para que no pese tanto.' },
  'Regar cada planta': { idea: 'Echa el agua despacio en la tierra, no en las hojas.', ejemplo: 'Si la tierra ya está mojada, esa planta no necesita más.' },
  // Volcán en erupción
  'Reunir bicarbonato, vinagre y colorante': { idea: 'Pídele a un adulto que te ayude a encontrarlos en la cocina.', ejemplo: 'El bicarbonato es un polvo blanco; el vinagre huele fuerte.' },
  'Armar el volcán en una bandeja': { idea: 'Pon un vaso en el centro y forma el cerro a su alrededor con plasticina o papel.', ejemplo: 'Deja el vaso destapado arriba: por ahí saldrá la lava.' },
  '¡Hacerlo erupcionar y contar qué pasó!': { idea: 'Echa 2 cucharadas de bicarbonato en el vaso y después un chorrito de vinagre.', ejemplo: 'Cuenta: "Salió espuma y subió rápido".' },
  // Jugar afuera
  'Ponerse zapatillas cómodas y llevar agua': { idea: 'Llena tu botella antes de salir.' },
  'Jugar o pedalear 30 minutos en la plaza': { idea: 'Elige un juego: pelota, bici, tombo o columpios.', ejemplo: 'Pídele a un adulto que te avise cuando pasen los 30 minutos.' },
  'Registrar vuelta en casa': { idea: 'Al llegar, cuéntale a tu tutor qué jugaste.' },
  // Circuito ninja
  'Armar 5 estaciones con cojines y sillas': { idea: 'Cada estación es un desafío distinto.', ejemplo: 'Saltar un cojín, pasar bajo una silla, caminar en línea recta.' },
  'Recorrerlo 3 veces con cronómetro': { idea: 'Pide que alguien diga "¡Ya!" y mire el tiempo.' },
  'Superar tu mejor tiempo': { idea: 'Recuerda tu mejor tiempo e inténtalo una vez más, sin apurarte en las partes difíciles.' },
  // Búsqueda del tesoro
  'Elegir un tesoro y escribir 5 pistas': { idea: 'Elige algo pequeño, como un peluche o una pelota. Cada pista lleva al lugar de la siguiente.', ejemplo: 'Pista: "Me abro para guardar ropa y tengo dos puertas" (el clóset).' },
  'Esconder las pistas por la casa': { idea: 'Esconde cada pista en el lugar que dice la anterior. El tesoro va al final.', ejemplo: 'Evita lugares peligrosos o muy altos.' },
  'Guiar a Sofía hasta encontrarlo': { idea: 'Entrégale la primera pista y dale ayudas si se pierde: "frío, tibio, caliente".' },
  // Guitarra
  'Afinar la guitarra y calentar las manos': { idea: 'Abre y cierra las manos 10 veces y mueve los dedos como si tocaras piano.' },
  'Practicar los 3 acordes nuevos': { idea: 'Toca cada acorde 4 veces lento, y después cambia de uno a otro.' },
  'Tocar la canción completa': { idea: 'Si te equivocas, sigue tocando: lo importante es llegar al final.' },
  // Auto a globo
  'Armarlo con caja, tapas, bombillas y un globo': { idea: 'Pasa una bombilla por debajo de la caja con 2 tapas en cada punta: son las ruedas.', ejemplo: 'Pega el globo a otra bombilla con cinta: ese es el motor.' },
  'Lanzarlo en el pasillo': { idea: 'Infla el globo soplando por la bombilla, tapa la punta, ponlo en el piso y suéltalo.' },
  'Medir hasta dónde llegó y mejorarlo': { idea: 'Cuenta cuántos pasos llegó. Prueba con el globo más inflado o ruedas más sueltas.' },
  // Safari de bichitos
  'Salir al patio o la plaza con una lupa': { idea: 'Busca debajo de hojas, piedras y en las flores.' },
  'Encontrar 5 bichitos distintos': { idea: 'Míralos sin tocarlos ni sacarlos de su casa.', ejemplo: 'Hormiga, chanchito de tierra, mariquita, araña, mariposa.' },
  'Dibujarlos en tu cuaderno de naturaleza': { idea: 'Dibuja cuántas patas tiene y de qué color es.' },
  // Témperas
  'Elegir colores y pincel': { idea: 'Elige 3 o 4 colores para empezar. Puedes mezclarlos después.' },
  'Pintar tu paisaje fantástico': { idea: 'Inventa un lugar que no existe.', ejemplo: 'Un bosque con árboles de dulce y un animal con alas.' },
  'Lavar el vasito y secar la mesa': { idea: 'Lava el pincel hasta que el agua salga limpia.' },
  // Títeres
  'Hacer 2 títeres con calcetines y botones': { idea: 'Pega 2 botones como ojos y lana como pelo.' },
  'Inventar un cuento corto': { idea: 'Piensa en un inicio, un problema y cómo se arregla.', ejemplo: 'El perro perdió su hueso y el gato lo ayuda a buscarlo.' },
  'Presentarlo a la familia': { idea: 'Escóndete detrás del sillón y que solo se vean los títeres.' },
  // Biblioteca
  'Elige tu libro y un lugar cómodo': { idea: 'Busca un lugar con buena luz y sin pantallas cerca.' },
  'Lee un capítulo completo': { idea: 'Si encuentras una palabra difícil, sigue leyendo y pregúntala después.' },
  'Cuéntale a tu tutor de qué trató': { idea: 'Cuenta quién aparece, qué le pasó y qué fue lo que más te gustó.' },
  'Piensa en un personaje': { idea: 'Puede ser una persona, un animal o un objeto con vida.', ejemplo: 'Una zapatilla que quería viajar.' },
  'Dibuja tres escenas de su aventura': { idea: 'Escena 1: el comienzo. Escena 2: el problema. Escena 3: el final.' },
  'Muéstrale tu cuento a tu tutor': { idea: 'Cuéntalo mientras le muestras cada dibujo.' },
  'Ponte ropa cómoda y toma agua': { idea: 'Toma unos sorbos de agua antes de empezar.' },
  'Haz 3 vueltas del circuito': { idea: 'Salta en un pie, con los dos pies y de lado: una forma distinta en cada parte.' },
  'Estira las piernas al terminar': { idea: 'Toca la punta de tus pies y cuenta hasta 10.' },
  'Ponte el casco': { idea: 'Debe quedar firme: si mueves la cabeza, el casco no baila.' },
  'Da una vuelta con un adulto': { idea: 'Vayan por la vereda o la plaza, lejos de los autos.' },
  'Guarda la bicicleta en su lugar': { idea: 'Déjala parada donde no estorbe el paso.' },
  'Busca la pelota y un compañero': { idea: 'Puede ser alguien de tu familia o un amigo.' },
  'Hagan 20 pases sin que caiga': { idea: 'Cuenten los pases en voz alta. Si cae, empiecen de nuevo sin enojarse.' },
  'Prueba 5 tiros al arco': { idea: 'Usa 2 zapatillas o mochilas como arco.' },
  'Junta bicarbonato, vinagre y un vaso': { idea: 'Pídele a un adulto que te ayude a encontrarlos.' },
  'Haz la erupción con un adulto': { idea: 'Echa el bicarbonato en el vaso y después el vinagre, de a poco.' },
  'Cuenta qué pasó y por qué': { idea: 'Salió espuma porque se juntaron dos cosas que forman un gas.' },
  'Sal al patio o mira por la ventana': { idea: 'Mira el cielo un minuto en silencio.' },
  'Dibuja o anota 3 cosas que veas': { idea: 'Busca formas en las nubes, pájaros o el color del cielo.', ejemplo: 'Una nube con forma de dinosaurio.' },
  'Comparte lo que descubriste': { idea: 'Muéstrale tu dibujo a alguien de tu familia.' },
  'Llena la regadera': { idea: 'Llénala hasta la mitad para que no pese tanto.' },
  'Riega cada planta con cuidado': { idea: 'Echa el agua en la tierra, no en las hojas.' },
  'Cuenta si alguna tiene hojas nuevas': { idea: 'Las hojas nuevas son más chicas y de un verde más claro.' },
  'Revisa su agua y su comida': { idea: 'Si el plato está vacío o el agua sucia, pide ayuda para cambiarla.' },
  'Juega con ella un rato': { idea: 'Usa su juguete favorito y trátala con cariño.' },
  'Deja su lugar limpio': { idea: 'Ordena su cama o su rincón.' },
  'Elige un animal': { idea: 'Elige uno que te guste o que quieras conocer.', ejemplo: 'Pingüino, pulpo, cóndor.' },
  'Busca 3 datos en un libro': { idea: 'Busca dónde vive, qué come y algo curioso.' },
  'Dibújalo y escribe sus datos': { idea: 'Dibújalo grande y escribe los 3 datos alrededor.' },
  'Elige una canción con tu tutor': { idea: 'Elijan una corta que te guste.' },
  'Escúchala tres veces': { idea: 'La primera vez solo escucha; las otras, intenta cantar el coro.' },
  'Cántala o tócala para la familia': { idea: 'No importa si te equivocas: lo importante es compartirla.' },
  'Elige una canción': { idea: 'Una canción alegre y corta funciona mejor.' },
  'Inventa 4 pasos de baile': { idea: 'Combina movimientos fáciles.', ejemplo: 'Aplaudir, girar, saltar, mover los brazos.' },
  'Preséntalo a la familia': { idea: 'Anúncialo como en un show: "¡Con ustedes...!"' },
  'Lávate las manos': { idea: 'Con jabón, mientras cuentas hasta 20.' },
  'Ayuda con los ingredientes': { idea: 'Pregunta qué puedes hacer: lavar, mezclar o medir.' },
  'Ayuda a limpiar al terminar': { idea: 'Lleva las cosas al lavaplatos y limpia la mesa.' },
  'Junta bloques, cajas o vasos': { idea: 'Busca cosas que no se rompan si se caen.' },
  'Construye la torre más alta que puedas': { idea: 'Pon las piezas más grandes abajo: así la torre no se cae.' },
  'Guarda todo en su lugar': { idea: 'Guarda cada cosa en su caja.' },
  'Junta cajas, cinta y lápices': { idea: 'Las cajas de cereal o de zapatos sirven mucho.' },
  'Arma tu creación': { idea: 'Piensa primero qué vas a hacer.', ejemplo: 'Un robot, una casa o un auto.' },
  'Muéstrala y ordena tu espacio': { idea: 'Junta los restos de papel en la basura o el reciclaje.' },
  'Elige un juego con la familia': { idea: 'Elijan uno que todos sepan jugar.' },
  'Jueguen una partida completa': { idea: 'Gane quien gane, felicita a los demás.' },
  'Guarden las piezas juntos': { idea: 'Cuenten las piezas para que no se pierda ninguna.' },
  'Piensa en un objetivo para ganar': { idea: 'Algo simple.', ejemplo: 'Llegar primero a la puerta o juntar 5 calcetines.' },
  'Escribe 3 reglas': { idea: 'Una regla dice qué se puede hacer y otra qué no.', ejemplo: '"Solo se avanza saltando."' },
  'Juégalo con alguien de la familia': { idea: 'Explícale las reglas antes de partir.' },
  'Estira la cama': { idea: 'Estira la sábana, después el cobertor, y pon la almohada arriba.' },
  'Guarda la ropa': { idea: 'La limpia, doblada en el cajón; la sucia, al canasto.' },
  'Ordena tus juguetes': { idea: 'Cada juguete a su caja o repisa.' },
  'Pon los platos y cubiertos': { idea: 'Un plato por persona, el tenedor a la izquierda y el cuchillo a la derecha.' },
  'Ayuda a llevar la comida': { idea: 'Lleva solo lo que no quema y con las dos manos.' },
  'Retira tu plato al terminar': { idea: 'Llévalo a la cocina con cuidado.' },
  'Elige a quién escribirle': { idea: 'Puede ser tu abuela, un amigo o tu profe.' },
  'Escribe o dibuja tu mensaje': { idea: 'Cuéntale por qué es importante para ti.', ejemplo: '"Me gusta cuando jugamos juntos".' },
  'Entrégala o envíala con tu tutor': { idea: 'Pídele a tu tutor que te ayude a enviarla si vive lejos.' },
  // Paso final de toda misión nueva
  'Avísale a tu tutor con un toque': { idea: 'Toca "Marcar como listo" y muéstrale lo que hiciste.' },
};

/** Pasos generales que la app escribe sola (con el título o los minutos dentro). */
const GUIAS_GENERALES: [RegExp, Guia][] = [
  [/^prepara lo que necesitas/, { idea: 'Junta todo antes de empezar, así no tienes que parar a buscar cosas.' }],
  [/^hazlo durante \d+ minutos/, { idea: 'Pídele a un adulto que te avise cuando pase el tiempo.' }],
];

const GUIAS_N = new Map(Object.entries(GUIAS).map(([k, v]) => [normalizar(k), v]));
const PREPARAR_N = new Map(Object.entries(PREPARAR).map(([k, v]) => [normalizar(k), v]));

/** Idea y ejemplo para un paso, o null si no hay. */
export function guiaDe(paso: Paso): Guia | null {
  const t = normalizar(paso.texto);
  return GUIAS_N.get(t) ?? GUIAS_GENERALES.find(([re]) => re.test(t))?.[1] ?? null;
}

/** Lista "Antes de empezar": la del tutor, o la escrita para esa misión. */
export function prepararDe(m: Mision): string[] {
  if (m.preparar?.length) return m.preparar;
  return PREPARAR_N.get(normalizar(m.titulo)) ?? [];
}

/** Lista escrita para una actividad (para mostrarla al tutor al crear una misión). */
export function prepararDeTitulo(titulo: string): string[] {
  return PREPARAR_N.get(normalizar(titulo)) ?? [];
}

/** Unidades de tiempo: "30 minutos" no se cuenta de a uno. */
const NO_CONTAR = new Set(['minuto', 'minutos', 'min', 'segundo', 'segundos', 'hora', 'horas', 'dias', 'años']);

/**
 * Si el paso tiene una cantidad para contar ("escribir 5 pistas", "3 vueltas", "20 pases"),
 * devuelve cuántos y qué se cuenta. Solo entre 2 y 20.
 */
export function cuentaDe(paso: Paso): { total: number; que: string } | null {
  const r = /(\d{1,2})\s+([a-záéíóúñ]+)/i.exec(paso.texto);
  if (!r) return null;
  const total = Number(r[1]);
  const que = r[2].toLowerCase();
  if (total < 2 || total > 20 || NO_CONTAR.has(normalizar(que))) return null;
  return { total, que };
}

/** Texto para escuchar la guía de un paso. */
export function textoParaEscuchar(paso: Paso, guia: Guia | null): string {
  return [paso.texto, guia?.idea, guia?.ejemplo ? `Por ejemplo: ${guia.ejemplo}` : ''].filter(Boolean).join('. ');
}
