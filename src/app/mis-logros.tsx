import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { TextoConCheck } from '@/components/ui/TextoConCheck';
import { ImagenInsignia, ImagenTrofeo, VentanaInsignia } from '@/components/nino/Logros';
import { useFamilia } from '@/lib/familia';
import { Insignia, insigniasDe, rachaDe, textoRacha } from '@/lib/estadisticas';
import { calcularNivel, NIVELES } from '@/lib/progreso';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';
import { FondoMotivos } from '@/components/nino/FondoMotivos';

/**
 * Mis logros: su rango actual, el camino de trofeos y las insignias por alcanzar y ganadas.
 * Todo sale de la bitácora y del XP. Lo que falta se muestra como meta, nunca como castigo:
 * lo ganado no se pierde. Primero lo que falta menos, para que siempre haya algo cerca.
 */
export default function MisLogros() {
  const router = useRouter();
  const { ninoActivo: nino, eventos } = useFamilia();
  const [abierta, setAbierta] = useState<Insignia | null>(null);

  const nivel = calcularNivel(nino.xp);
  const racha = rachaDe(eventos, nino.id);
  const insignias = insigniasDe(eventos, nino.id, nino.xp);
  const ganadas = insignias.filter((i) => i.lograda);
  const porAlcanzar = insignias
    .filter((i) => !i.lograda)
    .sort((a, b) => b.valor / b.objetivo - a.valor / a.objetivo);
  const faltan = nivel.xpSiguienteNivel ? nivel.xpSiguienteNivel - nivel.xpActual : 0;

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/nino/premios'));

  return (
    <Screen scroll decoracion={<FondoMotivos />} contenidoStyle={styles.contenido}>
      <VentanaInsignia insignia={abierta} onCerrar={() => setAbierta(null)} />

      <Pressable onPress={volver} style={styles.volver} accessibilityRole="button" accessibilityLabel="Volver">
        <Icono nombre="atras" color={palette.lilaOscuro} tamano={14} />
        <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Volver</Text>
      </Pressable>

      <Text style={[textNino.h1, { color: palette.tinta }]} accessibilityRole="header">
        Mis logros
      </Text>

      {/* Rango actual */}
      <LinearGradient colors={[palette.estandarteFranja, palette.estandarteFranjaFin]} style={styles.rango}>
        <View style={styles.rangoFila}>
          <ImagenTrofeo nivel={nivel.nivel} alcanzado tamano={72} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[textNino.etiqueta, { color: palette.estandarteTitulo }]}>Nivel {nivel.nivel}</Text>
            <Text style={[textNino.h2, { color: palette.blanco }]}>{nivel.nombre}</Text>
          </View>
        </View>
        <ProgressBar
          progreso={nivel.progreso}
          color={palette.ambarBorde}
          fondo={palette.blancoTenue}
          alto={8}
          etiquetaAccesible="Avance hacia el siguiente rango"
        />
        <Text style={[textNino.etiqueta, { color: palette.ambarBorde }]}>
          {nivel.siguienteNombre ? `Te faltan ${faltan} XP para ${nivel.siguienteNombre}` : '¡Llegaste al rango más alto!'}
        </Text>
        <View style={styles.cifras}>
          <Text style={[textNino.etiqueta, { color: palette.blanco }]}>
            {ganadas.length} de {insignias.length} insignias
          </Text>
          <Text style={[textNino.etiqueta, { color: palette.blanco }]}>{textoRacha(racha)}</Text>
        </View>
      </LinearGradient>

      {/* Por alcanzar */}
      <View style={styles.seccion}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          Por alcanzar
        </Text>
        {porAlcanzar.length === 0 ? (
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>¡Ya tienes todas las insignias!</Text>
        ) : (
          porAlcanzar.map((i) => (
            <Pressable
              key={i.id}
              onPress={() => setAbierta(i)}
              style={({ pressed }) => [styles.fila, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={`${i.titulo}. ${i.meta}. Llevas ${i.avance}. Toca para saber más`}
            >
              <ImagenInsignia insignia={i} tamano={56} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[textNino.h3, { color: palette.tinta }]}>{i.titulo}</Text>
                <Text style={[textNino.cuerpo, { color: palette.gris }]}>{i.meta}</Text>
                <View style={styles.avance}>
                  <View style={{ flex: 1 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                    <ProgressBar progreso={i.valor / i.objetivo} color={palette.lilaOscuro} alto={8} etiquetaAccesible={i.titulo} />
                  </View>
                  <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>{i.avance}</Text>
                </View>
              </View>
            </Pressable>
          ))
        )}
      </View>

      {/* Ganadas */}
      {ganadas.length > 0 && (
        <View style={styles.seccion}>
          <View style={{ gap: 2 }}>
            <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
              Mis insignias
            </Text>
            <Text style={[textNino.cuerpo, { color: palette.gris }]}>Son tuyas para siempre.</Text>
          </View>
          <View style={styles.rejilla}>
            {ganadas.map((i) => (
              <Pressable
                key={i.id}
                onPress={() => setAbierta(i)}
                style={({ pressed }) => [styles.ganada, pressed && { transform: [{ scale: 0.96 }] }]}
                accessibilityRole="button"
                accessibilityLabel={`${i.titulo}: lograda. Toca para saber más`}
              >
                <ImagenInsignia insignia={i} tamano={64} />
                <Text style={[textNino.etiqueta, styles.centro, { color: palette.tinta }]}>{i.titulo}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Camino de trofeos: un trofeo por rango */}
      <View style={styles.seccion}>
        <View style={{ gap: 2 }}>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            Mis trofeos
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>Cada misión te da XP y el XP sube tu rango.</Text>
        </View>
        <View style={styles.camino}>
          {NIVELES.map((n) => {
            const alcanzado = nivel.nivel >= n.nivel;
            const actual = nivel.nivel === n.nivel;
            return (
              <View
                key={n.nivel}
                style={[styles.trofeo, actual && styles.trofeoActual]}
                accessible
                accessibilityLabel={`Nivel ${n.nivel}, ${n.nombre}: ${actual ? 'aquí estás' : alcanzado ? 'logrado' : `desde ${n.xpDesde} XP`}`}
              >
                <ImagenTrofeo nivel={n.nivel} alcanzado={alcanzado} tamano={48} />
                <View style={{ flex: 1 }}>
                  <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{n.nombre}</Text>
                  {actual ? (
                    <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Aquí estás</Text>
                  ) : alcanzado ? (
                    <View style={{ alignItems: 'flex-start' }}>
                      <TextoConCheck color={palette.esmeraldaOscuro} style={textNino.etiqueta}>
                        Logrado
                      </TextoConCheck>
                    </View>
                  ) : (
                    <View style={styles.bloqueado}>
                      <Icono nombre="nuevo" color={palette.gris} tamano={12} />
                      <Text style={[textNino.etiqueta, { color: palette.gris }]}>Desde {n.xpDesde} XP</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  volver: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, alignSelf: 'flex-start', minHeight: touch.min, paddingRight: space.md },
  rango: { gap: space.sm + 2, padding: space.md + 2, borderRadius: radius.lg, ...sombra },
  rangoFila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cifras: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm },
  seccion: { gap: space.sm + 2 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
    borderRadius: radius.lg,
  },
  avance: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  ganada: {
    flexGrow: 1,
    flexBasis: 100,
    alignItems: 'center',
    gap: space.xs,
    minHeight: touch.min,
    padding: space.sm + 2,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
    borderRadius: radius.md,
  },
  camino: { gap: space.sm },
  trofeo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.sm + 2,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
    borderRadius: radius.md,
  },
  trofeoActual: { borderWidth: 2, borderColor: palette.lilaOscuro, backgroundColor: palette.lilaClaro },
  bloqueado: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
