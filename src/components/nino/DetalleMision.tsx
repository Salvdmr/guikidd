import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { IndicadorModoNino } from '@/components/nino/IndicadorModoNino';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Ventana } from '@/components/ui/Ventana';
import { Pastilla } from '@/components/nino/Pastilla';
import { AyudaMision } from '@/components/nino/AyudaMision';
import { avanceMision, useFamilia } from '@/lib/familia';
import { detenerVoz, leerEnVoz } from '@/lib/audioguia';
import { anunciar } from '@/lib/anunciar';
import { sonarFin, sonarPaso } from '@/lib/sonidos';
import { EstadoMision, Evidencia, Mision, Paso } from '@/lib/datos';
import { cuentaDe, guiaDe, prepararDe, textoParaEscuchar } from '@/lib/guias';
import { elegirFotoEvidencia, sacarFotoEvidencia, uriEvidencia } from '@/lib/evidencia';
import { colorCategoria, palette, radius, sombra, space, textNino, touch } from '@/theme/tokens';
import { Boton } from '@/components/ui/Boton';
import { CheckDibujado, RelojArena } from '@/components/ui/Animados';
import { FondoMotivos } from '@/components/nino/FondoMotivos';

/** "30 min" queda junto (espacio que no se corta): así "min" nunca queda solo en otra línea. */
const sinCorteEnMinutos = (texto: string) => texto.replace(/(\d+) (min|minutos)\b/g, '$1\u00A0$2');

/** Estado de la misión: ícono + texto corto (no solo color, WCAG 1.4.1). Mismos textos que las tarjetas. */
const ESTADOS: Record<EstadoMision, { icono: NombreIcono; texto: string; fondo: string; color: string }> = {
  disponible: { icono: 'nuevo', texto: 'Por empezar', fondo: palette.lilaClaro, color: palette.lilaOscuro },
  en_curso: { icono: 'play', texto: 'La estás haciendo', fondo: palette.lilaClaro, color: palette.lilaOscuro },
  enviada: { icono: 'espera', texto: 'Esperando a', fondo: palette.ambarClaro, color: palette.ambarOscuro }, // + nombre del tutor
  aprobada: { icono: 'checkCirculo', texto: '¡Cumplida!', fondo: palette.esmeraldaClaro, color: palette.esmeraldaOscuro },
};

/**
 * Pantalla 3 — Detalle de misión: audioguía, pasos, dato explorador y "Marcar como listo".
 * Mismo estilo que el resto del Modo Niño: sin emojis en los textos, estados con ícono + texto,
 * premios con pastillas (XP ámbar, minutos verde) y botones borde/relleno.
 * El niño puede DESHACER el envío mientras el tutor no lo haya revisado.
 */
export function DetalleMision({ mision: m, enPestana = false }: { mision: Mision; /** Dentro de la pestaña "En curso" (la barra ya cuida el borde de abajo). */ enPestana?: boolean }) {
  const router = useRouter();
  const { tutor, enviar } = useFamilia();
  const [enviadaVisible, setEnviadaVisible] = useState(false);
  // Si toca "Marcar como listo" con pasos sin marcar, se le pregunta (sin retarlo) antes de enviar.
  const [confirmarEnvio, setConfirmarEnvio] = useState(false);
  // Antes de enviar, el niño muestra lo que hizo: una foto o "se lo muestro en persona".
  const [pedirEvidencia, setPedirEvidencia] = useState(false);
  // Paso cuya guía "¿Cómo lo hago?" está abierta.
  const [pasoGuia, setPasoGuia] = useState<string | null>(null);
  const preparar = prepararDe(m);
  const [anchoMapa, setAnchoMapa] = useState(0);
  // Avance acumulado al llegar a cada paso (pasos hechos hasta ese, sobre el total).
  const porcentajeHasta = (i: number) => Math.round((100 * m.pasos.slice(0, i + 1).filter((p) => p.hecho).length) / Math.max(1, m.pasos.length));
  const avance = avanceMision(m);
  const enviada = m.estado === 'enviada';
  const aprobada = m.estado === 'aprobada';
  const bloqueada = enviada || aprobada;
  const indiceActual = m.pasos.findIndex((p) => !p.hecho);
  const e = m.estado === 'enviada' ? { ...ESTADOS.enviada, texto: `Esperando a ${tutor.nombre}` } : ESTADOS[m.estado];

  // Si el niño sale de la misión, la voz se calla.
  useEffect(() => () => detenerVoz(), [m.id]);

  // Salida del camino: antes de empezar, un botón; ya empezada y sin pasos hechos, la señal "¡En marcha!".
  const primerPaso = m.pasos.find((p) => !p.hecho);
  const sinEmpezar = m.estado === 'disponible' && avance.hechos === 0;
  const enMarcha = m.estado === 'en_curso' && avance.hechos === 0;
  const empezar = () => {
    enviar({ tipo: 'empezarMision', misionId: m.id });
    const texto = primerPaso ? `¡Vamos! Tu primer paso: ${primerPaso.texto}` : '¡Vamos!';
    anunciar(texto);
  };

  const pasosPendientes = m.pasos.filter((p) => !p.hecho).length;
  const pedirListo = () => {
    if (pasosPendientes > 0) setConfirmarEnvio(true);
    else abrirEvidencia();
  };

  const abrirEvidencia = () => {
    setConfirmarEnvio(false);
    setPedirEvidencia(true);
  };

  const marcarListo = (evidencia: Evidencia) => {
    setPedirEvidencia(false);
    enviar({ tipo: 'enviarMision', misionId: m.id, evidencia });
    setEnviadaVisible(true);
    // Mensaje de estado para VoiceOver (WCAG 4.1.3).
    anunciar(`¡Listo! Tu misión se envió a ${tutor.nombre}. Cuando la apruebe, ganas ${m.xp} XP y ${m.minutos} minutos.`);
  };

  const deshacer = () => {
    enviar({ tipo: 'deshacerEnvio', misionId: m.id });
    setEnviadaVisible(false);
    anunciar('Envío deshecho. Puedes seguir con tu misión.');
  };

  return (
    <Screen scroll decoracion={<FondoMotivos />} conPestanas={enPestana} contenidoStyle={styles.contenido}>
      <IndicadorModoNino />

      {/* Barra superior: volver a la izquierda y estado a la derecha */}
      <View style={styles.barra}>
        <Pressable
          onPress={() => router.navigate('/nino')}
          style={styles.volver}
          accessibilityRole="button"
          accessibilityLabel="Volver a misiones"
          hitSlop={8}
        >
          <Icono nombre="atras" color={palette.lilaOscuro} tamano={13} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Misiones</Text>
        </Pressable>
        <View style={[styles.estado, { backgroundColor: e.fondo }]} accessible accessibilityLabel={`Estado: ${e.texto}`}>
          <Icono nombre={e.icono} color={e.color} tamano={14} />
          <Text style={[textNino.mini, { color: e.color }]}>{e.texto}</Text>
        </View>
      </View>

      {/* Tarjeta principal */}
      <LinearGradient colors={[colorCategoria[m.categoria].fondo, palette.blanco]} style={styles.hero}>
        <View style={[styles.iconoGrande, { borderColor: colorCategoria[m.categoria].borde }]} accessible={false}>
          <Text style={{ fontSize: 40 }}>{m.icono}</Text>
        </View>
        <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
          {sinCorteEnMinutos(m.titulo)}
        </Text>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>{m.subtitulo}</Text>
        <View
          style={styles.premios}
          accessible
          accessibilityLabel={`Ganas ${m.xp} XP y ${m.minutos} minutos de pantalla`}
        >
          <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
          <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
        </View>
        <Boton
          texto="Escuchar instrucciones"
          onPress={() => leerEnVoz(m.audio)}
          variante="secundario"
          icono="parlante"
          ancho
          accessibilityLabel="Escuchar las instrucciones por voz"
        />
      </LinearGradient>

      {/* Pasos con el mismo código visual que la tarjeta "En curso": ✓ hecho · número actual · número pendiente */}
      <View style={styles.seccion}>
        <View>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            Pasos
          </Text>
          <Text style={[textNino.cuerpo, { color: palette.gris }]}>
            {bloqueada ? 'Ya no puedes cambiar los pasos.' : 'Toca un paso cuando lo termines.'}
          </Text>
        </View>

        {/* Pedir ayuda al tutor (mientras no esté aprobada), a mano antes de empezar el camino */}
        {m.estado !== 'aprobada' && <AyudaMision mision={m} />}


      </View>

      {/* Antes de empezar: lo que necesita tener a mano (lo va marcando) */}
      {!bloqueada && preparar.length > 0 && (
        <AntesDeEmpezar
          cosas={preparar}
          listos={m.preparados ?? []}
          onMarcar={(i) => enviar({ tipo: 'marcarPreparado', misionId: m.id, indice: i })}
        />
      )}

      {/* Salida del camino: empezar la misión (o la señal de que ya empezó) */}
      {sinEmpezar && (
        <Boton
          texto="¡Empezar misión!"
          onPress={empezar}
          // Ámbar: la salida se distingue de la meta ("Marcar como listo", en lila).
          variante="premio"
          icono="play"
          ancho
          estirar
          vibracion="exito"
          accessibilityHint="Marca que ya empezaste. Después toca cada paso cuando lo termines."
        />
      )}
      {enMarcha && primerPaso && <EnMarcha paso={primerPaso.texto} />}

      {/* Mapa: cada paso es una parada; el camino se pinta de verde hasta el último paso hecho */}
      <View style={styles.mapa} onLayout={(ev) => setAnchoMapa(ev.nativeEvent.layout.width)}>
        {m.pasos.map((p, i) => {
          const actual = !bloqueada && i === indiceActual;
          const izquierda = i % 2 === 0;
          return (
            <View key={p.id}>
            {i > 0 && (
              <Tramo ancho={anchoMapa} desde={(i - 1) % 2 === 0 ? 'izq' : 'der'} hasta={izquierda ? 'izq' : 'der'} pintado={m.pasos[i - 1].hecho} />
            )}
            {/* La parada y, en el espacio libre del zigzag, el avance logrado con este paso */}
            <View style={[styles.filaParada, !izquierda && styles.filaParadaDer]}>
            <View style={[styles.paso, styles.parada, p.hecho ? styles.pasoHecho : actual ? styles.pasoActual : styles.pasoPendiente]}>
            {/* "Estás aquí": la bandera salta sobre el paso que toca ahora */}
            {actual && <BanderaPaso lado={izquierda ? 'izq' : 'der'} />}
            <Pressable
              onPress={() => {
                enviar({ tipo: 'alternarPaso', misionId: m.id, pasoId: p.id });
                // Ding al completar un paso; escalera de notas si era el último (sin voz).
                if (!p.hecho && tutor.sonidos !== false) {
                  const quedan = m.pasos.filter((x) => !x.hecho && x.id !== p.id).length;
                  if (quedan === 0) sonarFin();
                  else sonarPaso();
                }
              }}
              disabled={bloqueada}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: p.hecho, disabled: bloqueada }}
              accessibilityLabel={`Paso ${i + 1}: ${p.texto}${p.hecho ? `. Llevas ${porcentajeHasta(i)}%` : ''}`}
              style={styles.pasoFila}
            >
              <View style={[styles.circulo, p.hecho ? styles.circuloHecho : actual ? styles.circuloActual : styles.circuloPendiente]}>
                {p.hecho ? (
                  <Icono nombre="check" color={palette.blanco} tamano={14} />
                ) : (
                  <Text style={[textNino.etiqueta, { color: actual ? palette.ambarProfundo : palette.lilaOscuro }]}>{i + 1}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[textNino.cuerpoBold, { color: p.hecho ? palette.tintaSuave : palette.tinta }]}>{p.texto}</Text>
                <Text
                  style={[
                    textNino.mini,
                    { color: p.hecho ? palette.esmeraldaOscuro : actual ? palette.lilaOscuro : palette.gris },
                  ]}
                >
                  {p.hecho ? 'Hecho' : actual ? 'Ahora' : 'Después'}
                </Text>
              </View>
            </Pressable>
            {/* Ayuda del paso: cuánto lleva (si tiene cantidad) y "¿Cómo lo hago?" */}
            {!p.hecho && !bloqueada && (guiaDe(p) || cuentaDe(p)) && (
              <AyudaPaso paso={p} onAbrir={() => setPasoGuia(p.id)} />
            )}
            </View>
            <PorcentajePaso valor={porcentajeHasta(i)} visible={p.hecho} />
            </View>
            </View>
          );
        })}

        {/* Último tramo hasta la meta: se pinta cuando están todos los pasos */}
        {m.pasos.length > 0 && (
          <Tramo ancho={anchoMapa} desde={(m.pasos.length - 1) % 2 === 0 ? 'izq' : 'der'} hasta="centro" pintado={m.pasos.every((p) => p.hecho)} />
        )}

        {/* La meta: bandera y la acción final según el estado */}
        <View style={styles.meta}>
          <View style={[styles.bandera, aprobada && { backgroundColor: palette.esmeraldaOscuro }]} accessible={false}>
            <Icono nombre={aprobada ? 'trofeo' : 'misiones'} color={palette.blanco} tamano={22} />
          </View>
          <Text style={[textNino.h3, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
            {aprobada ? '¡Llegaste a la meta!' : 'La meta'}
          </Text>
      {enviada ? (
        <View style={[styles.aviso, { backgroundColor: palette.ambarFondo, borderColor: palette.ambarSuave }]}>
          <View style={styles.avisoCabecera}>
            <RelojArena color={palette.ambarOscuro} tamano={20} />
            <Text style={[textNino.h3, { color: palette.ambarProfundo }]}>Esperando a {tutor.nombre}</Text>
          </View>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Cuando {tutor.nombre} la apruebe, abrirás tu premio:</Text>
          <View style={styles.premiosIzquierda}>
            <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
            <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
          </View>
          {/* Deshacer: solo mientras el tutor no la haya revisado */}
          <Boton
            texto="Deshacer envío"
            onPress={deshacer}
            variante="secundario"
            icono="deshacer"
            ancho
            accessibilityLabel="Deshacer envío"
            accessibilityHint={`La misión vuelve a tu lista para que sigas. Solo antes de que ${tutor.nombre} la revise.`}
          />
        </View>
      ) : aprobada ? (
        <View style={[styles.aviso, { backgroundColor: palette.esmeraldaFondo, borderColor: palette.esmeraldaBorde }]}>
          <View style={styles.avisoCabecera}>
            <Icono nombre="checkCirculo" color={palette.esmeraldaOscuro} tamano={18} />
            <Text style={[textNino.h3, { color: palette.esmeraldaOscuro }]}>¡Misión cumplida!</Text>
          </View>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>{tutor.nombre} la aprobó. Ya sumaste:</Text>
          <View style={styles.premiosIzquierda}>
            <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
            <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
          </View>
        </View>
      ) : (
        <Boton
          texto="Marcar como listo"
          onPress={pedirListo}
          icono="checkCirculo"
          ancho
          estirar
          vibracion="exito"
          accessibilityLabel="Marcar como listo"
          accessibilityHint={`Envía la misión a ${tutor.nombre} para que la revise`}
        />
      )}
        </View>
      </View>

      {/* Dato explorador */}
      <View style={styles.dato}>
        <View style={styles.datoIcono}>
          <Icono nombre="nuevo" color={palette.ambarOscuro} tamano={16} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.cuerpoBold, { color: palette.ambarProfundo }]}>Dato explorador</Text>
          <Text style={[textNino.cuerpo, { color: palette.ambarProfundo }]}>{m.dato}</Text>
        </View>
      </View>

      <Ventana visible={confirmarEnvio} onCerrar={() => setConfirmarEnvio(false)}>
        <View style={styles.confirmarEnvio}>
          <View style={styles.confirmarIcono} accessible={false}>
            <Icono nombre="misiones" color={palette.lilaOscuro} tamano={26} />
          </View>
          <Text style={[textNino.h2, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
            {pasosPendientes === 1 ? 'Te falta 1 paso' : `Te faltan ${pasosPendientes} pasos`}
          </Text>
          <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
            Si ya los hiciste, márcalos en el camino. ¿O quieres enviarla igual a {tutor.nombre}?
          </Text>
          <Boton texto="Seguir con mis pasos" onPress={() => setConfirmarEnvio(false)} icono="play" ancho />
          <Boton texto="Enviarla igual" onPress={abrirEvidencia} variante="secundario" icono="checkCirculo" ancho />
        </View>
      </Ventana>

      <GuiaPaso
        mision={m}
        paso={m.pasos.find((p) => p.id === pasoGuia) ?? null}
        numero={m.pasos.findIndex((p) => p.id === pasoGuia) + 1}
        onCerrar={() => setPasoGuia(null)}
      />

      <VentanaEvidencia
        visible={pedirEvidencia}
        mision={m}
        onCerrar={() => setPedirEvidencia(false)}
        onEnviar={marcarListo}
      />

      <VentanaEnviada
        visible={enviadaVisible}
        mision={m}
        onCerrar={() => setEnviadaVisible(false)}
        onVolver={() => {
          setEnviadaVisible(false);
          router.navigate('/nino');
        }}
        onDeshacer={deshacer}
      />
    </Screen>
  );
}

/**
 * "Antes de empezar": lo que el niño necesita tener a mano. Cada cosa es una casilla de 48 pt.
 * Al tenerlo todo, aparece "¡Todo listo!". Nunca bloquea: puede empezar igual.
 */
function AntesDeEmpezar({ cosas, listos, onMarcar }: { cosas: string[]; listos: number[]; onMarcar: (i: number) => void }) {
  const todo = cosas.every((_, i) => listos.includes(i));
  return (
    <View style={styles.preparar}>
      <View style={styles.prepararCabecera}>
        <View style={styles.prepararIcono} accessible={false}>
          <Icono nombre="mochila" color={palette.ambarOscuro} tamano={18} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[textNino.h3, { color: palette.ambarProfundo }]} accessibilityRole="header">
            Antes de empezar
          </Text>
          <Text style={[textNino.mini, { color: palette.ambarProfundo }]}>
            {todo ? '¡Todo listo!' : `Junta esto · ${listos.length} de ${cosas.length}`}
          </Text>
        </View>
        {todo && <Icono nombre="checkCirculo" color={palette.esmeraldaOscuro} tamano={22} />}
      </View>
      {/* Qué hacer, en palabras: un niño de 6 o 7 años no siempre sabe que la casilla se toca */}
      {!todo && (
        <View style={styles.prepararInstruccion}>
          <Icono nombre="mano" color={palette.ambarTexto} tamano={15} />
          <Text style={[textNino.mini, { color: palette.ambarTexto, flex: 1 }]}>Busca cada cosa y tócala cuando la tengas</Text>
        </View>
      )}
      {cosas.map((cosa, i) => {
        const listo = listos.includes(i);
        return (
          <Pressable
            key={`${i}-${cosa}`}
            onPress={() => onMarcar(i)}
            style={({ pressed }) => [styles.prepararItem, pressed && { opacity: 0.7 }]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: listo }}
            accessibilityLabel={`${cosa}. ${listo ? 'Listo' : '¿Lo tienes?'}`}
            accessibilityHint={listo ? 'Toca para desmarcar' : 'Toca cuando lo tengas'}
          >
            <View style={[styles.casilla, listo && styles.casillaLista]}>
              {listo && <Icono nombre="check" color={palette.blanco} tamano={13} />}
            </View>
            <Text style={[textNino.cuerpo, { color: palette.tinta, flex: 1 }, listo && { color: palette.tintaSuave }]}>{cosa}</Text>
            {/* Estado en palabras al lado de cada cosa */}
            <View style={[styles.estadoCosa, listo ? styles.estadoListo : styles.estadoFalta]}>
              {listo && <Icono nombre="check" color={palette.esmeraldaOscuro} tamano={11} />}
              <Text style={[textNino.mini, { color: listo ? palette.esmeraldaOscuro : palette.ambarTexto }]}>
                {listo ? '¡Listo!' : '¿Lo tienes?'}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Puntos de avance de un paso con cantidad (hasta 10; con más, "7 de 20"). */
function PuntosCuenta({ lleva, total }: { lleva: number; total: number }) {
  if (total > 10) {
    return <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>{lleva} de {total}</Text>;
  }
  return (
    <View style={styles.puntos}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.punto, i < lleva && styles.puntoLleno]} />
      ))}
    </View>
  );
}

/** Debajo de un paso: cuánto lleva y el botón "¿Cómo lo hago?". */
function AyudaPaso({ paso, onAbrir }: { paso: Paso; onAbrir: () => void }) {
  const cuenta = cuentaDe(paso);
  const lleva = paso.contados ?? 0;
  return (
    <View style={styles.ayudaPaso}>
      {cuenta && (
        <View accessible accessibilityLabel={`Llevas ${lleva} de ${cuenta.total} ${cuenta.que}`}>
          <PuntosCuenta lleva={lleva} total={cuenta.total} />
        </View>
      )}
      <Pressable
        onPress={onAbrir}
        style={({ pressed }) => [styles.comoLoHago, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`¿Cómo lo hago? ${paso.texto}`}
        hitSlop={4}
      >
        <Icono nombre="idea" color={palette.lilaOscuro} tamano={14} />
        <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>{cuenta ? 'Contar y ver cómo' : '¿Cómo lo hago?'}</Text>
      </Pressable>
    </View>
  );
}

/**
 * "¿Cómo lo hago?": la idea y un ejemplo del paso (se pueden escuchar) y, si el paso tiene cantidad,
 * el contador para sumar de a una. Al completar la cantidad, el paso queda hecho.
 */
function GuiaPaso({ mision: m, paso, numero, onCerrar }: { mision: Mision; paso: Paso | null; numero: number; onCerrar: () => void }) {
  const { tutor, enviar } = useFamilia();
  const guia = paso ? guiaDe(paso) : null;
  const cuenta = paso ? cuentaDe(paso) : null;
  const lleva = paso ? (paso.hecho && cuenta ? cuenta.total : (paso.contados ?? 0)) : 0;
  const completo = !!cuenta && lleva >= cuenta.total;

  const cerrar = () => {
    detenerVoz();
    onCerrar();
  };

  const contar = (cambio: 1 | -1) => {
    if (!paso || !cuenta) return;
    enviar({ tipo: 'contarPaso', misionId: m.id, pasoId: paso.id, total: cuenta.total, cambio });
    const nuevo = Math.max(0, Math.min(cuenta.total, lleva + cambio));
    if (cambio === 1 && tutor.sonidos !== false) {
      if (nuevo >= cuenta.total) {
        const quedan = m.pasos.filter((x) => !x.hecho && x.id !== paso.id).length;
        if (quedan === 0) sonarFin();
        else sonarPaso();
      }
    }
    anunciar(nuevo >= cuenta.total ? `¡Listo! Completaste las ${cuenta.total} ${cuenta.que}. Paso hecho.` : `Llevas ${nuevo} de ${cuenta.total}`);
  };

  return (
    <Ventana visible={!!paso} onCerrar={cerrar}>
      {paso && (
        <View style={styles.guia}>
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Paso {numero}</Text>
          <Text style={[textNino.h2, { color: palette.tinta }]} accessibilityRole="header">
            {paso.texto}
          </Text>
          <Boton
            texto="Escuchar"
            onPress={() => leerEnVoz(textoParaEscuchar(paso, guia))}
            variante="secundario"
            icono="parlante"
            ancho
            accessibilityLabel="Escuchar cómo hacer este paso"
          />
          {guia && (
            <View style={styles.idea}>
              <View style={styles.ideaCabecera}>
                <Icono nombre="idea" color={palette.ambarOscuro} tamano={16} />
                <Text style={[textNino.cuerpoBold, { color: palette.ambarProfundo }]}>Idea</Text>
              </View>
              <Text style={[textNino.cuerpo, { color: palette.ambarProfundo }]}>{guia.idea}</Text>
              {guia.ejemplo && (
                <>
                  <Text style={[textNino.cuerpoBold, { color: palette.ambarProfundo, marginTop: space.xs }]}>Por ejemplo</Text>
                  <Text style={[textNino.cuerpo, { color: palette.ambarProfundo }]}>{guia.ejemplo}</Text>
                </>
              )}
            </View>
          )}
          {cuenta && (
            <View style={styles.contador}>
              <Text style={[textNino.cuerpoBold, { color: palette.tinta }]} accessibilityLiveRegion="polite">
                {completo ? `¡Completaste las ${cuenta.total} ${cuenta.que}!` : `Llevas ${lleva} de ${cuenta.total} ${cuenta.que}`}
              </Text>
              <PuntosCuenta lleva={lleva} total={cuenta.total} />
              {!completo && (
                <Boton texto="¡Hice una!" onPress={() => contar(1)} icono="mas" ancho vibracion="exito" accessibilityLabel={`Hice una. Llevas ${lleva} de ${cuenta.total}`} />
              )}
              {lleva > 0 && (
                <Pressable onPress={() => contar(-1)} style={styles.enlace} accessibilityRole="button" accessibilityLabel="Me equivoqué, quitar una">
                  <Icono nombre="deshacer" color={palette.lilaOscuro} tamano={13} />
                  <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Me equivoqué, quitar una</Text>
                </Pressable>
              )}
            </View>
          )}
          <Boton texto={completo ? '¡Seguir!' : 'Entendido'} onPress={cerrar} variante={completo ? 'primario' : 'secundario'} icono={completo ? 'play' : 'check'} ancho />
        </View>
      )}
    </Ventana>
  );
}

/**
 * Evidencia antes de enviar: "¡Muéstrale a Ana lo que hiciste!".
 * El niño saca una foto (con un toque) o elige "Se lo muestro en persona", así nunca queda trabado.
 * Si no hay cámara o no dio permiso, se abre su galería de fotos en su lugar.
 * Al sacar la foto la ve en grande y decide: enviarla o sacar otra.
 */
function VentanaEvidencia({
  visible,
  mision: m,
  onCerrar,
  onEnviar,
}: {
  visible: boolean;
  mision: Mision;
  onCerrar: () => void;
  onEnviar: (evidencia: Evidencia) => void;
}) {
  const { tutor } = useFamilia();
  const [foto, setFoto] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Al cerrar o enviar, queda sin foto para la próxima vez.
  const cerrar = () => {
    setFoto(null);
    onCerrar();
  };
  const entregar = (evidencia: Evidencia) => {
    setFoto(null);
    onEnviar(evidencia);
  };

  const sacarFoto = async () => {
    setOcupado(true);
    let r = await sacarFotoEvidencia(m.id);
    if ('sinCamara' in r) r = await elegirFotoEvidencia(m.id);
    setOcupado(false);
    if ('archivo' in r) {
      setFoto(r.archivo);
      anunciar(`Foto lista. ¿Se la mandas a ${tutor.nombre}?`);
    }
  };

  const uri = foto ? uriEvidencia(foto) : null;

  return (
    <Ventana visible={visible} onCerrar={cerrar}>
      <View style={styles.ventana}>
        {uri ? (
          <>
            <Image source={{ uri }} style={styles.fotoEvidencia} resizeMode="cover" accessibilityLabel="Tu foto de la misión" />
            <Text style={[textNino.h2, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
              ¿Le mandas esta foto a {tutor.nombre}?
            </Text>
            <Boton texto={`Enviar a ${tutor.nombre}`} onPress={() => foto && entregar({ tipo: 'foto', archivo: foto })} icono="checkCirculo" ancho vibracion="exito" />
            <Boton texto="Sacar otra" onPress={sacarFoto} variante="secundario" icono="camara" ancho cargando={ocupado} />
          </>
        ) : (
          <>
            <View style={styles.confirmarIcono} accessible={false}>
              <Icono nombre="camara" color={palette.lilaOscuro} tamano={26} />
            </View>
            <Text style={[textNino.h2, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
              ¡Muéstrale a {tutor.nombre} lo que hiciste!
            </Text>
            <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
              Saca una foto de tu misión “{m.titulo}”.
            </Text>
            <Boton texto="Sacar foto" onPress={sacarFoto} icono="camara" ancho cargando={ocupado} />
            <Boton texto="Se lo muestro en persona" onPress={() => entregar({ tipo: 'enPersona' })} variante="secundario" icono="mano" ancho />
          </>
        )}
      </View>
    </Ventana>
  );
}

/** Pantalla 4 — "¡Listo! Se la enviaste a Ana". */
function VentanaEnviada({
  visible,
  mision: m,
  onCerrar,
  onVolver,
  onDeshacer,
}: {
  visible: boolean;
  mision: Mision;
  onCerrar: () => void;
  onVolver: () => void;
  onDeshacer: () => void;
}) {
  const { tutor } = useFamilia();
  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      <View style={styles.ventana}>
        <CheckDibujado tamano={64} fondo={palette.lilaOscuro} color={palette.blanco} />
        <Text style={[textNino.h1, styles.centro, { color: palette.tinta }]} accessibilityRole="header">
          ¡Listo! Se la enviaste a {tutor.nombre}
        </Text>
        <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
          {tutor.nombre} va a revisar <Text style={{ fontFamily: textNino.cuerpoBold.fontFamily }}>"{m.titulo}"</Text>.
          Mientras tanto, puedes elegir otra aventura.
        </Text>

        <View
          style={styles.recompensa}
          accessible
          accessibilityLabel={`Cuando ${tutor.nombre} la apruebe, ganas ${m.xp} XP y ${m.minutos} minutos`}
        >
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Cuando {tutor.nombre} la apruebe, ganas:</Text>
          <View style={styles.premios}>
            <Pastilla tipo="xp" texto={`+${m.xp} XP`} />
            <Pastilla tipo="minutos" texto={`+${m.minutos} min`} />
          </View>
        </View>

        {/* Mismo par de botones que en toda la app: secundario con borde, principal relleno */}
        <View style={styles.acciones}>
          <Boton
            texto="Elegir otra aventura"
            onPress={onVolver}
            icono="misiones"
            accessibilityLabel="Volver a mis misiones"
            style={styles.botonFlex}
          />
        </View>

        {/* Por si el niño se equivocó al enviar */}
        <Pressable onPress={onDeshacer} style={styles.enlace} accessibilityRole="button" accessibilityLabel="Me equivoqué, deshacer envío">
          <Icono nombre="deshacer" color={palette.lilaOscuro} tamano={13} />
          <Text style={[textNino.etiqueta, { color: palette.lilaOscuro }]}>Me equivoqué, deshacer</Text>
        </Pressable>
      </View>
    </Ventana>
  );
}


/** Señal de salida: "¡En marcha!" con el primer paso. Entra con un saltito (quieta con "Reducir movimiento"). */
function EnMarcha({ paso }: { paso: string }) {
  const reducido = useReducedMotion();
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  useEffect(() => {
    if (reducido) return;
    Animated.spring(entrada, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  }, [reducido, entrada]);
  return (
    <Animated.View
      style={[styles.enMarcha, { opacity: entrada, transform: [{ scale: entrada.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}
      accessible
      accessibilityLabel={`¡En marcha! Tu primer paso: ${paso}`}
    >
      <View style={styles.enMarchaIcono}>
        <Icono nombre="play" color={palette.blanco} tamano={16} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[textNino.h3, { color: palette.esmeraldaOscuro }]}>¡En marcha!</Text>
        <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Tu primer paso: {paso}</Text>
      </View>
    </Animated.View>
  );
}

/**
 * Avance logrado con un paso ("67%"), al lado de su tarjeta. Aparece con un saltito suave al marcarlo
 * y se va al desmarcarlo. Con "Reducir movimiento", aparece sin moverse. VoiceOver lo lee en el paso.
 */
function PorcentajePaso({ valor, visible }: { valor: number; visible: boolean }) {
  const reducido = useReducedMotion();
  const t = useRef(new Animated.Value(visible ? 1 : 0)).current;
  useEffect(() => {
    if (reducido) {
      t.setValue(visible ? 1 : 0);
      return;
    }
    const a = visible
      ? Animated.spring(t, { toValue: 1, friction: 5, tension: 110, useNativeDriver: true })
      : Animated.timing(t, { toValue: 0, duration: 150, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [visible, reducido, t]);
  return (
    <Animated.View
      style={[styles.porcentaje, { opacity: t, transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[textNino.etiqueta, { color: palette.blanco, fontVariant: ['tabular-nums'] }]}>{valor}%</Text>
    </Animated.View>
  );
}

const RutaAnimada = Animated.createAnimatedComponent(Path);
const ALTO_TRAMO = 36;
/** Centro horizontal de cada parada (las tarjetas miden el 80 % y se alternan). */
const POSICION = { izq: 0.4, der: 0.6, centro: 0.5 };

/**
 * Tramo de camino entre dos paradas: punteado lila mientras falta y verde cuando el paso de arriba
 * está hecho. Al marcar un paso, el tramo verde se dibuja de arriba hacia abajo. Decorativo.
 */
function Tramo({ ancho, desde, hasta, pintado }: { ancho: number; desde: keyof typeof POSICION; hasta: keyof typeof POSICION; pintado: boolean }) {
  const reducido = useReducedMotion();
  const avance = useRef(new Animated.Value(pintado ? 1 : 0)).current;
  const antes = useRef(pintado);
  useEffect(() => {
    if (pintado === antes.current) return;
    antes.current = pintado;
    if (reducido) {
      avance.setValue(pintado ? 1 : 0);
      return;
    }
    Animated.timing(avance, { toValue: pintado ? 1 : 0, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pintado, reducido, avance]);

  if (!ancho) return <View style={{ height: ALTO_TRAMO }} />;
  const x1 = ancho * POSICION[desde];
  const x2 = ancho * POSICION[hasta];
  const d = `M${x1} 0 C${x1} ${ALTO_TRAMO * 0.6} ${x2} ${ALTO_TRAMO * 0.4} ${x2} ${ALTO_TRAMO}`;
  const largo = Math.hypot(x2 - x1, ALTO_TRAMO) * 1.2;
  return (
    <Svg width={ancho} height={ALTO_TRAMO} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={d} stroke={palette.lilaSuave} strokeWidth={6} strokeDasharray="2 10" strokeLinecap="round" fill="none" />
      <RutaAnimada
        d={d}
        stroke={palette.verde}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={largo}
        strokeDashoffset={avance.interpolate({ inputRange: [0, 1], outputRange: [largo, 0] })}
      />
    </Svg>
  );
}

/**
 * Bandera "estás aquí" sobre el paso en curso, como en un mapa de juego: salta suave y, cuando el
 * niño completa el paso, aparece sobre el siguiente. Con "Reducir movimiento" queda quieta.
 * Decorativa: el paso ya dice "Ahora" en texto.
 */
function BanderaPaso({ lado }: { lado: 'izq' | 'der' }) {
  const reducido = useReducedMotion();
  const salto = useRef(new Animated.Value(0)).current;
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;

  useEffect(() => {
    if (reducido) return;
    Animated.spring(entrada, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }).start();
    const bucle = Animated.loop(
      Animated.sequence([
        Animated.timing(salto, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(salto, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    bucle.start();
    return () => bucle.stop();
  }, [reducido, salto, entrada]);

  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.banderaPaso,
        lado === 'izq' ? { left: -10 } : { right: -10 },
        {
          transform: [
            { translateY: salto.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
            { scale: entrada },
          ],
        },
      ]}
    >
      <Icono nombre="misiones" color={palette.ambarProfundo} tamano={15} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banderaPaso: {
    position: 'absolute',
    top: -18,
    zIndex: 3,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: palette.blanco,
    backgroundColor: palette.ambar,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmarEnvio: { gap: space.md, alignItems: 'stretch' },
  confirmarIcono: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  barra: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  volver: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  hero: {
    borderRadius: 30,
    padding: space.lg + 4,
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
  },
  iconoGrande: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: palette.blanco,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
    ...sombra,
    shadowOpacity: 0.12,
  },
  premios: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.xs + 2 },
  premiosIzquierda: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  seccion: { gap: space.md },
  // Mapa de pasos: tarjetas alternadas a izquierda y derecha, unidas por tramos de camino.
  mapa: { marginTop: -space.xs },
  parada: { width: '80%' },
  filaParada: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  filaParadaDer: { flexDirection: 'row-reverse' },
  // Pastilla del avance logrado, al lado del paso.
  porcentaje: {
    minWidth: 52,
    paddingHorizontal: space.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: palette.esmeraldaOscuro,
    alignItems: 'center',
    marginHorizontal: space.xs,
  },
  meta: { gap: space.sm, alignItems: 'stretch' },
  enMarcha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: palette.esmeraldaBorde,
    backgroundColor: palette.esmeraldaFondo,
  },
  enMarchaIcono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.esmeraldaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bandera: {
    alignSelf: 'center',
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: palette.ambarMedio,
    borderWidth: 4,
    borderColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progreso: {
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md + 2,
    gap: space.sm,
  },
  paso: {
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.sm,
  },
  pasoFila: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min },
  ayudaPaso: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  comoLoHago: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: touch.min,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: palette.lilaClaro,
    marginLeft: 'auto',
  },
  puntos: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  punto: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: palette.lilaOscuro, backgroundColor: palette.blanco },
  puntoLleno: { backgroundColor: palette.lilaOscuro },
  preparar: {
    backgroundColor: palette.ambarFondo,
    borderColor: palette.ambarSuave,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.xs,
  },
  prepararCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xs },
  prepararIcono: { width: 36, height: 36, borderRadius: 18, backgroundColor: palette.blanco, alignItems: 'center', justifyContent: 'center' },
  prepararItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min + 4 },
  prepararInstruccion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.ambarClaro,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginBottom: space.xs,
  },
  estadoCosa: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 3 },
  estadoFalta: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: palette.ambarOscuro },
  estadoListo: { backgroundColor: palette.esmeraldaClaro },
  casilla: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: palette.ambarOscuro,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillaLista: { backgroundColor: palette.esmeraldaOscuro, borderColor: palette.esmeraldaOscuro },
  guia: { gap: space.md },
  idea: { backgroundColor: palette.ambarFondo, borderRadius: radius.md, padding: space.md, gap: 2 },
  ideaCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  contador: { gap: space.sm, alignItems: 'center' },
  pasoHecho: { backgroundColor: palette.esmeraldaFondo, borderColor: palette.esmeraldaBorde },
  // El paso actual se distingue con borde grueso morado, además del número en amarillo.
  pasoActual: { backgroundColor: palette.blanco, borderColor: palette.lilaOscuro, borderWidth: 2 },
  pasoPendiente: { backgroundColor: palette.blanco, borderColor: palette.borde },
  circulo: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  circuloHecho: { backgroundColor: palette.esmeraldaOscuro, borderColor: palette.esmeraldaOscuro },
  circuloActual: { backgroundColor: palette.ambarBorde, borderColor: palette.ambarBorde },
  circuloPendiente: { backgroundColor: palette.blanco, borderColor: palette.lilaOscuro },
  dato: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
    backgroundColor: palette.ambarFondo,
    borderWidth: 1,
    borderColor: palette.ambarSuave,
    borderRadius: radius.md,
    padding: space.lg,
  },
  datoIcono: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.ambarClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aviso: { borderWidth: 2, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  avisoCabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  // Botones de la app: mismo alto, borde de 2 px; miden lo que pide su texto y se apilan si no caben.
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
  },
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
  botonAncho: { alignSelf: 'stretch', flexGrow: 0, marginTop: space.xs },
  botonGrande: { minHeight: touch.min + 12 },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.lilaOscuro },
  ventana: { alignItems: 'center', gap: space.md },
  fotoEvidencia: { alignSelf: 'stretch', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: palette.campo },
  checkGrande: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.lilaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recompensa: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.lilaClaro,
    borderRadius: radius.md,
    padding: space.md,
  },
  acciones: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min },
});
