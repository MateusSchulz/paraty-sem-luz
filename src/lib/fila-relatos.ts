import { armazenamento } from './armazenamento';
import { dados } from './dados';
import type { Localizacao, StatusRelato } from './tipos';

/**
 * Relatos feitos sem internet ficam guardados no aparelho e são enviados
 * quando a conexão volta (falta de luz costuma derrubar a internet também).
 */
type Pendente = { bairroId: number; status: StatusRelato; local?: Localizacao; feitoEm: string };

const CHAVE = 'paraty:relatos-pendentes';

const ler = () => armazenamento.ler<Pendente[]>(CHAVE) ?? [];
const gravar = (fila: Pendente[]) => armazenamento.gravar(CHAVE, fila);

export function ehFalhaDeRede(e: unknown): boolean {
  const nav = (globalThis as { navigator?: { onLine?: boolean } }).navigator;
  if (nav?.onLine === false) return true;
  const msg = e instanceof Error ? e.message : String(e);
  return /failed to fetch|network|load failed|timeout|internet/i.test(msg);
}

/** Envia o relato. Sem internet, guarda para depois e devolve 'guardado'. */
export async function relatarOuGuardar(
  bairroId: number,
  status: StatusRelato,
  local?: Localizacao,
): Promise<'enviado' | 'guardado'> {
  try {
    await dados.relatar(bairroId, status, local);
    return 'enviado';
  } catch (e) {
    if (!ehFalhaDeRede(e)) throw e;
    // Só o último relato de cada bairro importa para a cor.
    gravar([...ler().filter((p) => p.bairroId !== bairroId), { bairroId, status, local, feitoEm: new Date().toISOString() }]);
    return 'guardado';
  }
}

export const pendentes = () => ler().length;

/** Tenta enviar os relatos guardados. Devolve quantos foram enviados. */
export async function enviarPendentes(): Promise<number> {
  const fila = ler();
  if (!fila.length) return 0;
  const restantes: Pendente[] = [];
  let enviados = 0;
  for (const p of fila) {
    try {
      await dados.relatar(p.bairroId, p.status, p.local, p.feitoEm);
      enviados++;
    } catch (e) {
      if (ehFalhaDeRede(e)) restantes.push(p); // outros erros (ex.: limite de 2 min) descartam o relato
    }
  }
  gravar(restantes);
  return enviados;
}
