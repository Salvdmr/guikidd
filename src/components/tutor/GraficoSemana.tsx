import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icono } from '@/components/ui/Icono';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { DiaSemana } from '@/lib/datos';
import { palette, radius, space, textTutor, touch } from '@/theme/tokens';

const ALTO = 140;

type Props = {
  semana: DiaSemana[];
  elegido: number;
  onElegir: (indice: number) => void;
  /** Cambia cuando cambia el niño: las barras vuelven a crecer. */
  claveAnimacion: string;
};

/**
 * Gráfico semanal "Pantalla vs actividad real", animado:
 * - Las barras crecen desde abajo una tras otra (lunes → domingo) con un rebote suave.
 * - El día elegido se resalta con un fondo detrás de su columna.
 * - Debajo, la tarjeta del día: números que cuentan, barra de proporción y un veredicto.
 * Todo termina en menos de 2 s y se apaga con "Reducir movimiento".
 * Los colores se distinguen también por posición (izquierda = actividad, derecha = pantalla)
 * y por la leyenda y los textos (WCAG 1.4.1).
 */
export function GraficoSemana({ semana, elegido, onElegir, claveAnimacion }: Props) {
  const dia = semana[elegido];
  // Escala que se ajusta a los datos: el valor más alto, redondeado hacia arriba a 30 min (mínimo 60).
  const maximo = Math.max(60, Math.ceil(Math.max(...semana.flatMap((d) => [d.real, d.pantalla])) / 30) * 30);

  return (
    <View style={{ gap: space.lg }}>
      {/* Barras con líneas guía de fondo */}
      <View style={styles.grafico}>
        <View style={styles.guias} pointerEvents="none">
          {[maximo, maximo / 2, 0].map((m) => (
            <View key={m} style={styles.guiaFila}>
              <Text style={styles.guiaTexto}>{m}</Text>
              <View style={styles.guiaLinea} />
            </View>
          ))}
        </View>

        <View style={styles.columnas}>
          {semana.map((d, i) => (
            <Columna
              key={`${claveAnimacion}-${d.dia}`}
              d={d}
              indice={i}
              elegida={i === elegido}
              maximo={maximo}
              onPress={() => onElegir(i)}
            />
          ))}
        </View>
      </View>

      {/* Leyenda en pastillas */}
      <View style={styles.leyenda}>
        <Leyenda color={palette.verdeOscuro} texto="Actividad real" />
        <Leyenda color={palette.lila} texto="Pantalla" />
      </View>

      {/* Tarjeta del día elegido (se re-anima al cambiar de día o de niño) */}
      <DetalleDia key={`${claveAnimacion}-${elegido}`} d={dia} />
    </View>
  );
}

function Columna({
  d,
  indice,
  elegida,
  maximo,
  onPress,
}: {
  d: DiaSemana;
  indice: number;
  elegida: boolean;
  maximo: number;
  onPress: () => void;
}) {
  const reducido = useReducedMotion();
  const crecer = useRef(new Animated.Value(reducido ? 1 : 0)).current;

  useEffect(() => {
    if (reducido) {
      crecer.setValue(1);
      return;
    }
    crecer.setValue(0);
    const anim = Animated.spring(crecer, {
      toValue: 1,
      delay: indice * 70,
      speed: 7,
      bounciness: 7,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [crecer, indice, reducido]);

  // Crece desde abajo: escala vertical con el origen en la base de la barra.
  const escala = { transform: [{ scaleY: crecer }], transformOrigin: 'bottom' as const };

  return (
    <Pressable
      onPress={onPress}
      style={[styles.columna, elegida && styles.columnaElegida]}
      accessibilityRole="button"
      accessibilityState={{ selected: elegida }}
      accessibilityLabel={`${d.nombre}: ${d.real} minutos de actividad real y ${d.pantalla} de pantalla`}
    >
      <View style={styles.barras}>
        <Animated.View style={[{ height: (d.real / maximo) * ALTO }, escala]}>
          <LinearGradient colors={[palette.verde, palette.verdeOscuro]} style={styles.barra} />
        </Animated.View>
        <Animated.View style={[{ height: (d.pantalla / maximo) * ALTO }, escala]}>
          <LinearGradient colors={[palette.lila, palette.lilaOscuro]} style={styles.barra} />
        </Animated.View>
      </View>
      <Text style={[textTutor.etiqueta, { color: elegida ? palette.verdeOscuro : palette.gris }]}>{d.dia}</Text>
    </Pressable>
  );
}

/** Tarjeta del día: nombre + actividad, veredicto, números que cuentan y barra de proporción. */
function DetalleDia({ d }: { d: DiaSemana }) {
  const reducido = useReducedMotion();
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const llenado = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  const total = d.real + d.pantalla;
  const proporcion = total === 0 ? 0 : d.real / total;
  const masActividad = d.real >= d.pantalla;
  // Veredicto del día: sin registro, más actividad o más pantalla (ícono + texto, no solo color).
  const veredicto =
    total === 0
      ? { texto: 'Sin registro', icono: 'nuevo' as const, fondo: palette.campo, color: palette.tintaSuave }
      : masActividad
        ? { texto: 'Más actividad', icono: 'checkCirculo' as const, fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro }
        : { texto: 'Más pantalla', icono: 'espera' as const, fondo: palette.ambarClaro, color: palette.ambarOscuro };

  useEffect(() => {
    if (reducido) return;
    const anim = Animated.parallel([
      Animated.timing(entrada, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(llenado, {
        toValue: 1,
        duration: 700,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // anima un ancho
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [entrada, llenado, reducido]);

  return (
    <Animated.View
      style={[
        styles.detalle,
        {
          opacity: entrada,
          transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
        },
      ]}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${d.nombre}, ${d.actividad}. ${d.real} minutos de actividad real y ${d.pantalla} de pantalla. ${
        total === 0 ? 'Sin registro ese día.' : masActividad ? 'Más actividad que pantalla.' : 'Más pantalla que actividad.'
      }`}
    >
      <View style={styles.detalleCabecera}>
        <View style={{ flexShrink: 1 }}>
          <Text style={[textTutor.h3, { color: palette.tinta }]}>{d.nombre}</Text>
          <Text style={[textTutor.cuerpoMedio, { color: palette.gris }]}>{d.actividad}</Text>
        </View>
        <View style={[styles.veredicto, { backgroundColor: veredicto.fondo }]}>
          <Icono nombre={veredicto.icono} color={veredicto.color} tamano={13} />
          <Text style={[textTutor.etiqueta, { color: veredicto.color }]}>{veredicto.texto}</Text>
        </View>
      </View>

      <View style={styles.cifras}>
        <Cifra valor={d.real} etiqueta="actividad real" color={palette.verdeOscuro} />
        <Cifra valor={d.pantalla} etiqueta="pantalla" color={palette.lilaOscuro} />
      </View>

      {/* Barra de proporción: cuánto del tiempo fue actividad real vs pantalla */}
      <View style={[styles.proporcion, total === 0 && { backgroundColor: palette.campo }]}>
        <Animated.View
          style={[
            styles.proporcionActividad,
            {
              width: llenado.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', `${Math.round(proporcion * 100)}%`],
              }),
            },
          ]}
        />
      </View>
    </Animated.View>
  );
}

function Cifra({ valor, etiqueta, color }: { valor: number; etiqueta: string; color: string }) {
  return (
    <View style={styles.cifra}>
      <View style={styles.cifraFila}>
        <View style={[styles.punto, { backgroundColor: color }]} />
        <NumeroAnimado valor={valor} sufijo=" min" duracion={700} style={[textTutor.cifra, { color: palette.tinta }]} />
      </View>
      <Text style={[textTutor.mini, { color: palette.gris }]}>{etiqueta}</Text>
    </View>
  );
}

function Leyenda({ color, texto }: { color: string; texto: string }) {
  return (
    <View style={styles.leyendaItem}>
      <View style={[styles.punto, { backgroundColor: color }]} />
      <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grafico: { height: ALTO + 40, justifyContent: 'flex-end' },
  // Líneas guía: 120, 60 y 0 minutos, alineadas con la altura de las barras.
  guias: { position: 'absolute', left: 0, right: 0, top: 0, height: ALTO + 8, justifyContent: 'space-between' },
  guiaFila: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  guiaTexto: { ...textTutor.mini, fontSize: 11, color: palette.gris, width: 24, textAlign: 'right' },
  guiaLinea: { flex: 1, height: 1, backgroundColor: palette.campo },
  columnas: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 28 },
  columna: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: space.xs + 2,
    paddingTop: space.sm,
    paddingBottom: space.xs,
    borderRadius: radius.md,
    minHeight: touch.min,
  },
  // Fondo suave detrás del día elegido (además del color del texto: no depende solo del color).
  columnaElegida: { backgroundColor: palette.verdeClaro },
  barras: { height: ALTO, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  barra: { flex: 1, width: 12, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  leyenda: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
  leyendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.fondo,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  punto: { width: 10, height: 10, borderRadius: 5 },
  detalle: {
    backgroundColor: palette.fondo,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.md,
  },
  detalleCabecera: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  veredicto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  cifras: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl },
  cifra: { gap: 2 },
  cifraFila: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  // Pista morada (pantalla) con relleno verde (actividad): los dos colores ≥ 3:1 sobre el fondo.
  proporcion: { height: 12, borderRadius: 6, backgroundColor: palette.lila, overflow: 'hidden' },
  // Separador blanco entre los dos tramos: verde y morado tienen poco contraste entre sí (1.4:1),
  // pero cada uno sí contra el blanco (≥ 3.7:1), así el límite se ve claro (WCAG 1.4.11).
  proporcionActividad: {
    height: '100%',
    backgroundColor: palette.verdeOscuro,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    borderRightWidth: 3,
    borderRightColor: palette.blanco,
  },
});
