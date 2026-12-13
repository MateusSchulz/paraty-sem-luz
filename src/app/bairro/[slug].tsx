import Head from 'expo-router/head';
import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BAIRROS_LOCAIS } from '@/lib/bairros';
import { dados } from '@/lib/dados';
import { CORES_STATUS } from '@/lib/mapa';
import type { PeriodoHistorico } from '@/lib/tipos';

const DIAS = 7;
const H = 3_600_000;
const SEM_DADOS = '#E9EEF2';

export function generateStaticParams() {
  return BAIRROS_LOCAIS.map((b) => ({ slug: b.slug }));
}

const fmtHoras = (h: number) => (h < 1 ? `${Math.round(h * 60)} min` : `${Math.round(h)} h`);
const fmtDia = (d: Date) => d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }).replace('.', '');

export default function HistoricoBairroScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const bairro = BAIRROS_LOCAIS.find((b) => b.slug === slug);
  // Datas só no cliente: o HTML estático é gerado no build.
  const [hoje, setHoje] = useState<Date | null>(null);
  useEffect(() => {
    const d = new Date();
    d.setHours(24, 0, 0, 0); // fim do dia de hoje
    setHoje(d);
  }, []);
  const [periodos, setPeriodos] = useState<PeriodoHistorico[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!bairro || !hoje) return;
    dados
      .historico(bairro.id, new Date(hoje.getTime() - DIAS * 24 * H), hoje)
      .then(setPeriodos)
      .catch((e) => setErro(String(e?.message ?? e)));
  }, [bairro, hoje]);

  const resumo = useMemo(() => {
    const faltas = (periodos ?? []).filter((p) => p.cor !== 'verde');
    // Períodos de falta encostados (amarelo -> vermelho) contam como uma queda só.
    const quedas: number[] = [];
    let fimAnterior = -1;
    for (const p of faltas) {
      const de = Date.parse(p.de);
      const dur = (Date.parse(p.ate) - de) / H;
      if (de === fimAnterior) quedas[quedas.length - 1] += dur;
      else quedas.push(dur);
      fimAnterior = Date.parse(p.ate);
    }
    return {
      horas: quedas.reduce((a, b) => a + b, 0),
      quedas: quedas.length,
      maior: quedas.length ? Math.max(...quedas) : 0,
    };
  }, [periodos]);

  if (!bairro) {
    return (
      <View style={styles.miolo}>
        <Text style={styles.titulo}>Bairro não encontrado</Text>
        <Link href="/" style={styles.voltar}>Voltar ao mapa</Link>
      </View>
    );
  }

  const dias = hoje
    ? Array.from({ length: DIAS }, (_, i) => {
        const fim = hoje.getTime() - i * 24 * H;
        return { ini: fim - 24 * H, fim };
      })
    : [];

  return (
    <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={styles.miolo} role="main">
      <Head><title>{`Histórico de ${bairro.nome} · Paraty sem luz`}</title></Head>
      <Text style={styles.sobretitulo}>Histórico · últimos {DIAS} dias</Text>
      <Text style={styles.titulo} accessibilityRole="header">{bairro.nome}</Text>

      {erro && <Text style={styles.erro}>{erro}</Text>}
      {!periodos && !erro && <ActivityIndicator />}

      {periodos && (
        <>
          <View style={styles.numeros}>
            <Numero valor={fmtHoras(resumo.horas)} rotulo="com falta de luz" />
            <Numero valor={String(resumo.quedas)} rotulo={resumo.quedas === 1 ? 'queda' : 'quedas'} />
            <Numero valor={resumo.maior ? fmtHoras(resumo.maior) : '–'} rotulo="maior falta" />
          </View>

          <View style={styles.grade} accessibilityLabel={`Linha do tempo de ${bairro.nome}`}>
            <View style={styles.linha}>
              <Text style={styles.dia} />
              <View style={styles.horas}>
                {['0h', '6h', '12h', '18h', '24h'].map((h) => (
                  <Text key={h} style={styles.hora}>{h}</Text>
                ))}
              </View>
            </View>
            {dias.map(({ ini, fim }) => (
              <View key={ini} style={styles.linha}>
                <Text style={styles.dia}>{fmtDia(new Date(ini))}</Text>
                <View style={styles.faixa}>
                  {periodos
                    .filter((p) => Date.parse(p.ate) > ini && Date.parse(p.de) < fim)
                    .map((p) => {
                      const de = Math.max(Date.parse(p.de), ini);
                      const ate = Math.min(Date.parse(p.ate), fim);
                      return (
                        <View
                          key={p.de}
                          style={{
                            position: 'absolute', top: 0, bottom: 0,
                            left: `${((de - ini) / (24 * H)) * 100}%`,
                            width: `${((ate - de) / (24 * H)) * 100}%`,
                            backgroundColor: CORES_STATUS[p.cor],
                          }}
                        />
                      );
                    })}
                </View>
              </View>
            ))}
          </View>

          <View style={styles.legenda}>
            <Item cor={CORES_STATUS.verde} texto="Com luz ou sem relatos" />
            <Item cor={CORES_STATUS.amarelo} texto="Relatos de falta" />
            <Item cor={CORES_STATUS.vermelho} texto="Maioria sem luz" />
            <Item cor={SEM_DADOS} texto="Sem dados" />
          </View>
          {dados.modo === 'simulado' && <Text style={styles.nota}>Versão de teste: histórico simulado.</Text>}
        </>
      )}

      <Link href="/" style={styles.voltar}>Voltar ao mapa</Link>
    </ScrollView>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <View style={styles.numero}>
      <Text style={styles.valor}>{valor}</Text>
      <Text style={styles.rotulo}>{rotulo}</Text>
    </View>
  );
}

function Item({ cor, texto }: { cor: string; texto: string }) {
  return (
    <View style={styles.item}>
      <View style={[styles.bolinha, { backgroundColor: cor }]} />
      <Text style={styles.textoLegenda}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  miolo: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 24, gap: 16 },
  sobretitulo: { fontSize: 13, fontWeight: '600', color: '#5B6773', textTransform: 'uppercase', letterSpacing: 0.5 },
  titulo: { fontSize: 30, fontWeight: '700', color: '#1F3A5F', marginTop: -8 },
  numeros: { flexDirection: 'row', gap: 12 },
  numero: { flex: 1, backgroundColor: '#F5F7F9', borderRadius: 10, padding: 12, gap: 2 },
  valor: { fontSize: 22, fontWeight: '700', color: '#14202B' },
  rotulo: { fontSize: 12, color: '#5B6773' },
  grade: { gap: 6 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dia: { width: 52, fontSize: 12, color: '#33404D', textTransform: 'capitalize' },
  horas: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  hora: { fontSize: 10, color: '#5B6773' },
  faixa: { flex: 1, height: 22, borderRadius: 4, overflow: 'hidden', backgroundColor: SEM_DADOS, position: 'relative' },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bolinha: { width: 10, height: 10, borderRadius: 5 },
  textoLegenda: { fontSize: 12, color: '#33404D' },
  nota: { fontSize: 12, color: '#5B6773' },
  erro: { color: '#D64545' },
  voltar: { color: '#1F3A5F', fontWeight: '700', fontSize: 15, paddingVertical: 8 },
});
