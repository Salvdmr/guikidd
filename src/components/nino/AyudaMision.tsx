import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icono, NombreIcono } from '@/components/ui/Icono';
import { Ventana } from '@/components/ui/Ventana';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { leerEnVoz } from '@/lib/audioguia';
import { tiempoRelativo } from '@/lib/tiempo';
import { Mision } from '@/lib/datos';
import { colors, palette, radius, space, textNino, touch } from '@/theme/tokens';

/** Mensajes listos para pedir ayuda con un toque: ícono + texto simple. */
const MENSAJES: { icono: NombreIcono; texto: string; conPaso?: boolean }[] = [
  { icono: 'ojo', texto: 'No entiendo este paso', conPaso: true },
  { icono: 'biblioteca', texto: 'Me falta algo para hacerla' },
  { icono: 'acuerdo', texto: '¿Me acompañas?' },
  { icono: 'nuevo', texto: 'Me cuesta, ¿me das una pista?', conPaso: true },
];

/** Desde esta edad se ofrece escribir un mensaje propio (los más chicos usan solo los botones). */
const EDAD_ESCRIBIR = 9;

/**
 * "Pedir ayuda a Ana" dentro de la misión del niño: una conversación corta con su tutor.
 * - Mensajes listos de un toque (se pueden escuchar); desde los 9 años, también escribir.
 * - Las respuestas del tutor aparecen como burbujas y se leen en voz alta al llegar.
 * Sin chat libre para los más chicos y sin castigo: pedir ayuda siempre está bien.
 */
export function AyudaMision({ mision: m }: { mision: Mision }) {
  const aviso = useAviso();
  const { tutor, ninos, ayudas, enviar } = useFamilia();
  const nino = ninos[m.ninoId];
  const [abierta, setAbierta] = useState(false);
  const [texto, setTexto] = useState('');
  const conversacion = ayudas.filter((a) => a.misionId === m.id);
  const esperando = conversacion.length > 0 && conversacion[conversacion.length - 1].de === 'nino';
  const nuevasDelTutor = conversacion.filter((a) => a.de === 'tutor' && !a.leido);

  // Al ver una respuesta nueva del tutor: se lee en voz alta (una vez) y queda como leída.
  const leidas = useRef(new Set<string>());
  useEffect(() => {
    const nueva = nuevasDelTutor.find((a) => !leidas.current.has(a.id));
    if (!nueva) return;
    nuevasDelTutor.forEach((a) => leidas.current.add(a.id));
    leerEnVoz(`${tutor.nombre} dice: ${nueva.texto}`);
    enviar({ tipo: 'leerAyuda', misionId: m.id, lector: 'nino' });
  }, [nuevasDelTutor, tutor.nombre, enviar, m.id]);

  const indicePaso = m.pasos.findIndex((p) => !p.hecho);
  const paso = indicePaso >= 0 ? `Paso ${indicePaso + 1}: ${m.pasos[indicePaso].texto}` : undefined;

  const mandar = (mensaje: string, conPaso?: boolean) => {
    if (!mensaje.trim()) return;
    enviar({ tipo: 'enviarAyuda', misionId: m.id, de: 'nino', texto: mensaje, paso: conPaso ? paso : undefined });
    setAbierta(false);
    setTexto('');
    aviso('💬', `Le avisamos a ${tutor.nombre}. ¡Pedir ayuda está muy bien!`);
  };

  return (
    <View style={styles.seccion}>
      {/* Conversación: solo si ya hay mensajes */}
      {conversacion.length > 0 && (
        <View style={styles.conversacion} accessibilityLabel={`Conversación con ${tutor.nombre}`}>
          {conversacion.slice(-6).map((a) => {
            const delNino = a.de === 'nino';
            return (
              <View key={a.id} style={[styles.fila, delNino ? styles.filaNino : styles.filaTutor]}>
                <Pressable
                  onPress={() => leerEnVoz(delNino ? a.texto : `${tutor.nombre} dice: ${a.texto}`)}
                  style={[styles.burbuja, delNino ? styles.burbujaNino : styles.burbujaTutor]}
                  accessibilityRole="button"
                  accessibilityLabel={`${delNino ? 'Tú' : tutor.nombre}: ${a.texto}. ${tiempoRelativo(a.fecha)}. Toca para escuchar`}
                >
                  <Text style={[textNino.mini, { color: delNino ? palette.lilaClaro : palette.esmeraldaOscuro }]}>
                    {delNino ? 'Tú' : tutor.nombre} · {tiempoRelativo(a.fecha)}
                  </Text>
                  <Text style={[textNino.cuerpo, { color: delNino ? palette.blanco : palette.tinta }]}>{a.texto}</Text>
                  {a.paso && (
                    <Text style={[textNino.mini, { color: delNino ? palette.lilaClaro : palette.tintaSuave }]}>{a.paso}</Text>
                  )}
                </Pressable>
              </View>
            );
          })}
          {esperando && (
            <View style={styles.esperando}>
              <Icono nombre="espera" color={palette.ambarOscuro} tamano={14} />
              <Text style={[textNino.mini, { color: palette.ambarOscuro }]}>Esperando a {tutor.nombre}</Text>
            </View>
          )}
        </View>
      )}

      <Pressable
        onPress={() => setAbierta(true)}
        style={({ pressed }) => [styles.boton, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel={`Pedir ayuda a ${tutor.nombre}`}
        accessibilityHint="Elige un mensaje para tu tutor"
      >
        <Icono nombre="acuerdo" color={palette.lilaOscuro} tamano={16} />
        <Text style={[textNino.boton, { color: palette.lilaOscuro }]}>
          {conversacion.length > 0 ? `Escribirle a ${tutor.nombre}` : `Pedir ayuda a ${tutor.nombre}`}
        </Text>
      </Pressable>

      {/* Mensajes listos de un toque */}
      <Ventana visible={abierta} onCerrar={() => setAbierta(false)}>
        <View style={{ gap: space.md }}>
          <View style={styles.cabecera}>
            <Text style={[textNino.h2, { color: palette.tinta, flex: 1 }]} accessibilityRole="header">
              ¿Qué le digo a {tutor.nombre}?
            </Text>
            <Pressable onPress={() => setAbierta(false)} style={styles.cerrar} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={8}>
              <Icono nombre="cerrar" color={palette.tintaSuave} tamano={14} />
            </Pressable>
          </View>
          <Text style={[textNino.cuerpo, { color: palette.tintaSuave }]}>Toca un mensaje. Pedir ayuda siempre está bien.</Text>

          {MENSAJES.map((op) => (
            <View key={op.texto} style={styles.opcionFila}>
              <Pressable
                onPress={() => mandar(op.texto, op.conPaso)}
                style={({ pressed }) => [styles.opcion, pressed && { backgroundColor: palette.lilaSuave }]}
                accessibilityRole="button"
                accessibilityLabel={`Enviar: ${op.texto}`}
              >
                <View style={styles.opcionIcono}>
                  <Icono nombre={op.icono} color={palette.lilaOscuro} tamano={16} />
                </View>
                <Text style={[textNino.cuerpoBold, { color: palette.tinta, flex: 1 }]}>{op.texto}</Text>
              </Pressable>
              <Pressable
                onPress={() => leerEnVoz(op.texto)}
                style={styles.escuchar}
                accessibilityRole="button"
                accessibilityLabel={`Escuchar: ${op.texto}`}
              >
                <Icono nombre="parlante" color={palette.lilaOscuro} tamano={15} />
              </Pressable>
            </View>
          ))}

          {/* Mensaje propio: solo para quienes ya escriben con soltura */}
          {(nino?.edad ?? 0) >= EDAD_ESCRIBIR && (
            <View style={{ gap: space.xs + 2 }}>
              <Text style={[textNino.etiqueta, { color: palette.tinta }]} nativeID="ayuda-propia">
                O escribe tu mensaje
              </Text>
              <View style={styles.escribir}>
                <TextInput
                  value={texto}
                  onChangeText={setTexto}
                  placeholder="Ej.: ¿Dónde está el cuaderno?"
                  placeholderTextColor={palette.gris}
                  style={styles.campo}
                  accessibilityLabelledBy="ayuda-propia"
                  accessibilityLabel="Tu mensaje"
                  maxLength={140}
                  returnKeyType="send"
                  onSubmitEditing={() => mandar(texto)}
                />
                <Pressable
                  onPress={() => mandar(texto)}
                  disabled={!texto.trim()}
                  style={[styles.enviar, !texto.trim() && { opacity: 0.5 }]}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !texto.trim() }}
                  accessibilityLabel="Enviar mi mensaje"
                >
                  <Icono nombre="adelante" color={palette.blanco} tamano={16} />
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Ventana>
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { gap: space.md },
  conversacion: {
    gap: space.sm,
    backgroundColor: palette.blanco,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borde,
    padding: space.md,
  },
  fila: { flexDirection: 'row' },
  filaNino: { justifyContent: 'flex-end' },
  filaTutor: { justifyContent: 'flex-start' },
  burbuja: { maxWidth: '85%', gap: 2, borderRadius: 18, paddingHorizontal: space.md, paddingVertical: space.sm },
  burbujaNino: { backgroundColor: palette.lilaOscuro, borderBottomRightRadius: 6 },
  burbujaTutor: {
    backgroundColor: palette.esmeraldaFondo,
    borderWidth: 1,
    borderColor: palette.esmeraldaBorde,
    borderBottomLeftRadius: 6,
  },
  esperando: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, alignSelf: 'flex-end' },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: touch.min + 4,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cerrar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opcionFila: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  opcion: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min + 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.lilaSuave,
    backgroundColor: palette.lilaClaro,
    paddingHorizontal: space.md,
  },
  opcionIcono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  escuchar: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  escribir: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  campo: {
    ...textNino.cuerpo,
    flex: 1,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  enviar: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.lilaOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
