import { useCallback, useEffect, useState } from 'react';

import { armazenamento } from './armazenamento';
import { dados } from './dados';
import { enviarPendentes } from './fila-relatos';
import { haQuanto } from './tempo';
import type { StatusBairro } from './tipos';

const INTERVALO_MS = 20_000; // spec: mapa atualizado em até 30 s
const CHAVE = 'paraty:ultimo-status';

type Salvo = { em: string; lista: StatusBairro[] };

/** Status dos bairros. Sem internet, mostra o último status salvo e avisa a idade dele. */
export function useStatus() {
  const [status, setStatus] = useState<Map<number, StatusBairro>>(new Map());
  const [erro, setErro] = useState<string | null>(null);
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null);

  const recarregar = useCallback(async () => {
    try {
      await enviarPendentes();
      const lista = await dados.status();
      setStatus(new Map(lista.map((s) => [s.bairroId, s])));
      setAtualizadoEm(new Date());
      setErro(null);
      armazenamento.gravar(CHAVE, { em: new Date().toISOString(), lista } satisfies Salvo);
    } catch {
      const salvo = armazenamento.ler<Salvo>(CHAVE);
      if (salvo) {
        setStatus((atual) => (atual.size ? atual : new Map(salvo.lista.map((s) => [s.bairroId, s]))));
        setErro(`Sem conexão. Mostrando o mapa de ${haQuanto(salvo.em)}.`);
      } else {
        setErro('Sem conexão. Tente de novo em instantes.');
      }
    }
  }, []);

  useEffect(() => {
    recarregar();
    const t = setInterval(recarregar, INTERVALO_MS);
    const w = globalThis as { addEventListener?: (e: string, f: () => void) => void; removeEventListener?: (e: string, f: () => void) => void };
    w.addEventListener?.('online', recarregar);
    return () => {
      clearInterval(t);
      w.removeEventListener?.('online', recarregar);
    };
  }, [recarregar]);

  return { status, erro, atualizadoEm, recarregar };
}
