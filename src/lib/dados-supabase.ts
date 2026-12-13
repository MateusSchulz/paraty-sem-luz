import { createClient } from '@supabase/supabase-js';

import { BAIRROS_LOCAIS } from './bairros';
import { ErroDados, type Dados, type PeriodoHistorico, type StatusBairro } from './tipos';

/** Backend real: Supabase, schema "paraty". Ativado quando há EXPO_PUBLIC_SUPABASE_URL. */
export function criarDadosSupabase(url: string, chave: string): Dados {
  const sb = createClient(url, chave, { db: { schema: 'paraty' } });

  const garantirSessao = async () => {
    const { data } = await sb.auth.getSession();
    if (data.session) return data.session.user.id;
    const { data: anon, error } = await sb.auth.signInAnonymously();
    if (error || !anon.user) throw new ErroDados('Não foi possível iniciar a sessão');
    return anon.user.id;
  };
  const falhar = (error: { message: string } | null) => {
    if (error) throw new ErroDados(error.message);
  };

  return {
    modo: 'supabase',
    usuarioId: garantirSessao,
    async bairros() {
      const { data, error } = await sb.from('bairros').select('id, slug, nome, zona').order('id');
      falhar(error);
      return data?.length ? data : BAIRROS_LOCAIS;
    },
    async status() {
      const { data, error } = await sb.rpc('status_bairros');
      falhar(error);
      return (data ?? []).map(
        (s: { bairro_id: number; cor: StatusBairro['cor']; sem_luz: number; voltou: number; protocolos_abertos: number }) => ({
          bairroId: s.bairro_id, cor: s.cor, semLuz: s.sem_luz, voltou: s.voltou, protocolosAbertos: s.protocolos_abertos,
        }),
      );
    },
    async relatar(bairroId, status, local, feitoEm) {
      await garantirSessao();
      const { data, error } = await sb.from('relatos').insert({ bairro_id: bairroId, status, ...(feitoEm ? { informado_em: feitoEm } : {}) }).select('id').single();
      falhar(error);
      if (local && data) {
        await sb.from('relato_localizacoes').insert({
          relato_id: data.id,
          ponto: `SRID=4326;POINT(${local.lon} ${local.lat})`,
          precisao_m: local.precisaoM,
        });
      }
    },
    async meuUltimoRelato(bairroId) {
      await garantirSessao();
      const { data } = await sb.from('relatos').select('status, criado_em')
        .eq('bairro_id', bairroId).order('criado_em', { ascending: false }).limit(1).maybeSingle();
      return data ? { status: data.status, em: data.criado_em } : null;
    },
    async protocolosAbertos(bairroId) {
      let q = sb.from('protocolos_abertos_publico').select('id, numero, bairro_id, aberto_em').order('aberto_em');
      if (bairroId !== undefined) q = q.eq('bairro_id', bairroId);
      const { data, error } = await q;
      falhar(error);
      return (data ?? []).map((p) => ({ id: p.id, numero: p.numero, bairroId: p.bairro_id, abertoEm: p.aberto_em }));
    },
    async buscarProtocolo(numero) {
      const { data } = await sb.rpc('buscar_protocolo', { p_numero: numero.trim() });
      const p = data?.[0];
      return p ? { id: 0, numero: p.numero, bairroId: p.bairro_id, abertoEm: p.aberto_em, resolvido: p.resolvido } : null;
    },
    async cadastrarProtocolo(numero, bairroId, abertoEm) {
      await garantirSessao();
      const { error } = await sb.from('protocolos').insert({ numero: numero.trim(), bairro_id: bairroId, aberto_em: abertoEm });
      if (error?.code === '23505') throw new ErroDados('Este protocolo já foi cadastrado');
      falhar(error);
    },
    async meusProtocolos() {
      await garantirSessao();
      const { data } = await sb.from('protocolos').select('id, numero, bairro_id, aberto_em');
      const abertos = new Set((await this.protocolosAbertos()).map((p) => p.id));
      return (data ?? []).filter((p) => abertos.has(p.id))
        .map((p) => ({ id: p.id, numero: p.numero, bairroId: p.bairro_id, abertoEm: p.aberto_em }));
    },
    async resolverProtocolo(id) {
      await garantirSessao();
      const { error } = await sb.from('protocolo_eventos').insert({ protocolo_id: id, tipo: 'resolvido' });
      falhar(error);
    },
    async relatorio(inicio, fim) {
      const { data, error } = await sb.rpc('relatorio', { inicio: inicio.toISOString(), fim: fim.toISOString() });
      falhar(error);
      return (data ?? []).map((l: Record<string, number>) => ({
        bairroId: l.bairro_id,
        horasComFalta: Number(l.horas_com_falta),
        horasMaioriaSemLuz: Number(l.horas_maioria_sem_luz),
        relatos: l.relatos,
        protocolosRegistrados: l.protocolos_registrados,
        protocolosAbertos: l.protocolos_abertos,
      }));
    },
    async historico(bairroId, inicio, fim) {
      const { data, error } = await sb.rpc('historico_bairro', {
        bairro: bairroId, inicio: inicio.toISOString(), fim: fim.toISOString(),
      });
      falhar(error);
      return (data ?? []) as PeriodoHistorico[];
    },
  };
}
