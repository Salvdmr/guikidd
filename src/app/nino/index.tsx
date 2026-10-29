import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { EncabezadoNino } from '@/components/nino/EncabezadoNino';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { TiempoActivo } from '@/components/nino/TiempoActivo';
import { Icono } from '@/components/ui/Icono';
import { Flotar } from '@/components/ui/Animados';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { TarjetaMision } from '@/components/nino/TarjetaMision';
import { MisionEnCurso } from '@/components/nino/MisionEnCurso';
import { ResumenNivel } from '@/components/nino/ResumenNivel';
import { useAbrirSelectorNino } from '@/components/nino/SelectorNino';
import { useFamilia } from '@/lib/familia';
import { calcularNivel } from '@/lib/progreso';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

type Filtro = 'todas' | 'en_curso';

/** Pantalla 2 — Misiones del niño. */
export default function MisionesNino() {
  const router = useRouter();
  const abrirSelector = useAbrirSelectorNino();
  const { ninoActivo: nino, misionesDeHoy, misionActivaDe } = useFamilia();
  const [filtro, setFiltro] = useState<Filtro>('todas');

  // Solo lo que le toca hoy (más lo enviado y lo pendiente): menos carga para el niño.
  const misiones = misionesDeHoy(nino.id);
  const enCurso = misiones.filter((m) => m.estado === 'en_curso' || m.estado === 'enviada');
  // Tarjeta grande: la misión en curso o, si no hay, la próxima por empezar. No depende del orden.
  const destacada =
    misiones.find((m) => m.estado === 'en_curso') ?? misiones.find((m) => m.estado === 'disponible');
  // La destacada no se repite en la lista de abajo.
  const visibles = (filtro === 'en_curso' ? enCurso : misiones).filter((m) => m.id !== destacada?.id);
  const activa = misionActivaDe(nino.id);
  const nivel = calcularNivel(nino.xp);

  const abrir = (id: number) =>
    router.push({ pathname: '/nino/mision/[id]', params: { id: String(id) } });

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* Encabezado sutil: mismo diseño que el del tutor (sin logo, "Cambiar niño" discreto) */}
      <EncabezadoNino
        titulo={`¡Hola, ${nino.nombre}! 🚀`}
        tituloAccesible={`¡Hola, ${nino.nombre}!`}
        bajada="¿Qué aventura completaremos hoy?"
      />

      {/* Si está usando su tiempo libre, el reloj queda a un toque */}
      <TiempoActivo />

      {/*
        Tu energía digital, en dos franjas apiladas para que nada se monte (WCAG 1.4.10):
        arriba los minutos ganados; abajo el nivel, la XP y su barra de progreso.
      */}
      <Pressable
        onPress={() => router.navigate('/nino/premios')}
        style={({ pressed }) => [styles.energia, pressed && { opacity: 0.9 }]}
        accessibilityRole="button"
        accessibilityLabel={`Tu energía digital: ${nino.minutos} minutos ganados. Nivel ${nivel.nivel}, ${nivel.nombre}. ${
          nivel.xpSiguienteNivel ? `${nivel.xpActual} de ${nivel.xpSiguienteNivel} XP` : `${nivel.xpActual} XP`
        }.`}
        accessibilityHint="Abre tus premios"
      >
        {/* Franja 1: minutos ganados */}
        <View style={styles.energiaFila}>
          <Flotar style={styles.moneda}>
            <Text style={{ fontSize: 26 }}>🪙</Text>
          </Flotar>
          <View style={styles.energiaTextos}>
            <Text style={styles.sobretitulo}>TU ENERGÍA DIGITAL</Text>
            <View style={styles.cifra}>
              <NumeroAnimado valor={nino.minutos} style={[textNino.display, styles.minutos]} />
              <Text style={[textNino.etiqueta, { color: palette.ambarMedio }]}>min ganados</Text>
            </View>
          </View>
        </View>

        <View style={styles.separador} />

        {/* Franja 2: nivel y experiencia (mismo resumen que en Premios) */}
        <ResumenNivel xp={nino.xp} />
      </Pressable>

      {destacada && <MisionEnCurso key={destacada.id} mision={destacada} onAbrir={() => abrir(destacada.id)} />}

      {/* Filtros */}
      <View style={styles.filtros} accessibilityRole="tablist">
        <BotonFiltro activo={filtro === 'todas'} texto={`Todas (${misiones.length})`} onPress={() => setFiltro('todas')} />
        <BotonFiltro
          activo={filtro === 'en_curso'}
          texto={`En curso (${enCurso.length})`}
          onPress={() => setFiltro('en_curso')}
        />
      </View>

      {/* Lista */}
      <View style={styles.lista}>
        {visibles.length === 0 && (
          <Text style={[textNino.cuerpo, styles.vacio]}>
            {destacada?.estado === 'en_curso'
              ? 'Tu misión en curso está arriba. ¡Tú puedes!'
              : 'No tienes más misiones aquí. ¡Elige una aventura!'}
          </Text>
        )}
        {visibles.map((m) => (
          <TarjetaMision key={m.id} mision={m} onAbrir={() => abrir(m.id)} />
        ))}
      </View>

      {/* Mini reproductor de la misión activa */}
      {activa && (
        <Pressable
          onPress={() => abrir(activa.id)}
          style={styles.mini}
          accessibilityRole="button"
          accessibilityLabel={`En progreso: ${activa.titulo}`}
        >
          <View style={styles.marca}>
            <View style={styles.miniIcono}>
              <Text style={{ fontSize: 17 }}>{activa.icono}</Text>
            </View>
            <View style={{ flexShrink: 1 }}>
              <Text style={[textNino.mini, { color: palette.lilaOscuro, letterSpacing: 0.6 }]}>● EN PROGRESO</Text>
              <Text style={[textNino.cuerpoBold, { color: palette.tinta }]} numberOfLines={1}>
                {activa.titulo}
              </Text>
            </View>
          </View>
          <View style={styles.miniFlecha}>
            <Icono nombre="adelante" color={palette.lilaOscuro} tamano={12} />
          </View>
        </Pressable>
      )}
    </Screen>
  );
}

function BotonFiltro({ activo, texto, onPress }: { activo: boolean; texto: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: activo }}
      style={[styles.filtro, activo ? styles.filtroActivo : styles.filtroInactivo]}
    >
      {/* El filtro elegido lleva ✓ además del color (WCAG 1.4.1). */}
      <TextoConCheck activo={activo} color={activo ? palette.blanco : palette.tintaSuave} style={textNino.etiqueta}>
        {texto}
      </TextoConCheck>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  marca: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, flexShrink: 1 },
  energia: {
    gap: space.md,
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: palette.ambarSuave,
    padding: space.lg,
    ...sombra,
  },
  moneda: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: palette.ambarClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  energiaFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  energiaTextos: { flex: 1 },
  sobretitulo: { ...textNino.mini, color: palette.ambarOscuro, letterSpacing: 0.6 },
  // Número y "min ganados" en la misma línea base; si no caben, "min ganados" baja.
  cifra: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.sm },
  minutos: { color: palette.tinta, fontVariant: ['tabular-nums'] },
  separador: { height: 1, backgroundColor: palette.ambarSuave },
  filtros: { flexDirection: 'row', gap: space.sm },
  filtro: { minHeight: touch.min, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: 'center' },
  filtroActivo: { backgroundColor: palette.lilaOscuro },
  filtroInactivo: { backgroundColor: palette.blanco, borderWidth: 1, borderColor: palette.bordeControl },
  lista: { gap: space.md + 2 },
  vacio: { color: palette.gris, textAlign: 'center', paddingVertical: space.xl },
  mini: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.blanco,
    borderWidth: 2,
    borderColor: palette.lilaSuave,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.md,
    ...sombra,
  },
  miniIcono: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: palette.lila,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniFlecha: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
