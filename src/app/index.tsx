import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapaParaty } from '@/components/mapa-paraty';
import { CORES_STATUS } from '@/lib/mapa';

const LEGENDA = [
  { cor: CORES_STATUS.verde, texto: 'Com luz' },
  { cor: CORES_STATUS.amarelo, texto: 'Relatos de falta' },
  { cor: CORES_STATUS.vermelho, texto: 'Maioria sem luz' },
  { cor: CORES_STATUS.cinza, texto: 'Sem dados' },
];

export default function MapaScreen() {
  return (
    <View style={styles.container}>
      <MapaParaty />
      <SafeAreaView edges={['top']} style={styles.topo} pointerEvents="box-none">
        <View style={styles.cartao}>
          <Text style={styles.titulo}>Paraty sem luz</Text>
          <View style={styles.legenda}>
            {LEGENDA.map((item) => (
              <View key={item.texto} style={styles.item}>
                <View style={[styles.bolinha, { backgroundColor: item.cor }]} />
                <Text style={styles.textoLegenda}>{item.texto}</Text>
              </View>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topo: { position: 'absolute', top: 0, left: 0, right: 0, padding: 12 },
  cartao: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    alignSelf: 'flex-start',
    maxWidth: 360,
  },
  titulo: { fontSize: 18, fontWeight: '700', color: '#1F3A5F' },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bolinha: { width: 10, height: 10, borderRadius: 5 },
  textoLegenda: { fontSize: 12, color: '#333' },
});
