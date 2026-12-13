import { Link } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { dados } from '@/lib/dados';
import { relatarOuGuardar } from '@/lib/fila-relatos';
import { CORES_BOTAO, CORES_STATUS } from '@/lib/mapa';
import { haQuanto } from '@/lib/tempo';
import type { Bairro, Localizacao, Protocolo, StatusBairro, StatusRelato } from '@/lib/tipos';

const ROTULO = {
  vermelho: 'Maioria sem luz',
  amarelo: 'Há relatos de falta',
  verde: 'Com luz',
} as const;

interface Props {
  bairro: Bairro;
  status?: StatusBairro;
  local?: Localizacao;
  onFechar: () => void;
  onMudou: () => void;
}

export function PainelBairro({ bairro, status, local, onFechar, onMudou }: Props) {
  const [meu, setMeu] = useState<{ status: StatusRelato; em: string } | null>(null);
  const [protocolos, setProtocolos] = useState<Protocolo[]>([]);
  const [meusIds, setMeusIds] = useState<Set<number>>(new Set());
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [numero, setNumero] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);

  const carregar = useCallback(async () => {
    const [ultimo, abertos, meus] = await Promise.all([
      dados.meuUltimoRelato(bairro.id),
      dados.protocolosAbertos(bairro.id),
      dados.meusProtocolos(),
    ]);
    setMeu(ultimo);
    setProtocolos(abertos);
    setMeusIds(new Set(meus.map((p) => p.id)));
  }, [bairro.id]);

  useEffect(() => {
    setAviso(null);
    setMostrarForm(false);
    carregar();
  }, [carregar]);

  const executar = async (acao: () => Promise<void>, ok: string) => {
    setEnviando(true);
    setAviso(null);
    try {
      await acao();
      setAviso(ok);
      await carregar();
      onMudou();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível enviar');
    } finally {
      setEnviando(false);
    }
  };

  const relatar = async (s: StatusRelato) => {
    setEnviando(true);
    setAviso(null);
    try {
      const r = await relatarOuGuardar(bairro.id, s, local);
      setAviso(
        r === 'guardado'
          ? 'Sem internet. Guardamos seu relato e enviamos assim que a conexão voltar.'
          : s === 'sem_luz' ? 'Relato enviado. Obrigado!' : 'Que bom! Relato enviado.',
      );
      if (r === 'enviado') {
        await carregar();
        onMudou();
      }
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não foi possível enviar.');
    } finally {
      setEnviando(false);
    }
  };

  const cadastrar = () =>
    executar(async () => {
      const existente = await dados.buscarProtocolo(numero);
      if (existente) throw new Error(`Este protocolo já foi cadastrado (${existente.resolvido ? 'resolvido' : `aberto ${haQuanto(existente.abertoEm)}`}).`);
      await dados.cadastrarProtocolo(numero, bairro.id, new Date().toISOString());
      setNumero('');
      setMostrarForm(false);
    }, 'Protocolo cadastrado.');

  const cor = status?.cor ?? 'verde';
  const precisaConfirmar = meu?.status === 'sem_luz' && Date.now() - new Date(meu.em).getTime() > 24 * 3600_000;

  return (
    <View style={styles.painel}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nome}>{bairro.nome}</Text>
            <View style={styles.linha}>
              <View style={[styles.bolinha, { backgroundColor: CORES_STATUS[cor] }]} />
              <Text style={styles.sub}>
                {ROTULO[cor]} · {status?.semLuz ?? 0} sem luz · {status?.voltou ?? 0} com luz
              </Text>
            </View>
            <Link href={{ pathname: '/bairro/[slug]', params: { slug: bairro.slug } }} style={styles.historico}>
              Ver histórico da semana ›
            </Link>
          </View>
          <Pressable onPress={onFechar} hitSlop={12} accessibilityLabel="Fechar">
            <Text style={styles.fechar}>✕</Text>
          </Pressable>
        </View>

        {precisaConfirmar && <Text style={styles.pergunta}>Você relatou falta {haQuanto(meu.em)}. Ainda sem luz?</Text>}
        {meu && !precisaConfirmar && (
          <Text style={styles.meu}>
            Seu último relato: {meu.status === 'sem_luz' ? 'sem luz' : 'luz voltou'} {haQuanto(meu.em)}
          </Text>
        )}

        <View style={styles.botoes}>
          <Pressable disabled={enviando} style={[styles.botao, { backgroundColor: CORES_BOTAO.vermelho }]} onPress={() => relatar('sem_luz')}>
            <Text style={styles.textoBotao}>{precisaConfirmar ? 'Ainda sem luz' : 'Estou sem luz'}</Text>
          </Pressable>
          <Pressable disabled={enviando} style={[styles.botao, { backgroundColor: CORES_BOTAO.verde }]} onPress={() => relatar('voltou')}>
            <Text style={styles.textoBotao}>A luz voltou</Text>
          </Pressable>
        </View>
        {enviando && <ActivityIndicator />}
        {aviso && <Text style={styles.aviso}>{aviso}</Text>}

        <Text style={styles.secao}>Protocolos Enel abertos ({protocolos.length})</Text>
        {protocolos.length === 0 && <Text style={styles.sub}>Nenhum protocolo aberto neste bairro.</Text>}
        {protocolos.map((p) => (
          <View key={p.id} style={styles.protocolo}>
            <Text style={styles.numero}>{p.numero}</Text>
            <Text style={styles.sub}>aberto {haQuanto(p.abertoEm)}</Text>
            {meusIds.has(p.id) && (
              <Pressable onPress={() => executar(() => dados.resolverProtocolo(p.id), 'Protocolo marcado como resolvido.')}>
                <Text style={styles.link}>Resolvido</Text>
              </Pressable>
            )}
          </View>
        ))}

        {mostrarForm ? (
          <View style={styles.form}>
            <TextInput
              value={numero}
              onChangeText={setNumero}
              placeholder="Número do protocolo"
              inputMode="numeric"
              style={styles.input}
            />
            <Pressable disabled={enviando || numero.trim().length < 4} style={[styles.botao, styles.botaoSec]} onPress={cadastrar}>
              <Text style={[styles.textoBotao, { color: '#1F3A5F' }]}>Salvar</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setMostrarForm(true)}>
            <Text style={styles.link}>+ Cadastrar meu protocolo</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  painel: {
    position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '60%',
    backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, elevation: 8,
  },
  conteudo: { padding: 16, gap: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  cabecalho: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  nome: { fontSize: 20, fontWeight: '700', color: '#1F3A5F' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  bolinha: { width: 10, height: 10, borderRadius: 5 },
  sub: { fontSize: 13, color: '#555' },
  fechar: { fontSize: 18, color: '#555', padding: 4 },
  pergunta: { fontSize: 15, fontWeight: '600', color: '#B7791F' },
  meu: { fontSize: 13, color: '#555' },
  botoes: { flexDirection: 'row', gap: 10 },
  botao: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  botaoSec: { flex: 0, paddingHorizontal: 16, backgroundColor: '#E8EEF5' },
  textoBotao: { color: '#fff', fontWeight: '700', fontSize: 16 },
  aviso: { fontSize: 13, color: '#1F3A5F' },
  secao: { fontSize: 15, fontWeight: '700', color: '#1F3A5F', marginTop: 6 },
  historico: { color: '#1F3A5F', fontWeight: '600', fontSize: 13, marginTop: 6 },
  protocolo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  numero: { fontFamily: 'monospace', fontSize: 14, color: '#222' },
  link: { color: '#2563EB', fontWeight: '600', fontSize: 14 },
  form: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, fontSize: 15 },
});
