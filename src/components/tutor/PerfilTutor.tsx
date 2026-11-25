import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { Cabecera, EditorFoto, Opcion } from '@/components/nino/EditarAvatar';
import { useIrAModoNino } from '@/components/nino/SelectorNino';
import { useFamilia } from '@/lib/familia';
import { AJUSTE_INICIAL, borrarFoto, elegirFotoGaleria } from '@/lib/fotoNino';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { palette, radius, sombra, space, textTutor, touch } from '@/theme/tokens';
import { Boton } from '@/components/ui/Boton';

const TAMANO = 64;

/**
 * Perfil del tutor, arriba en su Inicio: la idea del estandarte del niño en versión sobria.
 * Foto opcional (o su inicial), saludo, Modo Niño y, solo si hay, las misiones por aprobar.
 * Sin paisaje, nivel ni XP: el adulto no juega, viene a revisar.
 */
export function PerfilTutor({ pendientes }: { pendientes: number }) {
  const router = useRouter();
  const irAModoNino = useIrAModoNino();
  const { tutor } = useFamilia();
  const reducido = useReducedMotion();
  const [editando, setEditando] = useState(false);
  const inicial = Array.from(tutor.nombre.trim())[0]?.toUpperCase() ?? '?';

  // Entrada corta y suave; quieta con "Reducir movimiento".
  const entrada = useRef(new Animated.Value(reducido ? 1 : 0)).current;
  useEffect(() => {
    if (reducido) {
      entrada.setValue(1);
      return;
    }
    const a = Animated.timing(entrada, { toValue: 1, duration: 260, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [reducido, entrada]);

  return (
    <Animated.View
      style={[
        styles.tarjeta,
        { opacity: entrada, transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] },
      ]}
    >
      <View style={styles.fila}>
        <Pressable
          onPress={() => setEditando(true)}
          style={({ pressed }) => [styles.avatar, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={tutor.foto ? 'Cambiar mi foto' : 'Agregar mi foto'}
        >
          <AvatarNino
            nino={{ avatar: inicial, foto: tutor.foto }}
            tamano={TAMANO}
            estiloTexto={[textTutor.h1, { color: palette.verdeOscuro }]}
          />
          <View style={styles.lapiz} pointerEvents="none">
            <Icono nombre="lapiz" color={palette.blanco} tamano={11} />
          </View>
        </Pressable>

        <View style={styles.textos}>
          <Text style={[textTutor.h1, { color: palette.tinta }]} accessibilityRole="header">
            Hola, {tutor.nombre}
          </Text>
          <Text style={[textTutor.cuerpoMedio, { color: palette.gris }]}>¿Qué hábitos gestionamos hoy?</Text>
        </View>

        <View style={styles.botonesPerfil}>
        <Pressable
          onPress={irAModoNino}
          style={({ pressed }) => [styles.modoNino, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Cambiar al modo niño"
        >
          <Icono nombre="cambiar" color={palette.verdeOscuro} tamano={14} />
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Modo Niño</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/ajustes')}
          style={({ pressed }) => [styles.modoNino, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Ajustes"
          accessibilityHint="Tu nombre, tu PIN, el premio de las misiones nuevas y salir del Modo Tutor"
        >
          <Icono nombre="ajustes" color={palette.verdeOscuro} tamano={14} />
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Ajustes</Text>
        </Pressable>
        </View>
      </View>

      {pendientes > 0 && (
        <Pressable
          onPress={() => router.navigate('/tutor/validar')}
          style={({ pressed }) => [styles.pendientes, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={`${pendientes} ${pendientes === 1 ? 'misión' : 'misiones'} por aprobar. Revisar`}
        >
          <View style={styles.punto} />
          <Text style={[textTutor.etiqueta, { color: palette.ambarTexto, flex: 1 }]}>
            {pendientes} {pendientes === 1 ? 'misión' : 'misiones'} por aprobar
          </Text>
          <Icono nombre="adelante" color={palette.ambarTexto} tamano={13} />
        </Pressable>
      )}

      <EditarFotoTutor visible={editando} onCerrar={() => setEditando(false)} />
    </Animated.View>
  );
}

type Paso = 'menu' | 'quitar' | 'editar';

/** Foto del tutor: mismo editor que el niño, sin PIN porque ya entró con el suyo. Queda solo en este teléfono. */
function EditarFotoTutor({ visible, onCerrar }: { visible: boolean; onCerrar: () => void }) {
  const aviso = useAviso();
  const { tutor, enviar } = useFamilia();
  const [paso, setPaso] = useState<Paso>('menu');
  const [ajuste, setAjuste] = useState(AJUSTE_INICIAL);
  const inicial = Array.from(tutor.nombre.trim())[0]?.toUpperCase() ?? '?';

  useEffect(() => {
    if (visible) setPaso('menu');
  }, [visible]);

  // La galería no puede abrirse sobre otra ventana: primero se cierra esta.
  const abrirGaleria = () => {
    onCerrar();
    setTimeout(async () => {
      try {
        const foto = await elegirFotoGaleria('tutor');
        if (!foto) return;
        if (tutor.foto) borrarFoto(tutor.foto);
        enviar({ tipo: 'cambiarFotoTutor', foto });
        aviso('📷', 'Tu foto quedó guardada.');
      } catch {
        aviso('📷', 'No pudimos guardar la foto. Intenta otra vez.');
      }
    }, 450);
  };

  const quitar = () => {
    if (tutor.foto) borrarFoto(tutor.foto);
    enviar({ tipo: 'cambiarFotoTutor', foto: undefined });
    onCerrar();
    aviso('📷', 'Quitamos tu foto.');
  };

  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      {paso === 'menu' && (
        <View style={styles.seccion}>
          <Cabecera titulo="Mi foto" onCerrar={onCerrar} />
          <View style={styles.centrado}>
            <View style={[styles.avatar, styles.vista]}>
              <AvatarNino
                nino={{ avatar: inicial, foto: tutor.foto }}
                tamano={96}
                estiloTexto={[textTutor.h1, { color: palette.verdeOscuro }]}
              />
            </View>
          </View>
          {tutor.foto && (
            <Opcion
              tema="tutor"
              icono="lapiz"
              texto="Editar mi foto"
              onPress={() => {
                const { zoom, x, y, giro } = tutor.foto!;
                setAjuste({ zoom, x, y, giro });
                setPaso('editar');
              }}
            />
          )}
          <Opcion tema="tutor" icono="foto" texto={tutor.foto ? 'Elegir otra foto' : 'Elegir de mi galería'} onPress={abrirGaleria} />
          {tutor.foto && <Opcion tema="tutor" icono="cerrar" texto="Quitar mi foto" onPress={() => setPaso('quitar')} />}
        </View>
      )}

      {paso === 'quitar' && (
        <View style={styles.seccion}>
          <Cabecera titulo="¿Quitar tu foto?" onVolver={() => setPaso('menu')} />
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>
            Se borrará de la app y verás tu inicial. La foto de tu galería no cambia.
          </Text>
          <View style={styles.acciones}>
            <Boton
              texto="Conservar"
              onPress={() => setPaso('menu')}
              modo="tutor"
              variante="secundario"
              style={styles.botonFlex}
            />
            <Boton
              texto="Quitar"
              onPress={quitar}
              modo="tutor"
              accessibilityLabel="Sí, quitar mi foto"
              style={styles.botonFlex}
            />
          </View>
        </View>
      )}

      {paso === 'editar' && tutor.foto && (
        <EditorFoto
          tema="tutor"
          nino={{ avatar: inicial }}
          foto={tutor.foto}
          ajuste={ajuste}
          onCambiar={setAjuste}
          onVolver={() => setPaso('menu')}
          onGuardar={() => {
            enviar({ tipo: 'cambiarFotoTutor', foto: { ...tutor.foto!, ...ajuste } });
            onCerrar();
            aviso('📷', 'Tu foto quedó guardada.');
          }}
        />
      )}
    </Ventana>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.borde,
    overflow: 'hidden',
    ...sombra,
    shadowOpacity: 0.08,
  },
  // Con letra grande, Modo Niño baja a su propia línea en vez de apretar el saludo.
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md, padding: space.md + 2 },
  avatar: {
    width: TAMANO + 6,
    height: TAMANO + 6,
    borderRadius: (TAMANO + 6) / 2,
    borderWidth: 3,
    borderColor: palette.verdeOscuro,
    backgroundColor: palette.verdeClaro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lapiz: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: palette.blanco,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flexGrow: 1, flexShrink: 1, flexBasis: 112, gap: 2 },
  // Modo Niño y Ajustes, uno sobre otro: así el saludo conserva su ancho.
  botonesPerfil: { alignItems: 'flex-start' },
  modoNino: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: touch.min, paddingHorizontal: space.xs },
  pendientes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    paddingHorizontal: space.md + 2,
    backgroundColor: palette.ambarClaro,
  },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.ambar },
  seccion: { gap: space.md },
  centrado: { alignItems: 'center' },
  vista: { width: 112, height: 112, borderRadius: 56, overflow: 'hidden' },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touch.min + 4,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: palette.verdeOscuro,
    paddingHorizontal: space.md,
  },
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.verdeOscuro },
});
