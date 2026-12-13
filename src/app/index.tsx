import * as Location from 'expo-location';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapaParaty } from '@/components/mapa-paraty';
import { PainelBairro } from '@/components/painel-bairro';
import { BAIRROS_LOCAIS } from '@/lib/bairros';
import { dados } from '@/lib/dados';
import { bairroNoPonto, bairrosColoridos } from '@/lib/geo';
import { CORES_STATUS } from '@/lib/mapa';
import type { Localizacao } from '@/lib/tipos';
import { useStatus } from '@/lib/use-status';

const LEGENDA = [
  { cor: CORES_STATUS.verde, texto: 'Com luz ou sem relatos' },
  { cor: CORES_STATUS.amarelo, texto: 'Relatos de falta' },
  { cor: CORES_STATUS.vermelho, texto: 'Maioria sem luz' },
];

export default function MapaScreen() {
  const { status, erro, atualizadoEm, recarregar } = useStatus();
  const [selecionado, setSelecionado] = useState<number | null>(null);
  const [local, setLocal] = useState<Localizacao | undefined>();
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);

  const geojson = useMemo(() => bairrosColoridos(status), [status]);
  const resumo = useMemo(() => {
    const v = [...status.values()];
    return {
      semLuz: v.filter((s) => s.cor === 'vermelho' || s.cor === 'amarelo').length,
      protocolos: v.reduce((n, s) => n + s.protocolosAbertos, 0),
    };
  }, [status]);
  const bairro = BAIRROS_LOCAIS.find((b) => b.id === selecionado);

  const ondeEstou = async () => {
    setAvisoLocal(null);
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) {
      setAvisoLocal('Sem permissão de localização. Toque no seu bairro no mapa.');
      return;
    }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const { latitude: lat, longitude: lon, accuracy } = pos.coords;
    setLocal({ lat, lon, precisaoM: accuracy ?? 0 });
    const id = bairroNoPonto(lon, lat);
    if (id) setSelecionado(id);
    else setAvisoLocal('Você parece estar fora de Paraty. Toque no seu bairro no mapa.');
  };

  return (
    <View style={styles.container}>
      <MapaParaty bairros={geojson} selecionado={selecionado} onSelecionar={setSelecionado} />

      <SafeAreaView edges={['top']} style={styles.topo} pointerEvents="box-none">
        <View style={styles.cartao}>
          <Text style={styles.titulo}>Paraty sem luz</Text>
          <Text style={styles.resumo}>
            {resumo.semLuz} bairros com falta · {resumo.protocolos} protocolos abertos
          </Text>
          <View style={styles.legenda}>
            {LEGENDA.map((item) => (
              <View key={item.texto} style={styles.item}>
                <View style={[styles.bolinha, { backgroundColor: item.cor }]} />
                <Text style={styles.textoLegenda}>{item.texto}</Text>
              </View>
            ))}
          </View>
          <Pressable style={styles.botaoLocal} onPress={ondeEstou}>
            <Text style={styles.textoLocal}>📍 Relatar no meu bairro</Text>
          </Pressable>
          {avisoLocal && <Text style={styles.aviso}>{avisoLocal}</Text>}
          {erro && <Text style={styles.erro}>{erro}</Text>}
          <View style={styles.links}>
            <Link href="/relatorio" style={styles.link}>Ver relatório</Link>
            <Link href="/privacidade" style={styles.linkDiscreto}>Privacidade</Link>
          </View>
          <Text style={styles.rodape}>
            {dados.modo === 'simulado' ? 'Dados simulados · ' : ''}
            {atualizadoEm ? `atualizado ${atualizadoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'carregando…'}
          </Text>
        </View>
      </SafeAreaView>

      {bairro && (
        <PainelBairro
          bairro={bairro}
          status={status.get(bairro.id)}
          local={local}
          onFechar={() => setSelecionado(null)}
          onMudou={recarregar}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topo: { position: 'absolute', top: 0, left: 0, right: 0, padding: 12 },
  cartao: {
    backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 12, padding: 12, gap: 6,
    alignSelf: 'flex-start', maxWidth: 380,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, elevation: 4,
  },
  titulo: { fontSize: 18, fontWeight: '700', color: '#1F3A5F' },
  resumo: { fontSize: 13, color: '#333' },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bolinha: { width: 10, height: 10, borderRadius: 5 },
  textoLegenda: { fontSize: 12, color: '#333' },
  botaoLocal: { backgroundColor: '#1F3A5F', borderRadius: 8, paddingVertical: 10, alignItems: 'center', marginTop: 2 },
  textoLocal: { color: '#fff', fontWeight: '700' },
  aviso: { fontSize: 12, color: '#B7791F' },
  erro: { fontSize: 12, color: '#D64545' },
  rodape: { fontSize: 11, color: '#666' },
  links: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  link: { color: '#1F3A5F', fontWeight: '700', fontSize: 14, paddingVertical: 6 },
  linkDiscreto: { color: '#5B6773', fontSize: 13, paddingVertical: 6 },
});
