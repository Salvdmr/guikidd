import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ventana } from '@/components/ui/Ventana';
import { Icono } from '@/components/ui/Icono';
import { useFamilia } from '@/lib/familia';
import { calcularNivel } from '@/lib/progreso';
import { TUTOR } from '@/lib/datos';
import { palette, radius, space, textNino, touch } from '@/theme/tokens';

/**
 * Ventana "¿Quién eres hoy?" para cambiar de niño dentro del modo niño.
 * Se abre desde la pestaña Perfil, el botón con el nombre del niño y su avatar.
 */

const SelectorContext = createContext<() => void>(() => {});

export function useAbrirSelectorNino() {
  return useContext(SelectorContext);
}

export function SelectorNinoProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const abrir = useCallback(() => setVisible(true), []);

  return (
    <SelectorContext.Provider value={abrir}>
      {children}
      <SelectorNino visible={visible} onCerrar={() => setVisible(false)} />
    </SelectorContext.Provider>
  );
}

function SelectorNino({ visible, onCerrar }: { visible: boolean; onCerrar: () => void }) {
  const router = useRouter();
  const { ninos, ninoActivoId, misionesDe, enviar } = useFamilia();

  const lista = useMemo(() => Object.values(ninos), [ninos]);

  const elegir = (id: string) => {
    enviar({ tipo: 'elegirNino', ninoId: id });
    onCerrar();
    // El cambio lo muestra el indicador del Modo Niño (animado y anunciado a VoiceOver).
    router.navigate('/nino');
  };

  return (
    <Ventana visible={visible} onCerrar={onCerrar}>
      <View style={styles.encabezado}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sobretitulo}>PERFILES FAMILIARES</Text>
          <Text style={[textNino.h2, styles.titulo]} accessibilityRole="header">
            ¿Quién eres hoy? 👦👧
          </Text>
        </View>
        <Pressable
          onPress={onCerrar}
          style={styles.cerrar}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          hitSlop={8}
        >
          <Icono nombre="cerrar" color={palette.gris} tamano={14} />
        </Pressable>
      </View>
      <Text style={[textNino.etiqueta, styles.descripcion]}>
        Cada niño tiene sus propias misiones sincronizadas con {TUTOR.nombre}, sus minutos ganados y su
        propio nivel de aventura:
      </Text>

      <View style={styles.lista}>
        {lista.map((n) => {
          const elegido = n.id === ninoActivoId;
          const misiones = misionesDe(n.id);
          const enCurso = misiones.filter((m) => m.estado === 'en_curso').length;
          const esperando = misiones.filter((m) => m.estado === 'enviada').length;
          const nivel = calcularNivel(n.xp).nivel;
          return (
            <Pressable
              key={n.id}
              onPress={() => elegir(n.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: elegido }}
              accessibilityLabel={`${n.nombre}, ${n.edad} años, nivel ${nivel}, ${n.minutos} minutos`}
              style={[styles.fila, elegido ? styles.filaElegida : styles.filaNormal]}
            >
              <View style={[styles.avatar, elegido && { backgroundColor: palette.lila }]}>
                <Text style={styles.emoji}>{n.avatar}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nombreFila}>
                  <Text style={[textNino.h3, { color: palette.tinta }]}>{n.nombre}</Text>
                  <Text style={styles.edad}>{n.edad} años</Text>
                </View>
                <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>
                  Nivel {nivel} • <Text style={{ color: palette.ambarMedio }}>⏱️ {n.minutos} min</Text>
                </Text>
                <Text style={[textNino.mini, { color: palette.gris }]}>
                  {misiones.length} misiones • {enCurso} en curso • {esperando} esperando a {TUTOR.nombre}
                </Text>
              </View>
              {elegido ? (
                <View style={styles.marca}>
                  <Icono nombre="check" color={palette.blanco} tamano={13} />
                </View>
              ) : (
                <Text style={styles.elegir}>Elegir</Text>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.pie}>
        <Pressable
          onPress={() => {
            onCerrar();
            router.replace('/');
          }}
          style={[styles.botonPie, { backgroundColor: palette.campo }]}
          accessibilityRole="button"
        >
          <Text style={[textNino.etiqueta, { color: palette.tintaSuave }]}>Inicio</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            onCerrar();
            router.replace('/tutor');
          }}
          style={[styles.botonPie, { backgroundColor: palette.verdeClaro }]}
          accessibilityRole="button"
        >
          <Text style={[textNino.etiqueta, { color: palette.verdeOscuro }]}>🌱 Modo Tutor</Text>
        </Pressable>
      </View>
    </Ventana>
  );
}

const styles = StyleSheet.create({
  encabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, marginBottom: space.sm },
  sobretitulo: {
    ...textNino.mini,
    alignSelf: 'flex-start',
    color: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
    letterSpacing: 0.5,
  },
  titulo: { color: palette.tinta, marginTop: space.xs },
  cerrar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  descripcion: { color: palette.gris, marginBottom: space.md },
  lista: { gap: space.sm + 2, marginBottom: space.lg },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md + 2,
    borderRadius: radius.md,
    borderWidth: 2,
    minHeight: touch.min,
  },
  filaElegida: { borderColor: palette.lila, backgroundColor: palette.lilaClaro },
  filaNormal: { borderColor: palette.borde, backgroundColor: palette.blanco },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: palette.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 26 },
  nombreFila: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  edad: {
    ...textNino.mini,
    color: palette.gris,
    backgroundColor: palette.blanco,
    borderWidth: 1,
    borderColor: palette.borde,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    overflow: 'hidden',
  },
  marca: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.lila,
    alignItems: 'center',
    justifyContent: 'center',
  },
  elegir: {
    ...textNino.etiqueta,
    color: palette.lilaOscuro,
    backgroundColor: palette.lilaClaro,
    paddingHorizontal: space.md + 2,
    paddingVertical: space.xs + 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  pie: {
    flexDirection: 'row',
    gap: space.sm,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: palette.campo,
  },
  botonPie: {
    flex: 1,
    minHeight: touch.min,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
