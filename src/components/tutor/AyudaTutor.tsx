import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icono } from '@/components/ui/Icono';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { tiempoRelativo } from '@/lib/tiempo';
import { Mision } from '@/lib/datos';
import { colors, palette, radius, space, textTutor, touch } from '@/theme/tokens';

/** Respuestas de un toque para padres con poco tiempo. */
const RESPUESTAS = ['Voy en 5 minutos', '¡Tú puedes, inténtalo otra vez!', 'Mira el paso con calma, vas bien', 'Lo vemos juntos más tarde'];

/**
 * Pedidos de ayuda sin responder, arriba en el Inicio del tutor: "Sofía pide ayuda".
 * Un toque abre el detalle de la misión, donde está la conversación y las respuestas rápidas.
 */
export function AvisoAyudas() {
  const router = useRouter();
  const { ayudas, ninos, misiones } = useFamilia();
  // El último mensaje de cada misión, si lo escribió el niño y el tutor no lo ha visto.
  const ultimos = new Map<number, (typeof ayudas)[number]>();
  for (const a of ayudas) ultimos.set(a.misionId, a);
  const pendientes = [...ultimos.values()].filter((a) => a.de === 'nino' && !a.leido);
  if (pendientes.length === 0) return null;

  return (
    <View style={{ gap: space.sm }}>
      {pendientes.map((a) => {
        const nino = ninos[a.ninoId];
        const m = misiones.find((x) => x.id === a.misionId);
        if (!nino || !m) return null;
        return (
          <Pressable
            key={a.id}
            onPress={() => router.push({ pathname: '/detalle-mision', params: { id: String(m.id) } })}
            style={({ pressed }) => [styles.aviso, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`${nino.nombre} pide ayuda en ${m.titulo}: ${a.texto}. Responder`}
          >
            <View style={styles.avisoIcono}>
              <AvatarNino nino={nino} tamano={44} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[textTutor.etiqueta, { color: palette.lilaOscuro }]}>
                {nino.nombre} pide ayuda · {tiempoRelativo(a.fecha)}
              </Text>
              <Text style={[textTutor.h3, { color: palette.tinta }]}>"{a.texto}"</Text>
              <Text style={[textTutor.mini, { color: palette.gris }]}>{m.titulo}</Text>
            </View>
            <View style={styles.responder}>
              <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Responder</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Conversación de ayuda dentro del detalle de la misión (Modo Tutor): mensajes del niño,
 * respuestas rápidas de un toque y un consejo corto escrito. Al verla, los mensajes quedan leídos.
 */
export function ConversacionTutor({ mision: m }: { mision: Mision }) {
  const aviso = useAviso();
  const { ayudas, ninos, enviar } = useFamilia();
  const nino = ninos[m.ninoId];
  const [texto, setTexto] = useState('');
  const conversacion = ayudas.filter((a) => a.misionId === m.id);
  const hayNuevos = conversacion.some((a) => a.de === 'nino' && !a.leido);

  useEffect(() => {
    if (hayNuevos) enviar({ tipo: 'leerAyuda', misionId: m.id, lector: 'tutor' });
  }, [hayNuevos, enviar, m.id]);

  if (conversacion.length === 0 || !nino) return null;

  const responder = (mensaje: string) => {
    if (!mensaje.trim()) return;
    enviar({ tipo: 'enviarAyuda', misionId: m.id, de: 'tutor', texto: mensaje });
    setTexto('');
    aviso('💬', `${nino.nombre} verá tu respuesta en su misión (y la escuchará).`);
  };

  return (
    <View style={styles.tarjeta}>
      <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
        Pidió ayuda
      </Text>
      {conversacion.slice(-8).map((a) => {
        const delNino = a.de === 'nino';
        return (
          <View key={a.id} style={[styles.fila, delNino ? styles.filaIzq : styles.filaDer]}>
            <View
              style={[styles.burbuja, delNino ? styles.burbujaNino : styles.burbujaTutor]}
              accessible
              accessibilityLabel={`${delNino ? nino.nombre : 'Tú'}: ${a.texto}. ${a.paso ?? ''} ${tiempoRelativo(a.fecha)}`}
            >
              <Text style={[textTutor.mini, { color: delNino ? palette.lilaOscuro : palette.verdeClaro }]}>
                {delNino ? nino.nombre : 'Tú'} · {tiempoRelativo(a.fecha)}
              </Text>
              <Text style={[textTutor.cuerpo, { color: delNino ? palette.tinta : palette.blanco }]}>{a.texto}</Text>
              {a.paso && <Text style={[textTutor.mini, { color: palette.tintaSuave }]}>{a.paso}</Text>}
            </View>
          </View>
        );
      })}

      {/* Ya aprobada: el niño no vería una respuesta nueva, así que solo queda la conversación */}
      {m.estado !== 'aprobada' && (
        <>
          {/* Respuestas de un toque */}
          <View style={styles.rapidas}>
            {RESPUESTAS.map((r) => (
              <Pressable
                key={r}
                onPress={() => responder(r)}
                style={({ pressed }) => [styles.rapida, pressed && { backgroundColor: palette.verdeSuave }]}
                accessibilityRole="button"
                accessibilityLabel={`Responder: ${r}`}
              >
                <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>{r}</Text>
              </Pressable>
            ))}
          </View>

          {/* O un consejo corto */}
          <View style={styles.escribir}>
            <TextInput
              value={texto}
              onChangeText={setTexto}
              placeholder={`Escribe un consejo para ${nino.nombre}`}
              placeholderTextColor={palette.gris}
              style={styles.campo}
              accessibilityLabel={`Consejo para ${nino.nombre}`}
              maxLength={140}
              returnKeyType="send"
              onSubmitEditing={() => responder(texto)}
            />
            <Pressable
              onPress={() => responder(texto)}
              disabled={!texto.trim()}
              style={[styles.enviar, !texto.trim() && { opacity: 0.5 }]}
              accessibilityRole="button"
              accessibilityState={{ disabled: !texto.trim() }}
              accessibilityLabel="Enviar consejo"
            >
              <Icono nombre="adelante" color={palette.blanco} tamano={16} />
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.lilaClaro,
    borderWidth: 2,
    borderColor: palette.lilaSuave,
    borderRadius: radius.md,
    padding: space.md,
  },
  avisoIcono: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  responder: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: palette.verdeOscuro,
  },
  tarjeta: {
    backgroundColor: palette.blanco,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: palette.lilaSuave,
    padding: space.lg,
    gap: space.sm + 2,
  },
  fila: { flexDirection: 'row' },
  filaIzq: { justifyContent: 'flex-start' },
  filaDer: { justifyContent: 'flex-end' },
  burbuja: { maxWidth: '85%', gap: 2, borderRadius: 18, paddingHorizontal: space.md, paddingVertical: space.sm },
  burbujaNino: { backgroundColor: palette.lilaClaro, borderBottomLeftRadius: 6 },
  burbujaTutor: { backgroundColor: palette.verdeOscuro, borderBottomRightRadius: 6 },
  rapidas: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  rapida: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.verdeOscuro,
    backgroundColor: palette.verdeClaro,
  },
  escribir: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  campo: {
    ...textTutor.cuerpo,
    flex: 1,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.fondo,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  enviar: {
    width: touch.min,
    height: touch.min,
    borderRadius: touch.min / 2,
    backgroundColor: palette.verdeOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
