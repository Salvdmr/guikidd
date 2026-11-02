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
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { ResumenNivel } from '@/components/nino/ResumenNivel';
import { TiempoActivo } from '@/components/nino/TiempoActivo';
import { PremioPorAbrir } from '@/components/nino/PremioPorAbrir';
import { useFamilia } from '@/lib/familia';
import { APPS_OCIO, AppOcio, Categoria, Evento, Mision } from '@/lib/datos';
import { Insignia as DatosInsignia, insigniasDe, rachaDe } from '@/lib/estadisticas';
import { tiempoRelativo } from '@/lib/tiempo';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';

/**
 * Pantalla 6 — Mis premios: banco de tiempo libre, nivel, insignias y actividad reciente.
 * Usa los mismos formatos que Misiones: el nivel con el mismo resumen, los números que cuentan,
 * XP en ámbar y minutos en verde, y estados con ícono + texto.
 */
export default function Premios() {
  const aviso = useAviso();
  const { tutor, ninoActivo: nino, misionesDe, eventos, enviar } = useFamilia();
  const [canjeVisible, setCanjeVisible] = useState(false);
  const [insigniasVisible, setInsigniasVisible] = useState(false);

  // Todo sale de la bitácora: racha, insignias y actividad son reales.
  const racha = rachaDe(eventos, nino.id);
  const insignias = insigniasDe(eventos, nino.id, nino.xp);
  const logradas = insignias.filter((i) => i.lograda);
  // Junto a la racha: las últimas logradas o, si aún no hay, las más cercanas de conseguir.
  const destacadas = (logradas.length > 0 ? logradas.slice(-2).reverse() : insignias.filter((i) => !i.lograda)).slice(0, 2);
  // Actividad: lo que espera al tutor (arriba) y luego lo cumplido y el tiempo usado, de lo más nuevo a lo más viejo.
  const esperando = misionesDe(nino.id).filter((m) => m.estado === 'enviada');
  const historial = eventos
    // Un canje que devolvió todos sus minutos ("Terminé antes" de inmediato) no se muestra.
    .filter((e) => e.ninoId === nino.id && (e.tipo === 'aprobada' || (e.tipo === 'canje' && e.minutos > 0)))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 8);

  const canjear = (app: AppOcio) => {
    if (nino.minutos < app.costo) {
      aviso('💡', `Te faltan unos minutos. ¡Completa una misión rápida para recargar!`);
      return;
    }
    enviar({ tipo: 'canjearMinutos', ninoId: nino.id, minutos: app.costo, app: { nombre: app.nombre, icono: app.icono } });
    setCanjeVisible(false);
    aviso('🎮', `¡Disfruta ${app.nombre} por ${app.costo} min! Te quedan ${nino.minutos - app.costo} min.`);
  };

  return (
    <Screen scroll conPestanas contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* Encabezado sutil: mismo diseño que en Misiones */}
      <EncabezadoNino titulo="Mis premios" bajada="Lo que ganaste con tus misiones." />

      <PremioPorAbrir />
      <TiempoActivo />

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
            <Text style={[textNino.cuerpo, { color: palette.gris }]}>
              Tienes {logradas.length} de {insignias.length}
            </Text>
          </View>
          <Pressable
            onPress={() => setInsigniasVisible(true)}
            style={styles.enlace}
            accessibilityRole="button"
            accessibilityLabel="Ver todas las insignias"
          >
            <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Ver todas</Text>
            <Icono nombre="adelante" color={palette.lilaOscuro} tamano={12} />
          </Pressable>
        </View>
        <View style={styles.insignias}>
          {/* La racha actual siempre va primero: se calcula con los días seguidos con misiones */}
          <Insignia
            emoji="🔥"
            fondo={palette.ambarClaro}
            titulo={racha === 1 ? '1 día' : `${racha} días`}
            detalle="de racha"
            color={palette.ambarOscuro}
          />
          {destacadas.map((i) => (
            <TarjetaInsignia key={i.id} insignia={i} />
          ))}
        </View>
      </View>

      {/* Actividad reciente: solo lo que ya hizo */}
      <View style={styles.seccion}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          Actividad reciente
        </Text>
        {esperando.length === 0 && historial.length === 0 ? (
          <View style={styles.vacio}>
            <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              Aún no terminas misiones. ¡Cuando envíes una, aparecerá aquí!
            </Text>
          </View>
        ) : (
          <>
            {esperando.map((m) => (
              <FilaEsperando key={`m-${m.id}`} mision={m} tutorNombre={tutor.nombre} />
            ))}
            {historial.map((e) => (
              <FilaEvento key={e.id} evento={e} />
            ))}
          </>
        )}
      </View>

      {/* Ventana con todas las insignias y cómo conseguirlas */}
      <Ventana visible={insigniasVisible} onCerrar={() => setInsigniasVisible(false)}>
        <View style={[styles.seccionCabecera, { marginBottom: space.sm }]}>
          <Text style={[textNino.h2, { color: palette.tinta, flexShrink: 1 }]} accessibilityRole="header">
            Todas mis insignias
          </Text>
          <Pressable
            onPress={() => setInsigniasVisible(false)}
            style={styles.cerrar}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={8}
          >
            <Icono nombre="cerrar" color={palette.tintaSuave} tamano={14} />
          </Pressable>
        </View>
        <Text style={[textNino.cuerpo, { color: palette.gris, marginBottom: space.md }]}>
          Las insignias celebran tu esfuerzo. Una vez que las ganas, son tuyas para siempre.
        </Text>
        <View style={{ gap: space.sm }}>
          {insignias.map((i) => (
            <FilaInsignia key={i.id} insignia={i} />
          ))}
        </View>
      </Ventana>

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
            Acuerdo familiar: cuando queden 2 minutos te avisaremos con una voz suave. Puedes pausar cuando quieras.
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

/** Insignia calculada: lograda (con color) o por lograr (con candado y su avance). */
function TarjetaInsignia({ insignia: i }: { insignia: DatosInsignia }) {
  return (
    <View
      style={styles.insignia}
      accessible
      accessibilityLabel={`Insignia ${i.titulo}: ${i.lograda ? 'lograda' : `por lograr, ${i.avance}`}`}
    >
      <View style={[styles.insigniaCirculo, { backgroundColor: i.lograda ? palette.lilaClaro : palette.campo }]}>
        <Text style={{ fontSize: 24, opacity: i.lograda ? 1 : 0.35 }}>{i.emoji}</Text>
      </View>
      <Text style={[textNino.cuerpoBold, styles.centro, { color: palette.tinta }]}>{i.titulo}</Text>
      {i.lograda ? (
        <Text style={[textNino.mini, styles.centro, { color: palette.lilaOscuro }]}>¡Lograda!</Text>
      ) : (
        <View style={styles.porLograr}>
          <Icono nombre="candado" color={palette.gris} tamano={11} />
          <Text style={[textNino.mini, { color: palette.gris }]}>{i.avance}</Text>
        </View>
      )}
    </View>
  );
}

/** Fila de la lista completa de insignias: cómo se consigue y si ya está lograda. */
function FilaInsignia({ insignia: i }: { insignia: DatosInsignia }) {
  return (
    <View
      style={styles.filaInsignia}
      accessible
      accessibilityLabel={`${i.titulo}. ${i.meta}. ${i.lograda ? 'Lograda' : `Por lograr: ${i.avance}`}`}
    >
      <View style={[styles.insigniaCirculo, { marginBottom: 0, backgroundColor: i.lograda ? palette.lilaClaro : palette.campo }]}>
        <Text style={{ fontSize: 22, opacity: i.lograda ? 1 : 0.35 }}>{i.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{i.titulo}</Text>
        <Text style={[textNino.cuerpo, { color: palette.gris }]}>{i.meta}</Text>
      </View>
      {i.lograda ? (
        <Icono nombre="checkCirculo" color={palette.esmeraldaOscuro} tamano={20} />
      ) : (
        <Text style={[textNino.mini, { color: palette.gris }]}>{i.avance}</Text>
      )}
    </View>
  );
}

/** Misión que espera al tutor (arriba de la actividad). */
function FilaEsperando({ mision: m, tutorNombre }: { mision: Mision; tutorNombre: string }) {
  return (
    <Fila
      icono={m.icono}
      categoria={m.categoria}
      titulo={m.titulo}
      estado={{ icono: 'espera', texto: `Esperando a ${tutorNombre}`, color: palette.ambarOscuro }}
      cuando={tiempoRelativo(m.actualizadaEn)}
      premios={[`+${m.xp} XP`, `+${m.minutos} min`]}
    />
  );
}

/** Algo que ya pasó: misión cumplida o tiempo libre usado. */
function FilaEvento({ evento: e }: { evento: Evento }) {
  return e.tipo === 'canje' ? (
    <Fila
      icono={e.icono}
      titulo={e.titulo}
      estado={{ icono: 'juego', texto: `Usaste ${e.minutos} min`, color: palette.lilaOscuro }}
      cuando={tiempoRelativo(e.fecha)}
    />
  ) : (
    <Fila
      icono={e.icono}
      categoria={e.categoria}
      titulo={e.titulo}
      estado={{ icono: 'checkCirculo', texto: '¡Cumplida!', color: palette.esmeraldaOscuro }}
      cuando={tiempoRelativo(e.fecha)}
      premios={[`+${e.xp} XP`, `+${e.minutos} min`]}
    />
  );
}

/** Fila de actividad: ícono, título, estado con ícono + texto, cuándo pasó y premios debajo. */
function Fila(p: {
  icono: string;
  categoria?: Categoria;
  titulo: string;
  estado: { icono: NombreIcono; texto: string; color: string };
  cuando: string;
  premios?: [string, string];
}) {
  return (
    <View
      style={styles.actividad}
      accessible
      accessibilityLabel={`${p.titulo}. ${p.estado.texto}. ${p.cuando}.${p.premios ? ` ${p.premios.join(' y ')}.` : ''}`}
    >
      <IconoCategoria icono={p.icono} categoria={p.categoria} tamano={44} />
      <View style={styles.actividadTextos}>
        <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{p.titulo}</Text>
        <View style={styles.estado}>
          <Icono nombre={p.estado.icono} color={p.estado.color} tamano={14} />
          <Text style={[textNino.mini, { color: p.estado.color }]}>{p.estado.texto}</Text>
          <Text style={[textNino.mini, { color: palette.gris }]}>· {p.cuando}</Text>
        </View>
        {p.premios && (
          // Mismos colores que en toda la app: XP ámbar, minutos verde
          <View style={styles.premios}>
            <Pastilla tipo="xp" texto={p.premios[0]} />
            <Pastilla tipo="minutos" texto={p.premios[1]} />
          </View>
        )}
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
  estado: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs + 2 },
  porLograr: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  filaInsignia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.fondo,
  },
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
