import { useCallback, useEffect, useState } from 'react';

import { dados } from './dados';
import type { StatusBairro } from './tipos';

const INTERVALO_MS = 20_000; // spec: mapa atualizado em até 30 s

export function useStatus() {
  const [status, setStatus] = useState<Map<number, StatusBairro>>(new Map());
  const [erro, setErro] = useState<string | null>(null);
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null);

  const recarregar = useCallback(async () => {
    try {
      const lista = await dados.status();
      setStatus(new Map(lista.map((s) => [s.bairroId, s])));
      setAtualizadoEm(new Date());
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar');
    }
  }, []);

  useEffect(() => {
    recarregar();
    const t = setInterval(recarregar, INTERVALO_MS);
    return () => clearInterval(t);
  }, [recarregar]);

  return { status, erro, atualizadoEm, recarregar };
}
