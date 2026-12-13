import Head from 'expo-router/head';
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

const ROTULO_COR = { verde: 'com luz ou sem relatos', amarelo: 'relatos de falta', vermelho: 'maioria sem luz' } as const;

const LEGENDA = [
  { cor: CORES_STATUS.verde, texto: 'Com luz ou sem relatos' },
  { cor: CORES_STATUS.amarelo, texto: 'Relatos de falta' },
  { cor: CORES_STATUS.vermelho, texto: 'Maioria sem luz' },
];

export default function MapaScreen() {
  const { status, erro, recarregar } = useStatus();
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
    <View style={styles.container} role="main">
      <Head><title>Paraty sem luz: mapa da falta de luz</title></Head>
      <MapaParaty bairros={geojson} selecionado={selecionado} onSelecionar={setSelecionado} />

      <SafeAreaView edges={['top']} style={styles.topo} pointerEvents="box-none">
        <View style={styles.cartao}>
          <View style={styles.cabecalho}>
            <View style={styles.tituloLinha}>
              <Text style={styles.titulo}>Paraty sem luz</Text>
              {dados.modo === 'simulado' && <Text style={styles.selo}>teste</Text>}
            </View>
            <Link href="/configuracoes" asChild>
              <Pressable accessibilityLabel="Configurações" hitSlop={10} style={styles.engrenagem}>
                <Text style={styles.textoEngrenagem}>⚙︎</Text>
              </Pressable>
            </Link>
          </View>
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
          <View style={styles.acoes}>
            <Pressable style={styles.botaoLocal} onPress={ondeEstou}>
              <Text style={styles.textoLocal}>📍 Relatar no meu bairro</Text>
            </Pressable>
            <Link href="/relatorio" asChild>
              <Pressable style={styles.botaoRelatorio} accessibilityLabel="Relatório para a Câmara">
                <Text style={styles.textoRelatorio}>Relatório</Text>
              </Pressable>
            </Link>
          </View>
          {avisoLocal && <Text style={styles.aviso}>{avisoLocal}</Text>}
          {erro && <Text style={styles.erro}>{erro}</Text>}
        </View>
      </SafeAreaView>

      {/* Alternativa ao mapa (canvas) para teclado e leitor de tela. */}
      <View style={styles.soLeitor} role="list" accessibilityLabel="Bairros e situação da luz">
        {BAIRROS_LOCAIS.map((b) => {
          const c = status.get(b.id)?.cor ?? 'verde';
          return (
            <Pressable key={b.id} role="listitem" onPress={() => setSelecionado(b.id)}
              accessibilityLabel={`${b.nome}: ${ROTULO_COR[c]}`}>
              <Text>{b.nome}</Text>
            </Pressable>
          );
        })}
      </View>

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
  soLeitor: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', left: -10000 },
  topo: { position: 'absolute', top: 0, left: 0, right: 0, padding: 12 },
  cartao: {
    backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 12, padding: 12, gap: 6,
    alignSelf: 'flex-start', maxWidth: 380,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, elevation: 4,
  },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { fontSize: 18, fontWeight: '700', color: '#1F3A5F' },
  selo: {
    fontSize: 10, fontWeight: '700', color: '#5B6773', backgroundColor: '#EEF1F4',
    borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, textTransform: 'uppercase',
  },
  engrenagem: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  textoEngrenagem: { fontSize: 20, color: '#5B6773' },
  resumo: { fontSize: 13, color: '#333' },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bolinha: { width: 10, height: 10, borderRadius: 5 },
  textoLegenda: { fontSize: 12, color: '#333' },
  acoes: { flexDirection: 'row', gap: 8, marginTop: 4 },
  botaoLocal: { flex: 1, backgroundColor: '#1F3A5F', borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  textoLocal: { color: '#fff', fontWeight: '700' },
  botaoRelatorio: {
    borderRadius: 8, paddingVertical: 11, paddingHorizontal: 14, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#1F3A5F',
  },
  textoRelatorio: { color: '#1F3A5F', fontWeight: '700' },
  aviso: { fontSize: 12, color: '#B7791F' },
  erro: { fontSize: 12, color: '#D64545' },
});
