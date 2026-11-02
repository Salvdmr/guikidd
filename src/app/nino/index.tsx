import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { EncabezadoNino } from '@/components/nino/EncabezadoNino';
import { TiempoActivo } from '@/components/nino/TiempoActivo';
import { PremioPorAbrir } from '@/components/nino/PremioPorAbrir';
import { Icono } from '@/components/ui/Icono';
import { Flotar } from '@/components/ui/Animados';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { TarjetaMision } from '@/components/nino/TarjetaMision';
import { MisionEnCurso } from '@/components/nino/MisionEnCurso';
import { ResumenNivel } from '@/components/nino/ResumenNivel';
import { useAbrirSelectorNino } from '@/components/nino/SelectorNino';
import { useFamilia } from '@/lib/familia';
import { calcularNivel } from '@/lib/progreso';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { Mision } from '@/lib/datos';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/** Pantalla 2 — Misiones del niño. */
export default function MisionesNino() {
  const router = useRouter();
  const abrirSelector = useAbrirSelectorNino();
  const { tutor, ninoActivo: nino, misionesDeHoy } = useFamilia();

  // Solo lo que le toca hoy (más lo enviado y lo pendiente): menos carga para el niño.
  const misiones = misionesDeHoy(nino.id);
  // Tarjeta grande: la misión en curso o, si no hay, la próxima por empezar. No depende del orden.
  const destacada =
    misiones.find((m) => m.estado === 'en_curso') ?? misiones.find((m) => m.estado === 'disponible');
  // A la vista solo lo que puede hacer ahora; lo que espera al tutor y lo cumplido va plegado abajo.
  const paraHoy = misiones.filter((m) => (m.estado === 'disponible' || m.estado === 'en_curso') && m.id !== destacada?.id);
  const esperando = misiones.filter((m) => m.estado === 'enviada');
  const cumplidas = misiones.filter((m) => m.estado === 'aprobada');
  const nivel = calcularNivel(nino.xp);

  const abrir = (id: number) =>
    router.push({ pathname: '/mision-nino', params: { id: String(id) } });

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* Encabezado sutil: mismo diseño que el del tutor (sin logo, "Cambiar niño" discreto) */}
      <EncabezadoNino
        titulo={`¡Hola, ${nino.nombre}! 🚀`}
        tituloAccesible={`¡Hola, ${nino.nombre}!`}
        bajada="¿Qué aventura completaremos hoy?"
      />

      {/* Premio esperando: el tutor aprobó y falta abrirlo */}
      <PremioPorAbrir />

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

      {/* Para hoy: solo lo que puede hacer ahora */}
      <View style={styles.lista}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          {destacada ? 'Más para hoy' : 'Para hoy'}
        </Text>
        {paraHoy.length === 0 ? (
          <Text style={[textNino.cuerpo, styles.vacio]}>
            {destacada ? '¡Empieza por tu aventura de arriba! Tú puedes.' : 'Ya no te quedan misiones por hacer hoy. ¡Bien hecho!'}
          </Text>
        ) : (
          paraHoy.map((m) => <TarjetaMision key={m.id} mision={m} onAbrir={() => abrir(m.id)} />)
        )}
      </View>

      {/* Lo demás, plegado: no compite con lo que toca hacer */}
      {esperando.length > 0 && (
        <Plegable titulo={`Esperando a ${tutor.nombre}`} icono="espera" color={palette.ambarOscuro} misiones={esperando} onAbrir={abrir} />
      )}
      {cumplidas.length > 0 && (
        <Plegable titulo="Cumplidas hoy" icono="checkCirculo" color={palette.esmeraldaOscuro} misiones={cumplidas} onAbrir={abrir} />
      )}
    </Screen>
  );
}

/** Franja plegada ("Cumplidas hoy (2)"): se abre con un toque para ver esas misiones. */
function Plegable({
  titulo,
  icono,
  color,
  misiones,
  onAbrir,
}: {
  titulo: string;
  icono: 'espera' | 'checkCirculo';
  color: string;
  misiones: Mision[];
  onAbrir: (id: number) => void;
}) {
  const reducido = useReducedMotion();
  const [abierto, setAbierto] = useState(false);
  const alternar = () => {
    if (!reducido) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(240, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity),
      );
    }
    setAbierto((v) => !v);
  };
  return (
    <View style={styles.lista}>
      <Pressable
        onPress={alternar}
        style={({ pressed }) => [styles.plegable, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        accessibilityLabel={`${titulo}: ${misiones.length} ${misiones.length === 1 ? 'misión' : 'misiones'}`}
        accessibilityHint={abierto ? 'Oculta estas misiones' : 'Muestra estas misiones'}
      >
        <Icono nombre={icono} color={color} tamano={16} />
        <Text style={[textNino.etiqueta, { color, flex: 1 }]}>
          {titulo} ({misiones.length})
        </Text>
        <View style={[styles.plegableFlecha, abierto && { transform: [{ rotate: '90deg' }] }]}>
          <Icono nombre="adelante" color={palette.tintaSuave} tamano={12} />
        </View>
      </Pressable>
      {abierto && misiones.map((m) => <TarjetaMision key={m.id} mision={m} onAbrir={() => onAbrir(m.id)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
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
  lista: { gap: space.md },
  plegable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
  },
  plegableFlecha: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vacio: { color: palette.gris, textAlign: 'center', paddingVertical: space.xl },
});
