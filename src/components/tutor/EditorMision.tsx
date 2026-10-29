import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icono } from '@/components/ui/Icono';
import { useAviso } from '@/components/ui/Aviso';
import {
  ContadorTutor,
  ElegirDiasTutor,
  ElegirNinoTutor,
  EtiquetaTutor,
  SegmentosTutor,
} from '@/components/tutor/Comunes';
import { Borrador, useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { Frecuencia, Mision } from '@/lib/datos';
import { colors, palette, radius, space, textTutor, touch } from '@/theme/tokens';

const FRECUENCIAS: Frecuencia[] = ['Una vez', 'Diaria', 'Fin de semana'];
/** XP según la recompensa (misma regla que al asignar). */
const xpPorRecompensa = (minutos: number) => minutos * 2 + 10;
const limitar = (n: number) => Math.max(5, Math.min(90, n));

/** El formulario parte con los datos actuales de la misión. */
function borradorDe(m: Mision): Borrador {
  return {
    titulo: m.titulo,
    categoria: m.categoria,
    icono: m.icono,
    asignadaA: m.ninoId,
    duracion: m.duracion,
    recompensa: m.minutos,
    xp: m.xp,
    frecuencia: m.frecuencia,
    dias: m.frecuencia === 'Diaria' && m.dias.length > 0 ? m.dias : ['L', 'M', 'Mi', 'J', 'V'],
  };
}

/**
 * Panel de edición que se despliega DENTRO de la tarjeta de la misión (sin cambiar de pantalla).
 * Tiene las mismas opciones que al asignar: nombre, a quién, duración, recompensa y frecuencia.
 * Etiqueta visible arriba de cada control (WCAG 1.3.1); errores en texto y anunciados (3.3.1).
 */
export function EditorMision({ mision, onCerrar }: { mision: Mision; onCerrar: () => void }) {
  const { ninos, enviar } = useFamilia();
  const aviso = useAviso();
  const [b, setB] = useState<Borrador>(() => borradorDe(mision));
  const [error, setError] = useState<string | null>(null);
  const cambiar = (cambio: Partial<Borrador>) => {
    setB((prev) => ({ ...prev, ...cambio }));
    setError(null);
  };
  const idNombre = `editar-nombre-${mision.id}`;

  const guardar = () => {
    let problema: string | null = null;
    if (b.titulo.trim().length < 3) problema = 'Escribe un nombre de al menos 3 letras.';
    else if (b.frecuencia === 'Diaria' && b.dias.length === 0) problema = 'Elige al menos un día de la semana.';
    if (problema) {
      setError(problema);
      anunciar(problema);
      return;
    }
    enviar({ tipo: 'editarMision', misionId: mision.id, borrador: b });
    aviso('✅', `Guardaste los cambios de "${b.titulo.trim()}".`);
    onCerrar();
  };

  return (
    <View style={styles.panel}>
      <Text style={[textTutor.h3, { color: palette.tinta }]} accessibilityRole="header">
        Editar misión
      </Text>

      {/* Nombre */}
      <View style={styles.campoGrupo}>
        <Text style={styles.etiqueta} nativeID={idNombre}>
          Nombre
        </Text>
        <TextInput
          value={b.titulo}
          onChangeText={(titulo) => cambiar({ titulo })}
          placeholder="Ej.: Leer 20 minutos"
          placeholderTextColor={palette.gris}
          style={styles.campo}
          accessibilityLabel="Nombre de la misión"
          accessibilityLabelledBy={idNombre}
          returnKeyType="done"
          maxLength={40}
        />
      </View>

      {/* A quién */}
      <View style={styles.campoGrupo}>
        <Text style={styles.etiqueta}>¿A quién?</Text>
        <ElegirNinoTutor ninos={Object.values(ninos)} valor={b.asignadaA} onCambiar={(asignadaA) => cambiar({ asignadaA })} />
        {b.asignadaA !== mision.ninoId && (
          <Text style={[textTutor.mini, { color: palette.gris }]}>Para {ninos[b.asignadaA]?.nombre} empezará de cero.</Text>
        )}
      </View>

      {/* Duración */}
      <View style={styles.campoGrupo}>
        <Text style={styles.etiqueta}>¿Cuánto dura?</Text>
        <ContadorTutor
          valor={`${b.duracion} min`}
          etiqueta="la duración"
          onMenos={() => cambiar({ duracion: limitar(b.duracion - 5) })}
          onMas={() => cambiar({ duracion: limitar(b.duracion + 5) })}
        />
      </View>

      {/* Recompensa */}
      <View style={styles.campoGrupo}>
        <Text style={styles.etiqueta}>¿Cuánto gana?</Text>
        <ContadorTutor
          valor={`${b.recompensa} min`}
          etiqueta="la recompensa"
          onMenos={() => {
            const recompensa = limitar(b.recompensa - 5);
            cambiar({ recompensa, xp: xpPorRecompensa(recompensa) });
          }}
          onMas={() => {
            const recompensa = limitar(b.recompensa + 5);
            cambiar({ recompensa, xp: xpPorRecompensa(recompensa) });
          }}
        />
        <View style={styles.premios} accessible accessibilityLabel={`Al aprobarla gana ${b.xp} XP y ${b.recompensa} minutos`}>
          <EtiquetaTutor texto={`+${b.xp} XP`} fondo={palette.ambarClaro} color={palette.ambarOscuro} />
          <EtiquetaTutor texto={`+${b.recompensa} min`} fondo={palette.esmeraldaClaro} color={palette.esmeraldaOscuro} />
        </View>
      </View>

      {/* Frecuencia */}
      <View style={styles.campoGrupo}>
        <Text style={styles.etiqueta}>¿Cada cuánto?</Text>
        <SegmentosTutor<Frecuencia>
          opciones={FRECUENCIAS.map((f) => ({ id: f, texto: f }))}
          valor={b.frecuencia}
          onCambiar={(frecuencia) => cambiar({ frecuencia })}
        />
        {b.frecuencia === 'Una vez' && (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Aparece hasta que la cumpla.</Text>
        )}
        {b.frecuencia === 'Fin de semana' && (
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Toca el sábado y el domingo.</Text>
        )}
        {b.frecuencia === 'Diaria' && <ElegirDiasTutor dias={b.dias} onCambiar={(dias) => cambiar({ dias })} />}
      </View>

      {error && (
        <Text style={[textTutor.etiqueta, { color: colors.error }]} accessibilityRole="alert">
          {error}
        </Text>
      )}

      {/* Mismo par de botones de la app: Cancelar (borde) y Guardar (relleno) */}
      <View style={styles.acciones}>
        <Pressable
          onPress={onCerrar}
          style={({ pressed }) => [styles.boton, styles.botonBorde, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Cancelar la edición"
        >
          <Text style={[textTutor.etiqueta, { color: palette.verdeOscuro }]}>Cancelar</Text>
        </Pressable>
        <Pressable
          onPress={guardar}
          style={({ pressed }) => [styles.boton, styles.botonRelleno, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Guardar los cambios"
        >
          <Icono nombre="check" color={palette.blanco} tamano={13} />
          <Text style={[textTutor.etiqueta, { color: palette.blanco }]}>Guardar cambios</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: space.md,
    backgroundColor: palette.fondo,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.verdeSuave,
    padding: space.md,
  },
  campoGrupo: { gap: space.xs + 2 },
  etiqueta: { ...textTutor.etiqueta, color: palette.tinta },
  campo: {
    ...textTutor.h3,
    minHeight: touch.min,
    color: colors.texto,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.bordeControl,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  premios: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  boton: {
    flexGrow: 1,
    flexBasis: 'auto',
    minHeight: touch.min,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderColor: palette.verdeOscuro,
  },
  botonBorde: { backgroundColor: palette.blanco },
  botonRelleno: { backgroundColor: palette.verdeOscuro },
});
