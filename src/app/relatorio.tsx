import Head from 'expo-router/head';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BAIRROS_LOCAIS } from '@/lib/bairros';
import { dados } from '@/lib/dados';
import { CORES_STATUS } from '@/lib/mapa';
import type { LinhaRelatorio } from '@/lib/tipos';

const PERIODOS = [
  { dias: 1, rotulo: '24 horas' },
  { dias: 7, rotulo: '7 dias' },
  { dias: 30, rotulo: '30 dias' },
];

const fmtData = (d: Date) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtHoras = (h: number) => `${Math.round(h)} h`;

export default function RelatorioScreen() {
  const params = useLocalSearchParams<{ dias?: string }>();
  const dias = PERIODOS.some((p) => String(p.dias) === params.dias) ? Number(params.dias) : 7;
  // Datas só no cliente: o HTML estático é gerado no build e não pode divergir.
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => setAgora(new Date()), [dias]);
  const { inicio, fim } = useMemo(() => {
    const f = agora ?? new Date(0);
    return { fim: f, inicio: new Date(f.getTime() - dias * 86_400_000) };
  }, [agora, dias]);

  const [linhas, setLinhas] = useState<LinhaRelatorio[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!agora) return;
    setLinhas(null);
    dados.relatorio(inicio, fim).then(setLinhas).catch((e) => setErro(String(e?.message ?? e)));
  }, [agora, inicio, fim]);

  const afetados = useMemo(
    () =>
      (linhas ?? [])
        .filter((l) => l.horasComFalta > 0 || l.protocolosAbertos > 0)
        .sort((a, b) => b.horasComFalta - a.horasComFalta)
        .map((l) => ({ ...l, bairro: BAIRROS_LOCAIS.find((b) => b.id === l.bairroId)! })),
    [linhas],
  );
  const total = (k: keyof LinhaRelatorio) => (linhas ?? []).reduce((n, l) => n + Number(l[k]), 0);
  const maxHoras = Math.max(1, ...afetados.map((a) => a.horasComFalta));
  const pior = afetados[0];
  const rurais = afetados.filter((a) => a.bairro.zona === 'rural').length;

  const manchete = !linhas
    ? 'Carregando relatório…'
    : afetados.length === 0
      ? `Nenhum bairro com falta de luz relatada nos últimos ${PERIODOS.find((p) => p.dias === dias)?.rotulo}.`
      : `${afetados.length} ${afetados.length === 1 ? 'bairro ficou' : 'bairros ficaram'} sem luz. ${pior.bairro.nome} passou ${fmtHoras(pior.horasComFalta)} no escuro.`;

  const copiarLink = async () => {
    if (Platform.OS !== 'web') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: '#fff' }} role="main">
      <Head><title>Relatório · Paraty sem luz</title></Head>
      <View style={styles.faixa}>
        <View style={styles.miolo}>
          <Text style={styles.sobre}>
            Relatório de faltas de energia · Paraty (RJ){agora ? ` · ${fmtData(inicio)} a ${fmtData(fim)}` : ''}
          </Text>
          <Text style={styles.manchete} accessibilityRole="header">{manchete}</Text>
          <View style={styles.acoes}>
            {PERIODOS.map((p) => (
              <Pressable
                key={p.dias}
                onPress={() => router.setParams({ dias: String(p.dias) })}
                style={[styles.chip, p.dias === dias && styles.chipAtivo]}
              >
                <Text style={[styles.chipTexto, p.dias === dias && styles.chipTextoAtivo]}>{p.rotulo}</Text>
              </Pressable>
            ))}
            {Platform.OS === 'web' && (
              <>
                <Pressable onPress={copiarLink} style={styles.botaoClaro}>
                  <Text style={styles.botaoClaroTexto}>{copiado ? 'Link copiado' : 'Copiar link'}</Text>
                </Pressable>
                <Pressable onPress={() => window.print()} style={styles.botaoContorno}>
                  <Text style={styles.botaoContornoTexto}>Salvar PDF</Text>
                </Pressable>
              </>
            )}
            <Link href="/" style={styles.voltar}>Voltar ao mapa</Link>
          </View>
        </View>
      </View>

      <View style={[styles.miolo, styles.corpo]}>
        {erro && <Text style={{ color: CORES_STATUS.vermelho }}>{erro}</Text>}
        <View style={styles.numeros}>
          <Numero valor={fmtHoras(total('horasComFalta'))} rotulo="com falta de luz, somando todos os bairros" destaque />
          <Numero valor={String(total('protocolosAbertos'))} rotulo={`protocolos Enel abertos (${total('protocolosRegistrados')} registrados no período)`} />
          <Numero valor={String(total('relatos'))} rotulo="relatos de moradores" />
          <Numero valor={`${rurais} de ${afetados.length}`} rotulo="bairros afetados são rurais" />
        </View>

        <Text style={styles.secao}>Horas com falta de luz por bairro</Text>
        {afetados.map((a) => (
          <View key={a.bairroId} style={styles.linha}>
            <Text style={styles.nome}>{a.bairro.nome}</Text>
            <View style={styles.trilho}>
              <View
                style={[
                  styles.barra,
                  {
                    width: `${(a.horasComFalta / maxHoras) * 100}%`,
                    backgroundColor: a.horasMaioriaSemLuz > 0 ? CORES_STATUS.vermelho : CORES_STATUS.amarelo,
                  },
                ]}
              />
            </View>
            <Text style={styles.valor}>{fmtHoras(a.horasComFalta)}</Text>
            <Text style={styles.prot}>{a.protocolosAbertos} protoc.</Text>
          </View>
        ))}

        <Text style={styles.nota}>
          Horas estimadas a partir dos relatos de moradores e dos protocolos abertos na Enel, medidas a cada 15 minutos.
          {dados.modo === 'simulado' ? ' Dados simulados.' : ''} {agora ? `Gerado em ${agora.toLocaleString('pt-BR')} · ` : ''}
          paraty.mschulz.dev
        </Text>
      </View>
    </ScrollView>
  );
}

function Numero({ valor, rotulo, destaque }: { valor: string; rotulo: string; destaque?: boolean }) {
  return (
    <View style={styles.numero}>
      <Text style={[styles.numeroValor, destaque && { color: '#B42318' }]}>{valor}</Text>
      <Text style={styles.numeroRotulo}>{rotulo}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: { backgroundColor: '#1F3A5F', paddingVertical: 36, paddingHorizontal: 20 },
  miolo: { width: '100%', maxWidth: 1040, alignSelf: 'center', gap: 12 },
  sobre: { color: '#C9D6E5', fontSize: 14 },
  manchete: { color: '#fff', fontSize: 34, lineHeight: 38, fontWeight: '700' },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 6 },
  chip: { borderRadius: 18, borderWidth: 1, borderColor: '#C9D6E5', paddingHorizontal: 14, paddingVertical: 10 },
  chipAtivo: { backgroundColor: '#fff' },
  chipTexto: { color: '#fff', fontWeight: '600' },
  chipTextoAtivo: { color: '#1F3A5F' },
  botaoClaro: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11 },
  botaoClaroTexto: { color: '#1F3A5F', fontWeight: '700' },
  botaoContorno: { borderWidth: 1, borderColor: '#C9D6E5', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  botaoContornoTexto: { color: '#fff', fontWeight: '600' },
  voltar: { color: '#C9D6E5', fontWeight: '600', paddingHorizontal: 8, paddingVertical: 10 },
  corpo: { paddingHorizontal: 20, paddingVertical: 28, gap: 16 },
  numeros: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  numero: { flexGrow: 1, flexBasis: 200, gap: 2 },
  numeroValor: { fontSize: 36, fontWeight: '700', color: '#1F3A5F' },
  numeroRotulo: { fontSize: 14, color: '#5B6773' },
  secao: { fontSize: 22, fontWeight: '700', color: '#1F3A5F', marginTop: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#E2E8EE' },
  nome: { width: 150, fontWeight: '600', fontSize: 15 },
  trilho: { flex: 1, height: 14, borderRadius: 7, backgroundColor: '#EEF2F6', overflow: 'hidden' },
  barra: { height: 14, borderRadius: 7 },
  valor: { width: 56, textAlign: 'right', fontSize: 15 },
  prot: { width: 80, textAlign: 'right', fontSize: 13, color: '#5B6773' },
  nota: { fontSize: 13, color: '#5B6773', marginTop: 8 },
});
