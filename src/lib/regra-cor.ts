import type { Cor, StatusRelato } from './tipos';

/**
 * Espelho em TypeScript de paraty.status_bairros() (spec status-bairros).
 * Usado SÓ pelo modo simulado. Em produção a regra roda no banco.
 */
export interface RelatoRegra {
  userId: string;
  bairroId: number;
  status: StatusRelato;
  em: number; // epoch ms
}
export interface ProtocoloRegra {
  userId: string;
  bairroId: number;
  aberto: boolean;
}

const H = 3600_000;

export function calcularCores(
  bairroIds: number[],
  relatos: RelatoRegra[],
  protocolos: ProtocoloRegra[],
  agora = Date.now(),
) {
  const ultimo = new Map<string, RelatoRegra>();
  for (const r of relatos) {
    if (r.em > agora) continue;
    const k = `${r.bairroId}|${r.userId}`;
    const atual = ultimo.get(k);
    if (!atual || r.em >= atual.em) ultimo.set(k, r);
  }
  const ultimos = [...ultimo.values()];

  const ativos = ultimos.filter((u) => {
    if (u.status === 'voltou') return u.em > agora - 24 * H;
    const desconsiderar =
      u.em < agora - 72 * H &&
      ultimos.some(
        (v) =>
          v.bairroId === u.bairroId &&
          v.userId !== u.userId &&
          v.status === 'voltou' &&
          v.em > u.em &&
          v.em > agora - 24 * H,
      );
    return !desconsiderar;
  });

  return bairroIds.map((bairroId) => {
    const votos = new Map<string, boolean>();
    for (const a of ativos.filter((x) => x.bairroId === bairroId))
      votos.set(a.userId, (votos.get(a.userId) ?? false) || a.status === 'sem_luz');
    const prot = protocolos.filter((p) => p.aberto && p.bairroId === bairroId);
    for (const p of prot) votos.set(p.userId, true);
    const semLuz = [...votos.values()].filter(Boolean).length;
    const voltou = votos.size - semLuz;
    let cor: Cor = 'cinza';
    if (semLuz >= 3 && semLuz / (semLuz + voltou) > 0.8) cor = 'vermelho';
    else if (semLuz > 0) cor = 'amarelo';
    else if (voltou > 0) cor = 'verde';
    return { bairroId, cor, semLuz, voltou, protocolosAbertos: prot.length };
  });
}
