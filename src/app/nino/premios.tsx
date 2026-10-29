import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { EncabezadoNino } from '@/components/nino/EncabezadoNino';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { Pastilla } from '@/components/nino/Pastilla';
import { ResumenNivel } from '@/components/nino/ResumenNivel';
import { useFamilia } from '@/lib/familia';
import {APPS_OCIO, AppOcio, Mision } from '@/lib/datos';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/**
 * Pantalla 6 — Mis premios: banco de tiempo libre, nivel, insignias y actividad reciente.
 * Usa los mismos formatos que Misiones: el nivel con el mismo resumen, los números que cuentan,
 * XP en ámbar y minutos en verde, y estados con ícono + texto.
 */
export default function Premios() {
  const aviso = useAviso();
  const { tutor, ninoActivo: nino, misionesDe, enviar } = useFamilia();
  const [canjeVisible, setCanjeVisible] = useState(false);

  const misiones = misionesDe(nino.id);
  const cumplidas = misiones.filter((m) => m.estado === 'aprobada').length;
  // Actividad real: solo lo que el niño ya hizo (enviado o aprobado), lo aprobado primero.
  const actividad = misiones
    .filter((m) => m.estado === 'aprobada' || m.estado === 'enviada')
    .sort((a, b) => (a.estado === b.estado ? 0 : a.estado === 'aprobada' ? -1 : 1));

  const canjear = (app: AppOcio) => {
    if (nino.minutos < app.costo) {
      aviso('💡', `Te faltan unos minutos. ¡Completa una misión rápida para recargar!`);
      return;
    }
    enviar({ tipo: 'canjearMinutos', ninoId: nino.id, minutos: app.costo });
    setCanjeVisible(false);
    aviso('🎮', `¡Disfruta ${app.nombre} por ${app.costo} min! Te quedan ${nino.minutos - app.costo} min.`);
  };

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* Encabezado sutil: mismo diseño que en Misiones */}
      <EncabezadoNino titulo="Mis premios" bajada="Lo que ganaste con tus misiones." />

      {/* Banco de tiempo libre */}
      <LinearGradient
        colors={[palette.ambarFondo, palette.ambarClaro, palette.ambarSuave]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banco}
      >
        <View style={styles.sobretitulo}>
          <Icono nombre="espera" color={palette.ambarOscuro} tamano={14} />
          <Text style={[textNino.mini, { color: palette.ambarOscuro, letterSpacing: 0.6 }]}>
            BANCO DE TIEMPO LIBRE
          </Text>
        </View>
        <View style={styles.saldoFila} accessible accessibilityLabel={`${nino.minutos} minutos disponibles para jugar o ver videos`}>
          <NumeroAnimado valor={nino.minutos} style={styles.saldo} />
          <Text style={styles.saldoUnidad}>min</Text>
        </View>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
          disponibles para jugar o ver videos
        </Text>
        <Pressable
          onPress={() => setCanjeVisible(true)}
          style={({ pressed }) => [styles.boton, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Usar mi tiempo libre"
        >
          <Icono nombre="juego" color={palette.blanco} tamano={18} />
          <Text style={[textNino.boton, { color: palette.blanco }]}>Usar mi tiempo</Text>
        </Pressable>
        <View style={styles.validado}>
          <Icono nombre="checkCirculo" color={palette.esmeraldaOscuro} tamano={14} />
          <Text style={[textNino.mini, { color: palette.esmeraldaOscuro }]}>Tiempo aprobado por {tutor.nombre}</Text>
        </View>
      </LinearGradient>

      {/* Nivel: el mismo resumen que en "Tu energía digital" */}
      <View style={styles.tarjeta}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          Mi nivel
        </Text>
        <ResumenNivel xp={nino.xp} conMeta />
      </View>

      {/* Insignias */}
      <View style={styles.seccion}>
        <View style={styles.seccionCabecera}>
          <View style={{ flexShrink: 1 }}>
            <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
              Mis insignias
            </Text>
            <Text style={[textNino.cuerpo, { color: palette.gris }]}>Tienes 4 de 12</Text>
          </View>
          <Pressable
            onPress={() => aviso('🏅', 'Las insignias celebran tu esfuerzo y constancia cada semana.')}
            style={styles.enlace}
            accessibilityRole="button"
            accessibilityLabel="Ver todas las insignias"
          >
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Ver todas</Text>
            <Icono nombre="adelante" color={palette.lilaOscuro} tamano={12} />
          </Pressable>
        </View>
        <View style={styles.insignias}>
          <Insignia emoji="🔥" fondo={palette.ambarClaro} titulo={`${nino.rachaDias} días`} detalle="de racha" color={palette.ambarOscuro} />
          <Insignia emoji="🚀" fondo={palette.lilaClaro} titulo={`${10 + cumplidas} misiones`} detalle="superadas" color={palette.lilaOscuro} />
          <Insignia emoji="🌿" fondo={palette.esmeraldaClaro} titulo="Explorador" detalle="al aire libre" color={palette.esmeraldaOscuro} />
        </View>
      </View>

      {/* Actividad reciente: solo lo que ya hizo */}
      <View style={styles.seccion}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          Actividad reciente
        </Text>
        {actividad.length === 0 ? (
          <View style={styles.vacio}>
            <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              Aún no terminas misiones. ¡Cuando envíes una, aparecerá aquí!
            </Text>
          </View>
        ) : (
          actividad.map((m) => <FilaActividad key={m.id} mision={m} />)
        )}
      </View>

      {/* Ventana para usar el tiempo */}
      <Ventana visible={canjeVisible} onCerrar={() => setCanjeVisible(false)}>
        <View style={[styles.seccionCabecera, { marginBottom: space.md }]}>
          <Pastilla tipo="ambar" texto={`Tu banco: ${nino.minutos} min`} style={{ flexShrink: 1 }} />
          <Pressable
            onPress={() => setCanjeVisible(false)}
            style={styles.cerrar}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={8}
          >
            <Icono nombre="cerrar" color={palette.tintaSuave} tamano={14} />
          </Pressable>
        </View>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          ¿En qué usas tu tiempo?
        </Text>
        <Text style={[textNino.cuerpo, { color: palette.gris, marginBottom: space.lg }]}>
          Los minutos se descuentan de tu banco.
        </Text>
        <View style={{ gap: space.sm + 2, marginBottom: space.lg }}>
          {APPS_OCIO.map((app) => (
            <View key={app.id} style={styles.app}>
              <View style={styles.appIcono} accessible={false}>
                <Text style={{ fontSize: 24 }}>{app.icono}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{app.nombre}</Text>
                <Text style={[textNino.cuerpo, { color: palette.gris }]}>{app.categoria}</Text>
              </View>
              <Pressable
                onPress={() => canjear(app)}
                style={({ pressed }) => [styles.usar, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel={`Usar ${app.costo} minutos en ${app.nombre}`}
              >
                <Text style={[textNino.etiqueta, { color: palette.blanco }]}>{app.costo} min</Text>
              </Pressable>
            </View>
          ))}
        </View>
        <View style={styles.acuerdo}>
          <Icono nombre="acuerdo" color={palette.esmeraldaOscuro} tamano={14} />
          <Text style={[textNino.cuerpo, { color: palette.esmeraldaOscuro, flex: 1 }]}>
            Acuerdo familiar: cuando queden 2 minutos te avisaremos con un sonido suave.
          </Text>
        </View>
      </Ventana>
    </Screen>
  );
}

/** Insignia: emoji + título corto + detalle. Mismo formato en todas; nunca parte una palabra. */
function Insignia(p: { emoji: string; fondo: string; titulo: string; detalle: string; color: string }) {
  return (
    <View style={styles.insignia} accessible accessibilityLabel={`Insignia: ${p.titulo} ${p.detalle}`}>
      <View style={[styles.insigniaCirculo, { backgroundColor: p.fondo }]}>
        <Text style={{ fontSize: 24 }}>{p.emoji}</Text>
      </View>
      <Text style={[textNino.cuerpoBold, styles.centro, { color: palette.tinta }]}>{p.titulo}</Text>
      <Text style={[textNino.mini, styles.centro, { color: p.color }]}>{p.detalle}</Text>
    </View>
  );
}

/** Estado de una actividad: ícono + texto (no solo color). */
const ESTADO_ACTIVIDAD: Record<'aprobada' | 'enviada', { icono: NombreIcono; texto: string; color: string }> = {
  aprobada: { icono: 'checkCirculo', texto: '¡Cumplida!', color: palette.esmeraldaOscuro },
  enviada: { icono: 'espera', texto: 'Esperando a', color: palette.ambarOscuro }, // + nombre del tutor
};

/** Fila de actividad: ícono, título, estado y premios debajo (así nunca se salen de la tarjeta). */
function FilaActividad({ mision: m }: { mision: Mision }) {
  const { tutor } = useFamilia();
  const base = ESTADO_ACTIVIDAD[m.estado === 'aprobada' ? 'aprobada' : 'enviada'];
  const e = m.estado === 'aprobada' ? base : { ...base, texto: `Esperando a ${tutor.nombre}` };
  return (
    <View
      style={styles.actividad}
      accessible
      accessibilityLabel={`${m.titulo}. ${e.texto}. ${m.xp} XP y ${m.minutos} minutos.`}
    >
      <View style={styles.actividadIcono}>
        <Text style={{ fontSize: 22 }}>{m.icono}</Text>
      </View>
      <View style={styles.actividadTextos}>
        <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{m.titulo}</Text>
        <View style={styles.estado}>
          <Icono nombre={e.icono} color={e.color} tamano={14} />
          <Text style={[textNino.mini, { color: e.color }]}>{e.texto}</Text>
        </View>
        {/* Mismos colores que en toda la app: XP ámbar, minutos verde */}
        <View style={styles.premios}>
          <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
          <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  banco: {
    borderRadius: 30,
    borderWidth: 2,
    borderColor: palette.ambarBorde,
    padding: space.lg + 4,
    alignItems: 'center',
    gap: space.sm,
    ...sombra,
  },
  sobretitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.blancoVelado,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  saldoFila: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs + 2 },
  saldo: {
    fontFamily: textNino.display.fontFamily,
    fontSize: 52,
    lineHeight: 60,
    color: palette.tinta,
    fontVariant: ['tabular-nums'],
  },
  saldoUnidad: { ...textNino.h2, color: palette.tinta },
  boton: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 8,
    borderRadius: radius.md,
    backgroundColor: palette.lilaOscuro,
    marginTop: space.xs,
  },
  validado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: palette.esmeraldaClaro,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
  },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.lg,
    gap: space.md,
    ...sombra,
  },
  seccion: { gap: space.md },
  seccionCabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: touch.min, paddingLeft: space.sm },
  // Las insignias se reparten en filas: con letra grande pasan a 2 o 1 por fila (sin partir palabras).
  insignias: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm + 2 },
  insignia: {
    flexGrow: 1,
    flexBasis: 100,
    alignItems: 'center',
    gap: 2,
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
  },
  insigniaCirculo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs + 2,
  },
  vacio: {
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.xl,
  },
  actividad: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md + 2,
  },
  actividadIcono: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actividadTextos: { flex: 1, gap: space.xs + 2 },
  estado: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  premios: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  cerrar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  app: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    backgroundColor: palette.fondo,
  },
  appIcono: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  usar: {
    backgroundColor: palette.lilaOscuro,
    borderRadius: radius.sm,
    paddingHorizontal: space.md + 2,
    minHeight: touch.min,
    justifyContent: 'center',
  },
  acuerdo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    backgroundColor: palette.esmeraldaFondo,
    borderRadius: radius.sm,
    padding: space.md,
  },
});
