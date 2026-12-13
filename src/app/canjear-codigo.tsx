import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { IconoCategoria } from '@/components/ui/IconoCategoria';
import { AvatarNino } from '@/components/ui/AvatarNino';
import { Personajes } from '@/components/brand/Personajes';
import { EncabezadoTutor } from '@/components/tutor/Comunes';
import { useFamilia } from '@/lib/familia';
import { useSesionTutor } from '@/lib/sesionTutor';
import { anunciar } from '@/lib/anunciar';
import { formatearCodigo, LARGO_CODIGO, limpiarCodigo, revisarCodigo } from '@/lib/codigoWeb';
import type { ActividadCodigo } from '@/lib/codigoWeb';
import { colors, fonts, palette, radius, space, textTutor, touch } from '@/theme/tokens';

/**
 * Canjear el código de una actividad hecha en la web de Guikidd.
 * 1. El tutor escribe el código: "GK-" ya viene puesto, los guiones salen solos y no se
 *    pueden escribir 0, O, 1 ni I (la web no los usa). Al completarlo dice de qué actividad es.
 * 2. Elige qué hijo o hijos la hicieron (en la web suelen ser actividades en familia).
 * 3. La XP entra a cada niño, que abre su premio con "Abrir mi premio".
 * Se valida sin internet con el dígito de control del código (ver codigoWeb.ts).
 */
export default function CanjearCodigo() {
  const router = useRouter();
  const { desbloqueado } = useSesionTutor();
  const { ninos, codigosCanjeados, enviar } = useFamilia();
  const lista = Object.values(ninos);
  const [limpio, setLimpio] = useState('');
  const [elegidos, setElegidos] = useState<string[]>(lista.length === 1 ? [lista[0].id] : []);
  const [canjeado, setCanjeado] = useState<{ actividad: ActividadCodigo; nombres: string[] } | null>(null);
  const [enfocado, setEnfocado] = useState(false);
  const refCampo = useRef<TextInputInstance>(null);

  if (!desbloqueado) return <Redirect href="/pin" />;

  const resultado = revisarCodigo(limpio);
  const repetido = resultado.estado === 'valido' && codigosCanjeados.includes(resultado.codigo);
  const listo = resultado.estado === 'valido' && !repetido;
  const faltan = LARGO_CODIGO - limpio.length;

  const cambiar = (texto: string) => {
    const nuevo = limpiarCodigo(texto);
    setLimpio(nuevo);
    const r = revisarCodigo(nuevo);
    if (r.estado === 'valido') {
      anunciar(codigosCanjeados.includes(r.codigo) ? 'Este código ya se canjeó.' : `Código correcto: ${r.actividad.titulo}, ${r.actividad.xp} XP.`);
    } else if (r.estado === 'invalido') {
      anunciar('El código no calza. Revisa las letras.');
    }
  };

  const alternar = (id: string) =>
    setElegidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));

  const canjear = () => {
    if (resultado.estado !== 'valido' || repetido || elegidos.length === 0) return;
    enviar({ tipo: 'canjearCodigoWeb', codigo: resultado.codigo, actividad: resultado.actividad, ninoIds: elegidos });
    const nombres = elegidos.map((id) => ninos[id].nombre);
    setCanjeado({ actividad: resultado.actividad, nombres });
    anunciar(`¡Lo lograron! ${resultado.actividad.xp} XP para ${unir(nombres)}.`);
  };

  const otro = () => {
    setCanjeado(null);
    setLimpio('');
    setElegidos(lista.length === 1 ? [lista[0].id] : []);
    setTimeout(() => refCampo.current?.focus(), 100);
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/tutor/biblioteca'));

  // 3. Premio entregado: la misma tarjeta naranja de "Actividad realizada" de la web.
  if (canjeado) {
    const a = canjeado.actividad;
    return (
      <Screen scroll contenidoStyle={styles.contenido}>
        <View style={styles.premio}>
          <View style={styles.medalla} accessible={false}>
            <Icono nombre="trofeo" color={palette.ambarOscuro} tamano={26} />
          </View>
          <Text style={[textTutor.etiqueta, styles.centro, { color: palette.tinta, letterSpacing: 1 }]}>ACTIVIDAD DE LA WEB</Text>
          <Text style={[styles.premioTitulo, styles.centro]} accessibilityRole="header">
            ¡Lo lograron!
          </Text>
          <Text style={[styles.premioXp, styles.centro]}>+{a.xp} XP</Text>
          <Text style={[textTutor.cuerpo, styles.centro, { color: palette.tinta }]}>
            {unir(canjeado.nombres)} · {a.titulo}
          </Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Personajes ancho={120} animo="feliz" adornos={false} />
        </View>
        <Text style={[textTutor.cuerpo, styles.centro, { color: palette.tintaSuave }]}>
          {canjeado.nombres.length === 1 ? 'Le aparecerá su premio' : 'Les aparecerá su premio'} al entrar a su perfil.
        </Text>
        <View style={styles.botones}>
          <Boton texto="Canjear otro código" onPress={otro} modo="tutor" variante="secundario" style={styles.botonFlex} />
          <Boton texto="Listo" onPress={volver} modo="tutor" style={styles.botonFlex} />
        </View>
      </Screen>
    );
  }

  const bordeCampo =
    resultado.estado === 'invalido' || repetido ? colors.error : listo ? palette.verdeOscuro : enfocado ? colors.focoTutor : colors.bordeControl;

  return (
    <Screen scroll contenidoStyle={styles.contenido}>
      <EncabezadoTutor
        titulo="Canjear código de la web"
        bajada="Cuando terminan una actividad en la web de Guikidd, aparece un código en la tarjeta naranja. Escríbelo aquí y tu hijo recibe su XP."
        volver={{ texto: 'Biblioteca', onPress: volver }}
      />

      {/* 1. El código */}
      <View style={styles.seccion}>
        <Text style={[textTutor.h2, { color: palette.tinta }]} nativeID="etiqueta-codigo">
          Código de la actividad
        </Text>
        <Pressable
          onPress={() => refCampo.current?.focus()}
          style={[styles.campo, { borderColor: bordeCampo, borderWidth: enfocado || resultado.estado !== 'incompleto' ? 2 : 1 }]}
          accessible={false}
        >
          <Text style={styles.prefijo} accessible={false}>
            GK-
          </Text>
          <TextInput
            ref={refCampo}
            value={formatearCodigo(limpio)}
            onChangeText={cambiar}
            onFocus={() => setEnfocado(true)}
            onBlur={() => setEnfocado(false)}
            placeholder="XXXX-XXXXX"
            placeholderTextColor={palette.gris}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            returnKeyType="done"
            style={styles.input}
            accessibilityLabel="Código de la actividad. Empieza con G K guion, ya escrito"
            accessibilityHint="Escribe las letras y números que siguen"
          />
          {listo && <Icono nombre="checkCirculo" color={palette.verdeOscuro} tamano={22} />}
        </Pressable>

        {/* Ayuda y estado del código, siempre en texto (no solo color) */}
        {resultado.estado === 'invalido' ? (
          <Text style={[textTutor.etiqueta, { color: colors.error }]} accessibilityRole="alert">
            El código no calza. Revisa las letras con la tarjeta de la web.
          </Text>
        ) : repetido ? (
          <Text style={[textTutor.etiqueta, { color: colors.error }]} accessibilityRole="alert">
            Este código ya se canjeó. Cada código sirve una vez.
          </Text>
        ) : resultado.estado === 'incompleto' ? (
          <Text style={[textTutor.cuerpo, { color: palette.gris }]}>
            {limpio.length === 0
              ? 'Cópialo de la tarjeta naranja, por ejemplo FRAS‑K7MP5. No hay 0 ni O, ni 1 ni I: así no se confunden.'
              : `Te ${faltan === 1 ? 'falta 1 carácter' : `faltan ${faltan} caracteres`}.`}
          </Text>
        ) : null}

        {resultado.estado === 'valido' && !repetido && (
          <View style={styles.actividad}>
            <IconoCategoria icono={resultado.actividad.icono} categoria={resultado.actividad.categoria} tamano={44} fondoBlanco />
            <View style={{ flex: 1 }}>
              <Text style={[textTutor.h3, { color: palette.tinta }]}>{resultado.actividad.titulo}</Text>
              <Text style={[textTutor.cuerpo, { color: palette.verdeOscuro }]}>+{resultado.actividad.xp} XP por niño</Text>
            </View>
          </View>
        )}
      </View>

      {/* 2. Quién la hizo: aparece cuando el código está bien */}
      {listo && (
        <View style={styles.seccion}>
          <Text style={[textTutor.h2, { color: palette.tinta }]} accessibilityRole="header">
            ¿Quién la hizo?
          </Text>
          <Text style={[textTutor.cuerpo, { color: palette.tintaSuave }]}>Puedes elegir a más de uno.</Text>
          {lista.map((n) => {
            const activo = elegidos.includes(n.id);
            return (
              <Pressable
                key={n.id}
                onPress={() => alternar(n.id)}
                style={[styles.nino, activo && styles.ninoActivo]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: activo }}
                accessibilityLabel={n.nombre}
              >
                <AvatarNino nino={n} tamano={36} />
                <Text style={[textTutor.h3, { color: palette.tinta, flex: 1 }]}>{n.nombre}</Text>
                <View style={[styles.check, activo && styles.checkActivo]} accessible={false}>
                  {activo && <Icono nombre="check" color={palette.blanco} tamano={14} />}
                </View>
              </Pressable>
            );
          })}
          <Boton
            texto={
              elegidos.length === 0
                ? 'Elige a quién darle el premio'
                : `Dar +${resultado.estado === 'valido' ? resultado.actividad.xp : 0} XP a ${elegidos.length === 1 ? ninos[elegidos[0]].nombre : `${elegidos.length} hijos`}`
            }
            onPress={canjear}
            modo="tutor"
            disabled={elegidos.length === 0}
            vibracion="exito"
            ancho
          />
        </View>
      )}
    </Screen>
  );
}

/** "Mateo", "Mateo y Sofía", "Mateo, Rafael y Sofía". */
function unir(nombres: string[]) {
  if (nombres.length <= 1) return nombres[0] ?? '';
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

const styles = StyleSheet.create({
  contenido: { gap: space.lg, paddingTop: space.md, paddingBottom: space.xl, maxWidth: 560 },
  centro: { textAlign: 'center' },
  seccion: { gap: space.md, backgroundColor: palette.blanco, borderRadius: radius.lg, padding: space.lg },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch.min + 12,
    borderRadius: radius.pill,
    backgroundColor: palette.fondo,
    paddingHorizontal: space.lg,
    gap: 2,
  },
  prefijo: { fontFamily: fonts.cuerpoBold, fontSize: 22, letterSpacing: 2, color: palette.tinta },
  input: { flex: 1, outlineWidth: 0, fontFamily: fonts.cuerpoBold, fontSize: 22, letterSpacing: 2, color: palette.tinta, paddingVertical: space.sm },
  actividad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.verdeClaro,
    borderRadius: radius.md,
    padding: space.md,
  },
  nino: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touch.min + 8,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: palette.borde,
    backgroundColor: palette.fondo,
  },
  ninoActivo: { borderWidth: 2, borderColor: palette.verdeOscuro, backgroundColor: palette.verdeClaro },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: palette.bordeControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkActivo: { backgroundColor: palette.verdeOscuro, borderColor: palette.verdeOscuro },
  premio: {
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: palette.ambar,
    borderRadius: radius.xl,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    marginTop: space.xl,
  },
  medalla: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  premioTitulo: { fontFamily: fonts.tituloBold, fontSize: 26, lineHeight: 32, color: palette.tinta },
  premioXp: { fontFamily: fonts.titulo, fontSize: 44, lineHeight: 50, color: palette.tinta },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  botonFlex: { flexGrow: 1, flexBasis: 'auto' },
});
