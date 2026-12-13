import { armazenamento, uuid } from './armazenamento';
import { BAIRROS_LOCAIS } from './bairros';
import { calcularCores, type RelatoRegra } from './regra-cor';
import { ErroDados, type Cor, type Dados, type PeriodoHistorico, type Protocolo, type StatusRelato } from './tipos';

/**
 * Backend simulado (sem Supabase). Guarda tudo no navegador e já vem com
 * relatos de exemplo para o mapa não nascer todo verde. Mesmo contrato do Supabase.
 */
interface Estado {
  versao: 1;
  relatos: RelatoRegra[];
  protocolos: (Protocolo & { userId: string; resolvidoEm: string | null })[];
}

const CHAVE = 'paraty-sem-luz:simulado';
const H = 3600_000;

function semente(): Estado {
  const agora = Date.now();
  const porSlug = new Map(BAIRROS_LOCAIS.map((b) => [b.slug, b.id]));
  const relatos: RelatoRegra[] = [];
  const add = (slug: string, sem: number, voltou: number, horas: number) => {
    const bairroId = porSlug.get(slug);
    if (!bairroId) return;
    for (let i = 0; i < sem; i++)
      relatos.push({ userId: `exemplo-${slug}-s${i}`, bairroId, status: 'sem_luz', em: agora - horas * H - i * 60_000 });
    for (let i = 0; i < voltou; i++)
      relatos.push({ userId: `exemplo-${slug}-v${i}`, bairroId, status: 'voltou', em: agora - 2 * H - i * 60_000 });
  };
  add('trindade', 9, 1, 30);
  add('ponte-branca', 6, 0, 50);
  add('condado', 4, 0, 50);
  add('corumbe', 3, 2, 5);
  add('taquari', 2, 0, 3);
  add('pantanal', 1, 3, 4);
  add('centro-historico', 0, 4, 1);
  add('jabaquara', 0, 2, 1);
  const protocolos: Estado['protocolos'] = [
    { id: 1, numero: '2026121300001', bairroId: porSlug.get('trindade') ?? 1, abertoEm: new Date(agora - 30 * H).toISOString(), userId: 'exemplo-trindade-s0', resolvidoEm: null },
    { id: 2, numero: '2026121300002', bairroId: porSlug.get('ponte-branca') ?? 1, abertoEm: new Date(agora - 50 * H).toISOString(), userId: 'exemplo-ponte-branca-s0', resolvidoEm: null },
    { id: 3, numero: '2026121300003', bairroId: porSlug.get('ponte-branca') ?? 1, abertoEm: new Date(agora - 26 * H).toISOString(), userId: 'exemplo-ponte-branca-s1', resolvidoEm: null },
  ];
  return { versao: 1, relatos, protocolos };
}

function carregar(): Estado {
  const e = armazenamento.ler<Estado>(CHAVE);
  if (e?.versao === 1) return e;
  const novo = semente();
  armazenamento.gravar(CHAVE, novo);
  return novo;
}

const espera = () => new Promise((r) => setTimeout(r, 150));

export function criarDadosSimulados(): Dados {
  const usuario = (): string => {
    let id = armazenamento.ler<string>('paraty-sem-luz:usuario');
    if (!id) {
      id = uuid();
      armazenamento.gravar('paraty-sem-luz:usuario', id);
    }
    return id;
  };
  const publico = (p: Estado['protocolos'][number]): Protocolo => ({
    id: p.id, numero: p.numero, bairroId: p.bairroId, abertoEm: p.abertoEm,
  });

  return {
    modo: 'simulado',
    async usuarioId() { return usuario(); },
    async bairros() { return BAIRROS_LOCAIS; },
    async status() {
      await espera();
      const e = carregar();
      return calcularCores(
        BAIRROS_LOCAIS.map((b) => b.id),
        e.relatos,
        e.protocolos.map((p) => ({ userId: p.userId, bairroId: p.bairroId, aberto: !p.resolvidoEm })),
      );
    },
    async relatar(bairroId: number, status: StatusRelato) {
      await espera();
      const e = carregar();
      const eu = usuario();
      const recente = e.relatos.some((r) => r.userId === eu && r.bairroId === bairroId && r.em > Date.now() - 2 * 60_000);
      if (recente) throw new ErroDados('Aguarde 2 minutos para enviar outro relato neste bairro');
      e.relatos.push({ userId: eu, bairroId, status, em: Date.now() });
      armazenamento.gravar(CHAVE, e);
    },
    async meuUltimoRelato(bairroId: number) {
      const eu = usuario();
      const meus = carregar().relatos.filter((r) => r.userId === eu && r.bairroId === bairroId);
      const u = meus.sort((a, b) => b.em - a.em)[0];
      return u ? { status: u.status, em: new Date(u.em).toISOString() } : null;
    },
    async protocolosAbertos(bairroId?: number) {
      return carregar().protocolos
        .filter((p) => !p.resolvidoEm && (bairroId === undefined || p.bairroId === bairroId))
        .sort((a, b) => a.abertoEm.localeCompare(b.abertoEm))
        .map(publico);
    },
    async buscarProtocolo(numero: string) {
      const p = carregar().protocolos.find((x) => x.numero === numero.trim());
      return p ? { ...publico(p), resolvido: !!p.resolvidoEm } : null;
    },
    async cadastrarProtocolo(numero: string, bairroId: number, abertoEm: string) {
      await espera();
      const e = carregar();
      const n = numero.trim();
      if (!/^[0-9A-Za-z./-]{4,40}$/.test(n)) throw new ErroDados('Número de protocolo inválido');
      if (e.protocolos.some((p) => p.numero === n)) throw new ErroDados('Este protocolo já foi cadastrado');
      const id = Math.max(0, ...e.protocolos.map((p) => p.id)) + 1;
      e.protocolos.push({ id, numero: n, bairroId, abertoEm, userId: usuario(), resolvidoEm: null });
      armazenamento.gravar(CHAVE, e);
    },
    async meusProtocolos() {
      const eu = usuario();
      return carregar().protocolos.filter((p) => p.userId === eu && !p.resolvidoEm).map(publico);
    },
    async resolverProtocolo(id: number) {
      const e = carregar();
      const p = e.protocolos.find((x) => x.id === id && x.userId === usuario());
      if (!p) throw new ErroDados('Só quem cadastrou pode marcar como resolvido');
      p.resolvidoEm = new Date().toISOString();
      armazenamento.gravar(CHAVE, e);
    },
    async relatorio(inicio: Date, fim: Date) {
      // Simulação: horas com falta = tempo desde o relato "sem luz" mais antigo
      // ainda ativo (limitado ao período). Em produção vem dos snapshots.
      await espera();
      const e = carregar();
      const ini = inicio.getTime();
      const end = Math.min(fim.getTime(), Date.now());
      const cores = calcularCores(
        BAIRROS_LOCAIS.map((b) => b.id),
        e.relatos,
        e.protocolos.map((p) => ({ userId: p.userId, bairroId: p.bairroId, aberto: !p.resolvidoEm })),
      );
      return BAIRROS_LOCAIS.map((b) => {
        const doBairro = e.relatos.filter((r) => r.bairroId === b.id && r.em >= ini && r.em < end);
        const cor = cores.find((c) => c.bairroId === b.id)?.cor ?? 'verde';
        const primeiro = Math.min(...doBairro.filter((r) => r.status === 'sem_luz').map((r) => r.em), end);
        const horas = cor === 'verde' ? 0 : Math.round((end - Math.max(primeiro, ini)) / H);
        const prot = e.protocolos.filter((p) => p.bairroId === b.id);
        return {
          bairroId: b.id,
          horasComFalta: horas,
          horasMaioriaSemLuz: cor === 'vermelho' ? horas : 0,
          relatos: doBairro.length,
          protocolosRegistrados: prot.filter((p) => new Date(p.abertoEm).getTime() >= ini).length,
          protocolosAbertos: prot.filter((p) => !p.resolvidoEm).length,
        };
      });
    },
    async historico(bairroId: number, inicio: Date, fim: Date) {
      await espera();
      const e = carregar();
      const atual = calcularCores(
        [bairroId],
        e.relatos,
        e.protocolos.map((p) => ({ userId: p.userId, bairroId: p.bairroId, aberto: !p.resolvidoEm })),
      )[0]?.cor ?? 'verde';
      return historicoSimulado(bairroId, inicio.getTime(), Math.min(fim.getTime(), Date.now()), atual);
    },
  };
}

/** Semana inventada, mas estável por bairro, terminando na cor atual. */
function historicoSimulado(bairroId: number, ini: number, fim: number, atual: Cor): PeriodoHistorico[] {
  let semente = bairroId * 9301 + 49297;
  const aleatorio = () => ((semente = (semente * 9301 + 49297) % 233280) / 233280);
  const Q = 15 * 60_000;
  const passos = Math.max(0, Math.floor((fim - ini) / Q));
  const cores: Cor[] = Array(passos).fill('verde');
  const quedas = Math.floor(aleatorio() * 4);
  for (let q = 0; q < quedas; q++) {
    const inicio = Math.floor(aleatorio() * passos);
    const duracao = 4 + Math.floor(aleatorio() * 80); // 1 h a 21 h
    const cor: Cor = aleatorio() < 0.4 ? 'vermelho' : 'amarelo';
    for (let i = inicio; i < Math.min(passos, inicio + duracao); i++) cores[i] = cor;
  }
  // Termina na cor de agora (a falta atual começa algumas horas antes).
  if (atual !== 'verde') for (let i = Math.max(0, passos - 8 - Math.floor(aleatorio() * 40)); i < passos; i++) cores[i] = atual;
  const periodos: PeriodoHistorico[] = [];
  cores.forEach((cor, i) => {
    const de = ini + i * Q;
    const ultimo = periodos[periodos.length - 1];
    if (ultimo && ultimo.cor === cor) ultimo.ate = new Date(de + Q).toISOString();
    else periodos.push({ cor, de: new Date(de).toISOString(), ate: new Date(de + Q).toISOString() });
  });
  return periodos;
}
