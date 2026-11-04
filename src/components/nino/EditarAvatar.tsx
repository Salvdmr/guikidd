import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { PIN_EJEMPLO, verificarPin } from '@/lib/pin';
import { AJUSTE_INICIAL, borrarFoto, elegirFotoGaleria, limiteMovimiento, uriFoto, ZOOM_MAX } from '@/lib/fotoNino';
import { AVATARES, FotoNino } from '@/lib/datos';
import { palette, radius, space, textNino, touch } from '@/theme/tokens';

type Paso = 'menu' | 'pin' | 'personajes' | 'confirmar' | 'editar';

const MAX_INTENTOS = 5;
const ESPERA_S = 30;
const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'] as const;
const TAMANO_EDITOR = 200;
const PASO_MOVER = 0.1;
/** El editor se usa en los dos modos: lila para el niño, verde para el tutor. */
const TEMAS = {
  nino: { fuerte: palette.lilaOscuro, claro: palette.lilaClaro, suave: palette.lilaSuave, borde: palette.ambarBorde },
  tutor: { fuerte: palette.verdeOscuro, claro: palette.verdeClaro, suave: palette.verdeSuave, borde: palette.verdeOscuro },
};
type Tema = keyof typeof TEMAS;

const limitar = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/**
 * Cambiar la imagen del niño (desde su perfil):
 * - Elegir un personaje: lo puede hacer solo.
 * - Elegir una foto de la galería: pide el PIN del tutor, porque es una foto de un niño.
 * - Editar la foto ya aprobada: acercar, mover (arrastrando o con botones, WCAG 2.5.7) y girar.
 * La foto se queda solo en este teléfono.
 */
export function EditarAvatar({ visible, onCerrar }: { visible: boolean; onCerrar: () => void }) {
  const aviso = useAviso();
  const { ninoActivo: nino, tutor, esEjemplo, enviar } = useFamilia();
  const [paso, setPaso] = useState<Paso>('menu');
  const [ajuste, setAjuste] = useState(AJUSTE_INICIAL);
  const [personaje, setPersonaje] = useState(nino.avatar);

  useEffect(() => {
    if (visible) setPaso('menu');
  }, [visible]);

  const abrirEditor = (foto: FotoNino | undefined) => {
    if (!foto) return;
    setAjuste({ zoom: foto.zoom, x: foto.x, y: foto.y, giro: foto.giro });
    setPaso('editar');
  };

  // Si tiene foto, primero confirma: volver a tenerla necesitaría otra vez a su tutor.
  const tocarPersonaje = (avatar: string) => {
    if (!nino.foto) return elegirPersonaje(avatar);
    setPersonaje(avatar);
    setPaso('confirmar');
  };

  const elegirPersonaje = (avatar: string) => {
    if (nino.foto) borrarFoto(nino.foto);
    enviar({ tipo: 'cambiarImagenNino', ninoId: nino.id, avatar, foto: undefined });
    onCerrar();
    aviso(avatar, '¡Listo! Ese es tu nuevo personaje.');
  };

  // La galería no puede abrirse sobre otra ventana: primero se cierra esta.
  const abrirGaleria = () => {
    onCerrar();
    setTimeout(async () => {
      try {
        const foto = await elegirFotoGaleria(nino.id);
        if (!foto) return;
        if (nino.foto) borrarFoto(nino.foto);
        enviar({ tipo: 'cambiarImagenNino', ninoId: nino.id, avatar: nino.avatar, foto });
        aviso('📷', '¡Tu foto quedó lista!');
      } catch {
        aviso('📷', 'No pudimos guardar la foto. Intenta otra vez.');
      }
    }, 450);
  };

  const guardarAjuste = () => {
    if (!nino.foto) return;
    enviar({ tipo: 'cambiarImagenNino', ninoId: nino.id, avatar: nino.avatar, foto: { ...nino.foto, ...ajuste } });
    onCerrar();
    aviso('📷', '¡Tu foto quedó lista!');
  };

  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      {paso === 'menu' && (
        <View style={styles.seccion}>
          <Cabecera titulo="Cambiar mi imagen" onCerrar={onCerrar} />
          <View style={styles.centrado}>
            <View style={styles.vista}>
              <AvatarNino nino={nino} tamano={96} />
            </View>
          </View>
          {nino.foto && <Opcion icono="lapiz" texto="Editar mi foto" onPress={() => abrirEditor(nino.foto)} />}
          <Opcion
            icono="foto"
            texto={nino.foto ? 'Elegir otra foto' : 'Elegir de mi galería'}
            detalle={`${tutor.nombre} escribe su PIN`}
            onPress={() => setPaso('pin')}
          />
          <Opcion icono="perfil" texto="Elegir un personaje" onPress={() => setPaso('personajes')} />
        </View>
      )}

      {paso === 'personajes' && (
        <View style={styles.seccion}>
          <Cabecera titulo="Elige tu personaje" onVolver={() => setPaso('menu')} />
          <View style={styles.personajes}>
            {AVATARES.map((a) => {
              const elegido = !nino.foto && a === nino.avatar;
              return (
                <Pressable
                  key={a}
                  onPress={() => tocarPersonaje(a)}
                  style={({ pressed }) => [styles.personaje, elegido && styles.personajeElegido, pressed && { transform: [{ scale: 0.94 }] }]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: elegido }}
                  accessibilityLabel={`Personaje ${AVATARES.indexOf(a) + 1}${elegido ? ', es el tuyo' : ''}`}
                >
                  <Text style={{ fontSize: 34 }}>{a}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {paso === 'confirmar' && (
        <View style={styles.seccion}>
          <Cabecera titulo="¿Cambiar tu foto?" onVolver={() => setPaso('personajes')} />
          <View style={styles.centrado}>
            <View style={styles.vista}>
              <AvatarNino nino={{ avatar: personaje }} tamano={96} />
            </View>
          </View>
          <Text style={[textNino.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
            Tu foto se borrará. Para tener otra, {tutor.nombre} escribe su PIN.
          </Text>
          <View style={styles.acciones}>
            <Pressable
              onPress={() => setPaso('menu')}
              style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel="Seguir con mi foto"
            >
              <Icono nombre="foto" color={palette.lilaOscuro} tamano={15} />
              <Text style={[textNino.boton, { color: palette.lilaOscuro }]}>Seguir con mi foto</Text>
            </Pressable>
            <Pressable
              onPress={() => elegirPersonaje(personaje)}
              style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel="Usar este personaje y borrar mi foto"
            >
              <Icono nombre="check" color={palette.blanco} tamano={15} />
              <Text style={[textNino.boton, { color: palette.blanco }]}>Usar personaje</Text>
            </Pressable>
          </View>
        </View>
      )}

      {paso === 'pin' && (
        <PinTutor
          tutorNombre={tutor.nombre}
          pista={esEjemplo ? PIN_EJEMPLO : undefined}
          onVolver={() => setPaso('menu')}
          onCorrecto={abrirGaleria}
        />
      )}

      {paso === 'editar' && nino.foto && (
        <EditorFoto
          nino={nino}
          foto={nino.foto}
          ajuste={ajuste}
          onCambiar={setAjuste}
          onVolver={() => setPaso('menu')}
          onGuardar={guardarAjuste}
        />
      )}
    </Ventana>
  );
}

export function Cabecera({ titulo, onCerrar, onVolver }: { titulo: string; onCerrar?: () => void; onVolver?: () => void }) {
  return (
    <View style={styles.cabecera}>
      {onVolver && (
        <Pressable onPress={onVolver} style={styles.redondo} accessibilityRole="button" accessibilityLabel="Volver" hitSlop={8}>
          <Icono nombre="atras" color={palette.tintaSuave} tamano={14} />
        </Pressable>
      )}
      <Text style={[textNino.h2, { color: palette.tinta, flex: 1 }]} accessibilityRole="header">
        {titulo}
      </Text>
      {onCerrar && (
        <Pressable onPress={onCerrar} style={styles.redondo} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={8}>
          <Icono nombre="cerrar" color={palette.tintaSuave} tamano={14} />
        </Pressable>
      )}
    </View>
  );
}

export function Opcion({
  icono,
  texto,
  detalle,
  onPress,
  tema = 'nino',
}: {
  icono: NombreIcono;
  texto: string;
  detalle?: string;
  onPress: () => void;
  tema?: Tema;
}) {
  const c = TEMAS[tema];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.opcion, { backgroundColor: pressed ? c.suave : c.claro, borderColor: c.suave }]}
      accessibilityRole="button"
      accessibilityLabel={detalle ? `${texto}. ${detalle}` : texto}
    >
      <View style={styles.opcionIcono}>
        <Icono nombre={icono} color={c.fuerte} tamano={16} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[textNino.cuerpoBold, { color: palette.tinta }]}>{texto}</Text>
        {detalle && <Text style={[textNino.mini, { color: palette.gris }]}>{detalle}</Text>}
      </View>
      <Icono nombre="adelante" color={c.fuerte} tamano={13} />
    </Pressable>
  );
}

/** PIN del tutor dentro de la ventana. Misma regla que el Modo Tutor: tras 5 intentos, 30 s de espera. */
function PinTutor({
  tutorNombre,
  pista,
  onVolver,
  onCorrecto,
}: {
  tutorNombre: string;
  pista?: string;
  onVolver: () => void;
  onCorrecto: () => void;
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const tocar = async (tecla: (typeof TECLAS)[number]) => {
    if (espera > 0) return;
    if (tecla === 'borrar') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    const nuevo = pin + tecla;
    setPin(nuevo);
    setError(null);
    if (nuevo.length < 4) return;
    if (await verificarPin(nuevo)) {
      onCorrecto();
      return;
    }
    setPin('');
    const total = intentos + 1;
    if (total >= MAX_INTENTOS) {
      setIntentos(0);
      setEspera(ESPERA_S);
      setError(`Demasiados intentos. Espera ${ESPERA_S} segundos.`);
      anunciar(`PIN incorrecto. Espera ${ESPERA_S} segundos.`);
    } else {
      setIntentos(total);
      setError('PIN incorrecto. Prueba otra vez.');
      anunciar('PIN incorrecto. Prueba otra vez.');
    }
  };

  return (
    <View style={styles.seccion}>
      <Cabecera titulo={`Llama a ${tutorNombre}`} onVolver={onVolver} />
      <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Para elegir una foto, {tutorNombre} escribe su PIN.</Text>
      <View style={styles.puntos} accessible accessibilityLabel={`${pin.length} de 4 números escritos`}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.punto, i < pin.length && styles.puntoLleno]} />
        ))}
      </View>
      {pista && <Text style={[textNino.mini, styles.centro, { color: palette.ambarOscuro }]}>Datos de ejemplo: el PIN es {pista}</Text>}
      {/* Espacio reservado: si el mensaje empuja el teclado, se tocaría otro número. */}
      <View style={styles.mensaje}>
        {(error || espera > 0) && (
          <Text style={[textNino.etiqueta, styles.centro, { color: palette.coralOscuro }]} accessibilityRole="alert">
            {espera > 0 ? `Espera ${espera} segundos.` : error}
          </Text>
        )}
      </View>
      <View style={styles.teclado}>
        {TECLAS.map((t) =>
          t === '' ? (
            <View key="vacia" style={styles.tecla} />
          ) : (
            <Pressable
              key={t}
              onPress={() => tocar(t)}
              disabled={espera > 0}
              style={({ pressed }) => [styles.tecla, t !== 'borrar' && styles.teclaBorde, pressed && { backgroundColor: palette.lilaClaro }]}
              accessibilityRole="button"
              accessibilityLabel={t === 'borrar' ? 'Borrar' : t}
            >
              {t === 'borrar' ? (
                <Icono nombre="deshacer" color={palette.tintaSuave} tamano={18} />
              ) : (
                <Text style={[textNino.h2, { color: palette.tinta }]}>{t}</Text>
              )}
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}

/** Editor: acercar, mover y girar. No cambia el archivo: guarda el ajuste y se puede volver a editar. */
export function EditorFoto({
  tema = 'nino',
  nino,
  foto,
  ajuste,
  onCambiar,
  onVolver,
  onGuardar,
}: {
  tema?: Tema;
  nino: { avatar: string };
  foto: FotoNino;
  ajuste: typeof AJUSTE_INICIAL;
  onCambiar: (a: typeof AJUSTE_INICIAL) => void;
  onVolver: () => void;
  onGuardar: () => void;
}) {
  const c = TEMAS[tema];
  const uri = useMemo(() => uriFoto(foto) ?? undefined, [foto]);
  const actual = useRef(ajuste);
  actual.current = ajuste;

  const conLimites = (a: typeof AJUSTE_INICIAL) => {
    const zoom = limitar(a.zoom, 1, ZOOM_MAX);
    const max = limiteMovimiento(zoom);
    return { ...a, zoom, x: limitar(a.x, -max, max), y: limitar(a.y, -max, max) };
  };
  const cambiar = (c: Partial<typeof AJUSTE_INICIAL>) => onCambiar(conLimites({ ...actual.current, ...c }));
  const zoomCon = (d: number) => cambiar({ zoom: Math.round((ajuste.zoom + d) * 10) / 10 });
  const mover = (dx: number, dy: number) => cambiar({ x: ajuste.x + dx, y: ajuste.y + dy });

  // Arrastrar la foto dentro del círculo (los botones hacen lo mismo sin arrastrar).
  const inicio = useRef({ x: 0, y: 0 });
  const arrastre = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          inicio.current = { x: actual.current.x, y: actual.current.y };
        },
        onPanResponderMove: (_, g) => {
          const a = actual.current;
          const max = limiteMovimiento(a.zoom);
          onCambiar({
            ...a,
            x: limitar(inicio.current.x + g.dx / TAMANO_EDITOR, -max, max),
            y: limitar(inicio.current.y + g.dy / TAMANO_EDITOR, -max, max),
          });
        },
      }),
    [onCambiar],
  );

  const puedeMover = ajuste.zoom > 1;

  return (
    <View style={styles.seccion}>
      <Cabecera titulo="Editar mi foto" onVolver={onVolver} />
      <View style={styles.centrado}>
        <View style={[styles.editorCirculo, { borderColor: c.borde }]} {...arrastre.panHandlers} accessible accessibilityLabel="Vista previa de tu foto">
          <AvatarNino nino={{ avatar: nino.avatar, foto: { ...foto, ...ajuste } }} tamano={TAMANO_EDITOR} uri={uri} />
        </View>
      </View>
      <Text style={[textNino.mini, styles.centro, { color: palette.gris }]}>
        {puedeMover ? 'Arrástrala o usa las flechas.' : 'Acércala para poder moverla.'}
      </Text>

      <View style={styles.controles}>
        <Control tema={tema} icono="menos" etiqueta="Alejar" texto="Alejar" onPress={() => zoomCon(-0.2)} disabled={ajuste.zoom <= 1} />
        <Control tema={tema} icono="mas" etiqueta="Acercar" texto="Acercar" onPress={() => zoomCon(0.2)} disabled={ajuste.zoom >= ZOOM_MAX} />
        <Control tema={tema} icono="girar" etiqueta="Girar" texto="Girar" onPress={() => cambiar({ giro: (ajuste.giro + 90) % 360 })} />
      </View>
      <View style={styles.controles}>
        <Text style={[textNino.etiqueta, styles.mover, { color: palette.tintaSuave }]} accessible={false}>
          Mover
        </Text>
        <Control tema={tema} icono="atras" etiqueta="Mover a la izquierda" onPress={() => mover(-PASO_MOVER, 0)} disabled={!puedeMover} />
        <Control tema={tema} icono="arriba" etiqueta="Mover hacia arriba" onPress={() => mover(0, -PASO_MOVER)} disabled={!puedeMover} />
        <Control tema={tema} icono="abajo" etiqueta="Mover hacia abajo" onPress={() => mover(0, PASO_MOVER)} disabled={!puedeMover} />
        <Control tema={tema} icono="adelante" etiqueta="Mover a la derecha" onPress={() => mover(PASO_MOVER, 0)} disabled={!puedeMover} />
      </View>

      <View style={styles.acciones}>
        <Pressable
          onPress={() => onCambiar(AJUSTE_INICIAL)}
          style={({ pressed }) => [styles.boton, styles.botonBorde, { borderColor: c.fuerte }, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Deshacer los cambios de la foto"
        >
          <Icono nombre="deshacer" color={c.fuerte} tamano={15} />
          <Text style={[textNino.boton, { color: c.fuerte }]}>Deshacer</Text>
        </Pressable>
        <Pressable
          onPress={onGuardar}
          style={({ pressed }) => [styles.boton, { backgroundColor: c.fuerte, borderColor: c.fuerte }, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Guardar mi foto"
        >
          <Icono nombre="check" color={palette.blanco} tamano={15} />
          <Text style={[textNino.boton, { color: palette.blanco }]}>Guardar</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Control({
  tema,
  icono,
  etiqueta,
  texto,
  onPress,
  disabled,
}: {
  tema: Tema;
  icono: NombreIcono;
  etiqueta: string;
  texto?: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const c = TEMAS[tema];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.control, { backgroundColor: pressed ? c.suave : c.claro }, !!texto && styles.controlConTexto, disabled && { opacity: 0.4 }]}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={etiqueta}
    >
      <Icono nombre={icono} color={c.fuerte} tamano={16} />
      {texto && <Text style={[textNino.etiqueta, { color: c.fuerte }]}>{texto}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seccion: { gap: space.md },
  centro: { textAlign: 'center' },
  centrado: { alignItems: 'center' },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  redondo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vista: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 4,
    borderColor: palette.ambarBorde,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min + 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
    backgroundColor: palette.lilaClaro,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  opcionIcono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personajes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm + 2 },
  personaje: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: palette.borde,
    backgroundColor: palette.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personajeElegido: { borderColor: palette.lilaOscuro, borderWidth: 3, backgroundColor: palette.lilaClaro },
  mensaje: { minHeight: 24, justifyContent: 'center' },
  puntos: { flexDirection: 'row', justifyContent: 'center', gap: space.md },
  punto: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: palette.lilaOscuro },
  puntoLleno: { backgroundColor: palette.lilaOscuro },
  // Ancho justo para 3 teclas por fila.
  teclado: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, width: 64 * 3 + space.sm * 2, alignSelf: 'center' },
  tecla: { width: 64, height: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  teclaBorde: { borderWidth: 1, borderColor: palette.bordeControl },
  editorCirculo: {
    width: TAMANO_EDITOR + 8,
    height: TAMANO_EDITOR + 8,
    borderRadius: (TAMANO_EDITOR + 8) / 2,
    borderWidth: 4,
    borderColor: palette.ambarBorde,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  controles: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  mover: { marginRight: space.xs },
  control: {
    width: touch.min + 4,
    height: touch.min,
    borderRadius: radius.md,
    backgroundColor: palette.lilaClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlConTexto: { width: 'auto', minWidth: 84, height: 'auto', minHeight: touch.min + 12, gap: 2, paddingHorizontal: space.sm },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
    paddingHorizontal: space.md,
  },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.lilaOscuro },
});
