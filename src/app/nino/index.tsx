import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { EstandarteExplorador } from '@/components/nino/EstandarteExplorador';
import { TiempoActivo } from '@/components/nino/TiempoActivo';
import { PremioPorAbrir } from '@/components/nino/PremioPorAbrir';
import { Icono } from '@/components/ui/Icono';
import { Personajes } from '@/components/brand/Personajes';
import { TarjetaMision } from '@/components/nino/TarjetaMision';
import { EntradaEscalonada } from '@/components/ui/Animados';
import { MisionEnCurso } from '@/components/nino/MisionEnCurso';
import { useFamilia } from '@/lib/familia';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { Mision } from '@/lib/datos';
import { palette, radius, space, textNino, touch } from '@/theme/tokens';
import { FondoMotivos } from '@/components/nino/FondoMotivos';
import { Boton } from '@/components/ui/Boton';

/** Pantalla 2 — Misiones del niño. */
export default function MisionesNino() {
  const router = useRouter();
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
  const sinNadaPorHacer = !destacada && paraHoy.length === 0;

  const abrir = (id: number) =>
    router.push({ pathname: '/mision-nino', params: { id: String(id) } });

  return (
    <Screen scroll decoracion={<FondoMotivos />} conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* Su personaje: reemplaza al saludo y a "Tu energía digital"; un toque abre sus premios */}
      <EstandarteExplorador
        titulo={`¡Hola, ${nino.nombre}!`}
        onPress={() => router.navigate('/nino/premios')}
        onAvatar={() => router.navigate('/nino/perfil')}
      />

      {/* Premio esperando: el tutor aprobó y falta abrirlo */}
      <PremioPorAbrir />

      {/* Si está usando su tiempo libre, el reloj queda a un toque */}
      <TiempoActivo />

      {destacada && <MisionEnCurso key={destacada.id} mision={destacada} onAbrir={() => abrir(destacada.id)} />}

      {/* Para hoy: solo lo que puede hacer ahora */}
      <View style={styles.lista}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          {destacada ? 'Más para hoy' : 'Para hoy'}
        </Text>
        {paraHoy.length === 0 && destacada ? (
          <Text style={[textNino.cuerpo, styles.vacio]}>¡Empieza por tu aventura de arriba! Tú puedes.</Text>
        ) : paraHoy.length === 0 ? (
          // Sin nada por hacer: si ya cumplió algo hoy se le felicita; si no, se le invita a empezar.
          // En los dos casos puede proponer una misión (nunca queda sin una acción).
          <View style={styles.vacioCaja}>
            <Personajes ancho={130} animo={esperando.length + cumplidas.length > 0 ? 'feliz' : 'normal'} adornos={false} />
            <Text style={[textNino.cuerpo, styles.vacioTexto]}>
              {esperando.length + cumplidas.length > 0
                ? '¡Terminaste tus misiones de hoy! Bien hecho.'
                : `Todavía no tienes misiones para hoy. ¿Se te ocurre una? Propónsela a ${tutor.nombre}.`}
            </Text>
            <Boton texto="Proponer una misión" onPress={() => router.push('/proponer-mision')} variante="secundario" icono="nuevo" />
          </View>
        ) : (
          paraHoy.map((m, i) => (
            <EntradaEscalonada key={m.id} indice={i}>
              <TarjetaMision mision={m} onAbrir={() => abrir(m.id)} />
            </EntradaEscalonada>
          ))
        )}
      </View>

      {/* Lo demás, plegado: no compite con lo que toca hacer */}
      {esperando.length > 0 && (
        <Plegable titulo={`Esperando a ${tutor.nombre}`} icono="espera" color={palette.ambarOscuro} misiones={esperando} onAbrir={abrir} />
      )}
      {cumplidas.length > 0 && (
        <Plegable titulo="Cumplidas hoy" icono="checkCirculo" color={palette.esmeraldaOscuro} misiones={cumplidas} onAbrir={abrir} />
      )}

      {/* Pedir o proponer una misión: siempre a mano (si no hay nada por hacer, el botón ya está arriba) */}
      {!sinNadaPorHacer && (
        <View style={styles.proponer}>
          <View style={styles.proponerFila}>
            <View style={styles.proponerIcono} accessible={false}>
              <Icono nombre="nuevo" color={palette.lilaOscuro} tamano={20} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[textNino.h3, { color: palette.tinta }]} accessibilityRole="header">
                ¿Quieres otra aventura?
              </Text>
              <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>
                Elige una idea o propón la tuya, y se la mandamos a {tutor.nombre}.
              </Text>
            </View>
          </View>
          <Boton
            texto="Pedir una misión"
            onPress={() => router.push('/proponer-mision')}
            variante="secundario"
            icono="nuevo"
            ancho
            accessibilityHint={`Eliges qué quieres hacer, ves ideas y se la mandas a ${tutor.nombre}`}
          />
        </View>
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
      {abierto &&
        misiones.map((m, i) => (
          <EntradaEscalonada key={m.id} indice={i}>
            <TarjetaMision mision={m} onAbrir={() => onAbrir(m.id)} />
          </EntradaEscalonada>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  lista: { gap: space.md },
  plegable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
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
  proponer: {
    gap: space.md,
    padding: space.md + 2,
    borderRadius: radius.lg,
    backgroundColor: palette.lilaClaro,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
  },
  proponerFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  proponerIcono: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vacioCaja: { gap: space.md, alignItems: 'center', paddingVertical: space.lg },
  vacioTexto: { color: palette.gris, textAlign: 'center' },
});
