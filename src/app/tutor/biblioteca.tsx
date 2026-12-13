import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { EncabezadoTutor, EtiquetaTutor, IndicadorModoTutor } from '@/components/tutor/Comunes';
import {PLANTILLAS, Plantilla } from '@/lib/datos';
import { useAviso } from '@/components/ui/Aviso';
import { webDisponible } from '@/lib/enlaceWeb';
import { colorCategoria, palette, radius, sombra, space, textTutor } from '@/theme/tokens';

/**
 * Pantalla 10 — Biblioteca de misiones sugeridas.
 * Tarjetas en filas de dos, con el mismo alto por fila y el pie siempre alineado abajo.
 * Con letra del sistema grande (o pantalla angosta) pasa a una sola columna (WCAG 1.4.10).
 */
export default function Biblioteca() {
  const router = useRouter();
  const aviso = useAviso();
  // Banco de la web dentro de la app: al añadir algo allá, "Listo" abre Nueva misión con ello cargado.
  const abrirWeb = () => {
    if (!webDisponible()) {
      aviso('🌐', 'La web de Guikidd todavía no está conectada. Pronto podrás traer más ideas desde ahí.');
      return;
    }
    router.push({ pathname: '/web-actividades', params: { origen: 'biblioteca' } });
  };
  const { width, fontScale } = useWindowDimensions();
  const columnas = fontScale > 1.25 || width < 340 ? 1 : 2;

  // Abre "Nueva misión" (pantalla propia, sobre las pestañas) con la plantilla ya cargada.
  const configurar = (plantilla: string) =>
    plantilla === 'nueva' ? router.push('/nueva-mision') : router.push({ pathname: '/nueva-mision', params: { plantilla } });

  // Agrupa las plantillas en filas: cada fila estira sus tarjetas al mismo alto.
  const filas: { plantilla: Plantilla; indice: number }[][] = [];
  PLANTILLAS.forEach((plantilla, indice) => {
    if (indice % columnas === 0) filas.push([]);
    filas[filas.length - 1].push({ plantilla, indice });
  });

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoTutor />

      <EncabezadoTutor titulo="Biblioteca de misiones" bajada="Elige una sugerida o crea una a medida." />

      {/* Actividades hechas en la web: el código de la tarjeta naranja les da el premio */}
      <Pressable
        onPress={() => router.push('/canjear-codigo')}
        style={({ pressed }) => [styles.codigo, pressed && { backgroundColor: palette.verdeClaro }]}
        accessibilityRole="button"
        accessibilityLabel="¿Terminaron algo en la web? Canjear código"
        accessibilityHint="Para dar el premio de una actividad que terminaron en la web de Guikidd"
      >
        <View style={styles.codigoIcono}>
          <Icono nombre="ticket" color={palette.verdeOscuro} tamano={19} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[textTutor.etiqueta, { color: palette.tinta }]}>¿Terminaron algo en la web?</Text>
          <Text style={[textTutor.mini, { color: palette.gris }]}>Canjea el código de la tarjeta</Text>
        </View>
        <View style={styles.codigoBoton}>
          <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Canjear</Text>
        </View>
      </Pressable>

      <View style={styles.grilla}>
        {filas.map((fila, f) => (
          <View key={f} style={styles.fila}>
            {fila.map(({ plantilla, indice }) => (
              <TarjetaPlantilla key={plantilla.titulo} p={plantilla} onPress={() => configurar(String(indice))} />
            ))}
            {/* Si la última fila queda con una sola tarjeta, un hueco mantiene el mismo ancho */}
            {fila.length < columnas && <View style={styles.hueco} />}
          </View>
        ))}
      </View>

      <Pressable
        onPress={() => configurar('nueva')}
        style={({ pressed }) => [styles.crear, pressed && { backgroundColor: palette.verdeSuave }]}
        accessibilityRole="button"
        accessibilityLabel="Crear misión personalizada. Define tu propio desafío, horario y recompensa."
      >
        <View style={styles.crearIcono}>
          <Icono nombre="mas" color={palette.blanco} tamano={18} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textTutor.h3, { color: palette.tinta }]}>Crear misión personalizada</Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            Define tu propio desafío, horario y recompensa.
          </Text>
        </View>
        <Icono nombre="adelante" color={palette.verdeOscuro} tamano={14} />
      </Pressable>

      <Pressable
        onPress={abrirWeb}
        style={({ pressed }) => [styles.crear, pressed && { backgroundColor: palette.verdeSuave }]}
        accessibilityRole="link"
        accessibilityLabel={`Más ideas en la web de Guikidd. ${webDisponible() ? 'Banco de actividades seleccionadas.' : 'Muy pronto.'}`}
      >
        <View style={styles.crearIcono}>
          <Icono nombre="nuevo" color={palette.blanco} tamano={18} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textTutor.h3, { color: palette.tinta }]}>Más ideas en la web</Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            {webDisponible() ? 'Banco de actividades seleccionadas por Guikidd.' : 'Muy pronto: banco de actividades de Guikidd.'}
          </Text>
        </View>
        <Icono nombre="adelante" color={palette.verdeOscuro} tamano={14} />
      </Pressable>
    </Screen>
  );
}

/**
 * Tarjeta de plantilla, igual en todas:
 *  1. Ícono.
 *  2. Categoría (texto pequeño) + título + descripción.
 *  3. Pie abajo con las pastillas de premio: XP ámbar y minutos verde (mismos colores de toda la app).
 */
function TarjetaPlantilla({ p, onPress }: { p: Plantilla; onPress: () => void }) {
  // Teñida con el color de su tipo (mismo código que en Nueva misión)
  const t = colorCategoria[p.categoria];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.plantilla,
        { backgroundColor: t.fondo, borderColor: pressed ? t.fuerte : t.borde },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${p.titulo}. ${p.subtitulo}. Categoría ${p.categoria}. Da ${p.xp} XP y ${p.minutos} minutos.`}
    >
      <IconoCategoria icono={p.icono} categoria={p.categoria} fondoBlanco />
      <View style={styles.textos}>
        <Text style={[textTutor.mini, { color: t.texto }]}>{p.categoria}</Text>
        <Text style={[textTutor.h3, { color: palette.tinta }]}>{p.titulo}</Text>
        <Text style={[textTutor.cuerpo, { color: palette.gris }]}>{p.subtitulo}</Text>
      </View>
      {/* marginTop: 'auto' empuja el pie al fondo: todas las tarjetas de la fila lo alinean */}
      <View style={styles.pie}>
        <EtiquetaTutor texto={`+${p.xp} XP`} fondo={palette.ambarClaro} color={palette.ambarOscuro} />
        <EtiquetaTutor texto={`+${p.minutos} min`} fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  codigo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    backgroundColor: palette.blanco,
    ...sombra,
    shadowOpacity: 0.06,
  },
  codigoIcono: { width: 44, height: 44, borderRadius: 14, backgroundColor: palette.verdeClaro, alignItems: 'center', justifyContent: 'center' },
  codigoBoton: { minHeight: 40, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: palette.verdeOscuro, justifyContent: 'center' },
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  grilla: { gap: space.md },
  // alignItems por defecto es 'stretch': las tarjetas de una fila quedan del mismo alto.
  fila: { flexDirection: 'row', gap: space.md },
  hueco: { flex: 1 },
  plantilla: {
    flex: 1,
    gap: space.md,
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    ...sombra,
  },
  icono: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { gap: 2 },
  pie: {
    marginTop: 'auto',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs + 2,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: palette.blancoVelado,
  },
  crear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md + 2,
    backgroundColor: palette.verdeClaro,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: palette.verdeOscuro,
    borderRadius: 24,
    padding: space.lg,
  },
  crearIcono: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
