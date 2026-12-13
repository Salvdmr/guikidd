import { useState } from 'react';
import { useRouter } from 'expo-router';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { EncabezadoNino } from '@/components/nino/EncabezadoNino';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { Personajes } from '@/components/brand/Personajes';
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
import { insigniasDe, rachaDe, textoRacha } from '@/lib/estadisticas';
import { claveDia, diasAtras, nombreDia, tiempoRelativo } from '@/lib/tiempo';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';
import { FondoMotivos } from '@/components/nino/FondoMotivos';

/**
 * Pantalla 6 — Mis premios: banco de tiempo libre, nivel, insignias y actividad reciente.
 * Usa los mismos formatos que Misiones: el nivel con el mismo resumen, los números que cuentan,
 * XP en ámbar y minutos en verde, y estados con ícono + texto.
 */
export default function Premios() {
  const aviso = useAviso();
  const router = useRouter();
  const { tutor, ninoActivo: nino, misionesDe, eventos, enviar } = useFamilia();
  const [canjeVisible, setCanjeVisible] = useState(false);

  // Todo sale de la bitácora: racha, insignias y actividad son reales.
  const racha = rachaDe(eventos, nino.id);
  const insignias = insigniasDe(eventos, nino.id, nino.xp);
  const logradas = insignias.filter((i) => i.lograda);
  // Actividad: lo que espera al tutor (arriba) y luego lo cumplido y el tiempo usado, de lo más nuevo a lo más viejo.
  const esperando = misionesDe(nino.id).filter((m) => m.estado === 'enviada');
  const historial = eventos
    // Un canje que devolvió todos sus minutos ("Terminé antes" de inmediato) no se muestra.
    .filter((e) => e.ninoId === nino.id && (e.tipo === 'aprobada' || (e.tipo === 'canje' && e.minutos > 0)))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 30);

  // Las apps con candado que eligió el tutor (o las de ejemplo si todavía no elige).
  const conCandado = !!nino.appsCandado?.length;
  const apps = conCandado ? nino.appsCandado! : APPS_OCIO;

  const canjear = (app: AppOcio) => {
    if (nino.minutos < app.costo) {
      aviso('💡', `Te faltan unos minutos. ¡Completa una misión rápida para recargar!`);
      return;
    }
    enviar({ tipo: 'canjearMinutos', ninoId: nino.id, minutos: app.costo, app: { nombre: app.nombre, icono: app.icono } });
    setCanjeVisible(false);
    aviso(
      '🔓',
      conCandado
        ? `¡Listo! Pídele a ${tutor.nombre} que te abra ${app.nombre} por ${app.costo} min en tu teléfono.`
        : `¡Disfruta ${app.nombre} por ${app.costo} min! Te quedan ${nino.minutos - app.costo} min.`,
    );
  };

  return (
    <Screen scroll decoracion={<FondoMotivos />} conPestanas contenidoStyle={styles.contenido}>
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
        {nino.minutos > 0 ? (
          <>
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
          </>
        ) : (
          // Sin minutos: no se ofrece "usar" (no hay qué usar); se muestra la meta, como invitación.
          <Pressable
            onPress={() => router.navigate('/nino')}
            style={({ pressed }) => [styles.botonMeta, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Completa una misión para ganar tiempo. Ir a mis misiones"
          >
            <Icono nombre="misiones" color={palette.lilaOscuro} tamano={16} />
            <Text style={[textNino.boton, { color: palette.lilaOscuro, flexShrink: 1, textAlign: 'center' }]}>
              Completa una misión para ganar tiempo
            </Text>
          </Pressable>
        )}
      </LinearGradient>

      {/* Nivel: el mismo resumen que en "Tu energía digital" */}
      <View style={styles.tarjeta}>
        <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
          Mi nivel
        </Text>
        <ResumenNivel xp={nino.xp} conMeta />
      </View>

      {/* Aquí solo el resumen: las insignias y trofeos tienen su propia pantalla */}
      <Pressable
        onPress={() => router.push('/mis-logros')}
        style={({ pressed }) => [styles.logros, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel={`Mis logros: tienes ${logradas.length} de ${insignias.length} insignias. ${textoRacha(racha)}. Ver mis logros`}
      >
        <View style={[styles.insigniaCirculo, { backgroundColor: palette.ambarClaro, marginBottom: 0 }]}>
          <Text style={{ fontSize: 24 }}>🔥</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.h3, { color: palette.tinta }]}>Mis logros</Text>
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>
            {logradas.length} de {insignias.length} insignias · {textoRacha(racha)}
          </Text>
        </View>
        <Icono nombre="adelante" color={palette.lilaOscuro} tamano={14} />
      </Pressable>

      {/* Lo que espera al tutor queda a la vista; lo demás, guardado en el historial desplegable */}
      <View style={styles.seccion}>
        {esperando.map((m) => (
          <FilaEsperando key={`m-${m.id}`} mision={m} tutorNombre={tutor.nombre} />
        ))}
        {esperando.length === 0 && historial.length === 0 ? (
          <View style={styles.vacio}>
            <Personajes ancho={120} adornos={false} />
            <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              Aún no terminas misiones. ¡Cuando envíes una, aparecerá aquí!
            </Text>
          </View>
        ) : (
          historial.length > 0 && <Historial eventos={historial} />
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
          {conCandado
            ? `Tus apps tienen candado. Ábrelas con tus minutos y ${tutor.nombre} te da el tiempo en el teléfono.`
            : 'Los minutos se descuentan de tu banco.'}
        </Text>
        <View style={{ gap: space.sm + 2, marginBottom: space.lg }}>
          {apps.map((app) => (
            <View key={app.id} style={styles.app}>
              <View style={styles.appIcono} accessible={false}>
                <Text style={{ fontSize: 24 }}>{app.icono}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{app.nombre}</Text>
                {conCandado ? (
                  <View style={styles.candado}>
                    <Icono nombre="candado" color={palette.lilaOscuro} tamano={12} />
                    <Text style={[textNino.mini, { color: palette.lilaOscuro }]}>Con candado</Text>
                  </View>
                ) : (
                  <Text style={[textNino.cuerpo, { color: palette.gris }]}>{app.categoria}</Text>
                )}
              </View>
              {nino.minutos >= app.costo ? (
                <Pressable
                  onPress={() => canjear(app)}
                  style={({ pressed }) => [styles.usar, pressed && { opacity: 0.85 }]}
                  accessibilityRole="button"
                  accessibilityLabel={conCandado ? `Abrir ${app.nombre} con ${app.costo} minutos` : `Usar ${app.costo} minutos en ${app.nombre}`}
                >
                  <Text style={[textNino.etiqueta, { color: palette.blanco }]}>{app.costo} min</Text>
                </Pressable>
              ) : (
                // Todavía no alcanza: se ve como meta (borde, sin relleno), no como botón listo.
                <View
                  style={styles.faltan}
                  accessible
                  accessibilityLabel={`${app.nombre}: cuesta ${app.costo} minutos. Te faltan ${app.costo - nino.minutos} minutos`}
                >
                  <Text style={[textNino.mini, { color: palette.lilaOscuro }]}>Te faltan</Text>
                  <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>{app.costo - nino.minutos} min</Text>
                </View>
              )}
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

/** "Hoy", "Ayer" o "Lunes 27 oct.". */
function nombreDelDia(fecha: Date, ahora = new Date()) {
  const clave = claveDia(fecha);
  if (clave === claveDia(ahora)) return 'Hoy';
  if (clave === claveDia(diasAtras(ahora, 1))) return 'Ayer';
  return `${nombreDia(fecha)} ${fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}`;
}

/**
 * Mi historial: plegado por defecto para no recargar la pantalla. Al abrirlo muestra lo cumplido
 * y el tiempo usado, agrupado por día, en filas compactas. Se abre suave (sin animar con "Reducir movimiento").
 */
function Historial({ eventos }: { eventos: Evento[] }) {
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

  const dias: { clave: string; nombre: string; eventos: Evento[] }[] = [];
  for (const e of eventos) {
    const fecha = new Date(e.fecha);
    const clave = claveDia(fecha);
    const ultimo = dias[dias.length - 1];
    if (ultimo?.clave === clave) ultimo.eventos.push(e);
    else dias.push({ clave, nombre: nombreDelDia(fecha), eventos: [e] });
  }

  return (
    <View style={styles.seccion}>
      <Pressable
        onPress={alternar}
        style={({ pressed }) => [styles.historial, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        accessibilityLabel={`Mi historial: ${eventos.length} actividades`}
        accessibilityHint={abierto ? 'Oculta tu historial' : 'Muestra tu historial'}
      >
        <View style={styles.historialIcono}>
          <Icono nombre="calendario" color={palette.lilaOscuro} tamano={16} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.h3, { color: palette.tinta }]}>Mi historial</Text>
          <Text style={[textNino.mini, { color: palette.gris }]}>
            {eventos.length === 1 ? '1 actividad' : `${eventos.length} actividades`}
          </Text>
        </View>
        <View style={[styles.historialFlecha, abierto && { transform: [{ rotate: '90deg' }] }]}>
          <Icono nombre="adelante" color={palette.tintaSuave} tamano={12} />
        </View>
      </Pressable>

      {abierto &&
        dias.map((d) => (
          <View key={d.clave} style={{ gap: space.xs + 2 }}>
            <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]} accessibilityRole="header">
              {d.nombre}
            </Text>
            <View style={styles.dia}>
              {d.eventos.map((e, i) => (
                <FilaHistorial key={e.id} evento={e} conLinea={i > 0} />
              ))}
            </View>
          </View>
        ))}
    </View>
  );
}

/** Algo que ya pasó, en una fila compacta: misión cumplida o tiempo libre usado. */
function FilaHistorial({ evento: e, conLinea }: { evento: Evento; conLinea: boolean }) {
  const canje = e.tipo === 'canje';
  const estado = canje ? `Usaste ${e.minutos} min` : `¡Cumplida! +${e.minutos} min`;
  const color = canje ? palette.lilaOscuro : palette.esmeraldaOscuro;
  return (
    <View style={[styles.filaHistorial, conLinea && styles.filaLinea]} accessible accessibilityLabel={`${e.titulo}. ${estado}`}>
      <IconoCategoria icono={e.icono} categoria={canje ? undefined : e.categoria} tamano={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[textNino.etiqueta, { color: palette.tinta }]}>{e.titulo}</Text>
        <View style={styles.estado}>
          <Icono nombre={canje ? 'juego' : 'checkCirculo'} color={color} tamano={13} />
          <Text style={[textNino.mini, { color, flexShrink: 1 }]}>{estado}</Text>
        </View>
      </View>
    </View>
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
  candado: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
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
    borderRadius: radius.pill,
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
  logros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md + 2,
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
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
  },
  actividad: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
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
  historial: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min + 12,
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md,
  },
  historialIcono: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historialFlecha: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dia: {
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    paddingHorizontal: space.md,
  },
  filaHistorial: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm + 2 },
  filaLinea: { borderTopWidth: 1, borderTopColor: palette.campo },
  actividadTextos: { flex: 1, gap: space.xs + 2 },
  estado: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs + 2 },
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
  faltan: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touch.min,
    paddingHorizontal: space.sm + 2,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
  },
  botonMeta: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 8,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
    backgroundColor: palette.blanco,
    marginTop: space.xs,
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
