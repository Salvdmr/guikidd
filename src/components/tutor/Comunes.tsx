import { ReactNode, useEffect, useRef } from 'react';
import { LayoutAnimation, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useIrAModoNino } from '@/components/nino/SelectorNino';
import { Icono } from '@/components/ui/Icono';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { IndicadorModo } from '@/components/ui/IndicadorModo';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { useFamilia } from '@/lib/familia';
import type { FotoNino } from '@/lib/datos';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';
import { vibrarLigero } from '@/lib/hapticos';

/** Botón de filtro del modo tutor ("Pendientes", "Mateo", "Todos"...). */
export function FiltroTutor({
  activo,
  texto,
  onPress,
}: {
  activo: boolean;
  texto: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: activo }}
      accessibilityLabel={texto}
      style={[styles.filtro, activo ? styles.filtroActivo : styles.filtroInactivo]}
    >
      {/* El filtro elegido se marca con ✓ además del color (WCAG 1.4.1). */}
      <TextoConCheck activo={activo} color={activo ? palette.blanco : palette.tintaSuave} style={textTutor.etiqueta}>
        {texto}
      </TextoConCheck>
    </Pressable>
  );
}

/**
 * Encabezado ÚNICO y sutil de las pantallas del tutor (igual en todas):
 *  - (Solo en pantallas a las que se entra desde otra) enlace "‹ Volver a …".
 *  - Título y bajada a la izquierda. Sin logo.
 *  - "Modo Niño" ya no va aquí: el cambio de modo vive solo en el Inicio del tutor
 *    (y "Salir del Modo Tutor" en Ajustes). mostrarModoNino lo vuelve a mostrar si hiciera falta.
 *  - Debajo, un elemento opcional (por ejemplo, "3 por aprobar").
 * Si algo no cabe (pantalla angosta o letra grande), se reacomoda en otra línea (WCAG 1.4.10).
 */
export function EncabezadoTutor({
  titulo,
  bajada,
  tituloAccesible,
  volver,
  accion,
  mostrarModoNino = false,
}: {
  titulo: string;
  bajada: string;
  /** Muestra "Modo Niño" a la derecha del título (apagado por defecto). */
  mostrarModoNino?: boolean;
  /** Lo que lee VoiceOver si el título lleva un emoji decorativo. */
  tituloAccesible?: string;
  volver?: { texto: string; onPress: () => void };
  /** Elemento opcional debajo de la bajada (por ejemplo, "3 por aprobar"). */
  accion?: ReactNode;
}) {
  const irAModoNino = useIrAModoNino();
  return (
    <View style={styles.encabezadoTutor}>
      {volver && (
        <Pressable
          onPress={volver.onPress}
          style={styles.volverEnlace}
          accessibilityRole="button"
          accessibilityLabel={volver.texto === 'Volver' ? 'Volver' : `Volver a ${volver.texto}`}
          hitSlop={8}
        >
          <Icono nombre="atras" color={palette.verdeOscuro} tamano={13} />
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>{volver.texto}</Text>
        </Pressable>
      )}

      <View style={styles.tituloFila}>
        <View style={styles.tituloTextos}>
          <Text
            style={[textTutor.h1, { color: palette.tinta }]}
            accessibilityRole="header"
            accessibilityLabel={tituloAccesible ?? titulo}
          >
            {titulo}
          </Text>
          <Text style={[textTutor.cuerpoMedio, { color: palette.gris }]}>{bajada}</Text>
        </View>
        {/* Botón discreto: sin fondo ni borde, pero con 48 px de área táctil */}
        {mostrarModoNino && (
        <Pressable
          onPress={irAModoNino}
          style={({ pressed }) => [styles.modoNino, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Cambiar al modo niño"
        >
          <Icono nombre="cambiar" color={palette.verdeOscuro} tamano={14} />
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Modo Niño</Text>
        </Pressable>
        )}
      </View>

      {accion}
    </View>
  );
}

/** Indicador del Modo Tutor (franja animada al entrar al modo). */
export function IndicadorModoTutor() {
  const { tutor } = useFamilia();
  const nombre = tutor.nombre;
  return <IndicadorModo modo="tutor" titulo="Modo Tutor" detalle={`Panel de ${nombre}`} perfil={nombre} />;
}

/**
 * Filtro en UNA fila con partes del mismo ancho (control segmentado).
 * La parte elegida va rellena y con ✓ (no solo color, WCAG 1.4.1). Cada parte mide 48 px o más;
 * con letra grande el texto pasa a dos líneas dentro de su parte, sin desarmar la fila.
 */
export function SegmentosTutor<T extends string>({
  opciones,
  valor,
  onCambiar,
}: {
  opciones: { id: T; texto: string }[];
  valor: T;
  onCambiar: (id: T) => void;
}) {
  const reducido = useReducedMotion();
  // Al cambiar: vibra suave y la lista de abajo cambia con un fundido corto (sobrio, sin rebote).
  const cambiar = (id: T) => {
    if (id === valor) return;
    vibrarLigero();
    if (!reducido) {
      LayoutAnimation.configureNext(LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
    }
    onCambiar(id);
  };
  // Con más de 3 opciones (por ejemplo "Todos" y cuatro hijos) cada parte toma el ancho de su
  // texto y la fila se desliza hacia el lado: así ningún nombre se corta en dos líneas.
  const desplazable = opciones.length > 3;
  const partes = opciones.map((o) => {
    const activo = o.id === valor;
    return (
      <Pressable
        key={o.id}
        onPress={() => cambiar(o.id)}
        accessibilityRole="tab"
        accessibilityState={{ selected: activo }}
        accessibilityLabel={o.texto}
        style={[desplazable ? styles.segmentoDesplazable : styles.segmento, activo && styles.segmentoActivo]}
      >
        <TextoConCheck
          activo={activo}
          color={activo ? palette.blanco : palette.tintaSuave}
          style={[textTutor.etiqueta, styles.segmentoTexto]}
        >
          {o.texto}
        </TextoConCheck>
      </Pressable>
    );
  });

  if (desplazable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.segmentosMarco}
        contentContainerStyle={styles.segmentosFila}
        accessibilityRole="tablist"
      >
        {partes}
      </ScrollView>
    );
  }
  return (
    <View style={styles.segmentos} accessibilityRole="tablist">
      {partes}
    </View>
  );
}

/**
 * Cifra de las tarjetas verdes de resumen (Misiones y Progreso): número que cuenta hasta su
 * valor y etiqueta SIEMPRE en dos líneas, para que todas las cajas se vean iguales.
 * VoiceOver lee solo el valor final.
 */
export function CifraResumen({ valor, linea1, linea2 }: { valor: number; linea1: string; linea2: string }) {
  return (
    <View style={styles.cifra} accessible accessibilityLabel={`${valor} ${linea1} ${linea2}`}>
      <NumeroAnimado valor={valor} style={[textTutor.cifra, styles.cifraNumero]} />
      <Text style={styles.cifraEtiqueta}>
        {linea1}
        {'\n'}
        {linea2}
      </Text>
    </View>
  );
}

/**
 * Sección numerada de formulario (Configurar, Registro): tarjeta blanca con número,
 * pregunta corta, bajada opcional y sus controles. Mismo formato en todos los formularios.
 */
export function SeccionTutor({
  numero,
  titulo,
  bajada,
  idTitulo,
  completa,
  children,
}: {
  numero: number;
  titulo: string;
  bajada?: string;
  /** Para que el título sea la etiqueta visible de un campo (accessibilityLabelledBy). */
  idTitulo?: string;
  /** Si se indica, el número se vuelve un check verde cuando la sección está lista. */
  completa?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={styles.seccion}>
      <View style={styles.seccionCabecera}>
        <NumeroSeccion numero={numero} completa={!!completa} />
        <View style={{ flex: 1 }}>
          <Text
            style={[textTutor.h3, { color: palette.tinta }]}
            accessibilityRole="header"
            nativeID={idTitulo}
            accessibilityLabel={completa === undefined ? undefined : `${titulo}${completa ? ', lista' : ''}`}
          >
            {titulo}
          </Text>
          {bajada && <Text style={[textTutor.mini, { color: palette.gris }]}>{bajada}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
}

/** Contador − / + de 48 px (minutos de duración o de recompensa). Anuncia el nuevo valor a VoiceOver. */
export function ContadorTutor(p: { valor: string; etiqueta: string; onMenos: () => void; onMas: () => void }) {
  return (
    <View style={styles.contador}>
      <Pressable
        onPress={p.onMenos}
        style={({ pressed }) => [styles.botonContador, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`Bajar ${p.etiqueta} 5 minutos`}
      >
        <Icono nombre="menos" color={palette.verdeOscuro} tamano={16} />
      </Pressable>
      <Text style={[textTutor.h2, styles.contadorValor]} accessibilityLiveRegion="polite">
        {p.valor}
      </Text>
      <Pressable
        onPress={p.onMas}
        style={({ pressed }) => [styles.botonContador, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`Subir ${p.etiqueta} 5 minutos`}
      >
        <Icono nombre="mas" color={palette.verdeOscuro} tamano={16} />
      </Pressable>
    </View>
  );
}

/**
 * Contador compacto con su etiqueta adentro ("Dura", "Gana"): para poner dos en una misma fila.
 * Botones redondos de 48 px. Anuncia el nuevo valor a VoiceOver.
 */
export function ContadorCompacto(p: {
  etiqueta: string;
  valor: string;
  /** Lo que lee VoiceOver en los botones: "la duración", "la recompensa". */
  que: string;
  onMenos: () => void;
  onMas: () => void;
}) {
  return (
    <View style={styles.compacto}>
      {/* Arriba la etiqueta y el valor; abajo los botones: el valor nunca se parte en dos líneas */}
      <View style={styles.compactoFila}>
        <Text style={[textTutor.etiqueta, { color: palette.tintaSuave }]}>{p.etiqueta}</Text>
        <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityLiveRegion="polite">
          {p.valor}
        </Text>
      </View>
      <View style={styles.compactoFila}>
        <Pressable
          onPress={p.onMenos}
          style={({ pressed }) => [styles.compactoBoton, pressed && { backgroundColor: palette.verdeClaro }]}
          accessibilityRole="button"
          accessibilityLabel={`Bajar ${p.que} 5 minutos`}
        >
          <Icono nombre="menos" color={palette.verdeOscuro} tamano={14} />
        </Pressable>
        <Pressable
          onPress={p.onMas}
          style={({ pressed }) => [styles.compactoBoton, pressed && { backgroundColor: palette.verdeClaro }]}
          accessibilityRole="button"
          accessibilityLabel={`Subir ${p.que} 5 minutos`}
        >
          <Icono nombre="mas" color={palette.verdeOscuro} tamano={14} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Número de la sección. Al completarse cambia a un check verde con un pequeño "pop"
 * (escala 0.6 → 1 con rebote, menos de medio segundo). Sin animación con "Reducir movimiento".
 */
function NumeroSeccion({ numero, completa }: { numero: number; completa: boolean }) {
  const reducido = useReducedMotion();
  const escala = useRef(new Animated.Value(1)).current;
  const antes = useRef(completa);
  useEffect(() => {
    if (completa === antes.current) return;
    antes.current = completa;
    if (reducido) return;
    escala.setValue(0.6);
    const a = Animated.spring(escala, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [completa, reducido, escala]);

  return (
    <Animated.View
      style={[styles.seccionNumero, completa && styles.seccionNumeroLista, { transform: [{ scale: escala }] }]}
      accessible={false}
    >
      {completa ? (
        <Icono nombre="check" color={palette.blanco} tamano={13} />
      ) : (
        <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>{numero}</Text>
      )}
    </Animated.View>
  );
}

/** Elegir a qué niño va una misión. El elegido lleva ✓ y borde grueso (no solo color). */
export function ElegirNinoTutor({
  ninos,
  valor,
  onCambiar,
}: {
  ninos: { id: string; nombre: string; edad: number; avatar: string; foto?: FotoNino }[];
  valor: string;
  onCambiar: (id: string) => void;
}) {
  return (
    <View style={styles.ninosElegir} accessibilityRole="radiogroup">
      {ninos.map((n) => {
        const elegido = valor === n.id;
        return (
          <Pressable
            key={n.id}
            onPress={() => onCambiar(n.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: elegido }}
            accessibilityLabel={`${n.nombre}, ${n.edad} años`}
            style={[styles.ninoElegir, elegido ? styles.ninoElegido : styles.ninoNormal]}
          >
            <AvatarNino nino={n} tamano={40} />
            <TextoConCheck activo={elegido} color={elegido ? palette.verdeOscuro : palette.tintaSuave} style={textTutor.etiqueta}>
              {n.nombre}
            </TextoConCheck>
            <Text style={[textTutor.mini, { color: palette.gris }]}>{n.edad} años</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const DIAS_ELEGIR = ['L', 'M', 'Mi', 'J', 'V', 'S', 'D'];

/** Días de la semana en círculos de 48 px; el elegido lleva ✓ (WCAG 1.4.1 y 1.4.11). */
export function ElegirDiasTutor({ dias, onCambiar }: { dias: string[]; onCambiar: (dias: string[]) => void }) {
  return (
    <View style={styles.dias}>
      {DIAS_ELEGIR.map((d) => {
        const activo = dias.includes(d);
        return (
          <Pressable
            key={d}
            onPress={() => onCambiar(activo ? dias.filter((x) => x !== d) : [...dias, d])}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: activo }}
            accessibilityLabel={`Día ${d}`}
            style={[styles.dia, activo ? styles.diaActivo : styles.diaNormal]}
          >
            <TextoConCheck activo={activo} color={activo ? palette.blanco : palette.tintaSuave} style={textTutor.etiqueta} tamano={10}>
              {d}
            </TextoConCheck>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pastilla de texto del modo tutor. */
export function EtiquetaTutor({ texto, fondo, color }: { texto: string; fondo: string; color: string }) {
  return <Text style={[styles.etiqueta, { backgroundColor: fondo, color }]}>{texto}</Text>;
}

const styles = StyleSheet.create({
  filtro: { minHeight: touch.min, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: 'center' },
  filtroActivo: { backgroundColor: palette.verdeOscuro },
  filtroInactivo: { backgroundColor: palette.blanco, borderWidth: 1, borderColor: palette.bordeControl },
  encabezadoTutor: { gap: space.sm },
  compacto: {
    flexGrow: 1,
    flexBasis: 140,
    gap: space.xs,
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.sm + 2,
  },
  compactoFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  compactoBoton: {
    flex: 1,
    height: touch.min,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    backgroundColor: palette.fondo,
    borderRadius: radius.md,
    padding: space.sm,
  },
  contadorValor: { color: palette.tinta, flex: 1, textAlign: 'center' },
  botonContador: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.sm,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ninosElegir: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  ninoElegir: {
    flexGrow: 1,
    flexBasis: 90,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  ninoElegido: { borderColor: palette.verdeOscuro, backgroundColor: palette.verdeClaro, borderWidth: 2 },
  ninoNormal: { borderColor: palette.bordeControl },
  dias: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  dia: { width: touch.min, height: touch.min, borderRadius: touch.min / 2, alignItems: 'center', justifyContent: 'center' },
  diaActivo: { backgroundColor: palette.verdeOscuro },
  diaNormal: { backgroundColor: palette.blanco, borderWidth: 1, borderColor: palette.bordeControl },
  seccion: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.md,
  },
  seccionCabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm + 2 },
  seccionNumero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seccionNumeroLista: { backgroundColor: palette.verdeOscuro },
  cifra: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    backgroundColor: palette.sombraClara,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
  },
  // Números con ancho fijo por dígito: al contar no "bailan" de un lado a otro.
  cifraNumero: { color: palette.blanco, fontVariant: ['tabular-nums'] },
  cifraEtiqueta: { ...textTutor.mini, color: palette.esmeraldaClaro, textAlign: 'center' },
  segmentos: {
    flexDirection: 'row',
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.pill,
    padding: 4,
    gap: 4,
  },
  segmento: {
    flex: 1,
    minHeight: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  segmentosMarco: {
    flexGrow: 0,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.pill,
  },
  segmentosFila: { flexGrow: 1, padding: 4, gap: 4 },
  segmentoDesplazable: {
    flexGrow: 1,
    flexShrink: 0,
    minHeight: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  segmentoActivo: { backgroundColor: palette.verdeOscuro },
  segmentoTexto: { textAlign: 'center' },
  modoNino: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: touch.min,
    paddingHorizontal: space.xs,
  },
  volverEnlace: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, alignSelf: 'flex-start', minHeight: 40 },
  // El botón se alinea arriba, con la primera línea del título.
  tituloFila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', columnGap: space.md },
  tituloTextos: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
  etiqueta: {
    ...textTutor.etiqueta,
    alignSelf: 'flex-start',
    flexShrink: 0, // en la web el texto se encoge y se partiría ("+20 / min")
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
