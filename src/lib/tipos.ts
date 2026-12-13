export type Cor = 'verde' | 'amarelo' | 'vermelho';
export type StatusRelato = 'sem_luz' | 'voltou';

export interface Bairro {
  id: number;
  slug: string;
  nome: string;
  zona: 'urbana' | 'rural';
}

export interface StatusBairro {
  bairroId: number;
  cor: Cor;
  semLuz: number;
  voltou: number;
  protocolosAbertos: number;
}

export interface Protocolo {
  id: number;
  numero: string;
  bairroId: number;
  abertoEm: string; // ISO
}

export interface LinhaRelatorio {
  bairroId: number;
  horasComFalta: number;
  horasMaioriaSemLuz: number;
  relatos: number;
  protocolosRegistrados: number;
  protocolosAbertos: number;
}

/** Período contínuo com a mesma cor (histórico do bairro). */
export interface PeriodoHistorico {
  cor: Cor;
  de: string;
  ate: string;
}

export interface Localizacao {
  lat: number;
  lon: number;
  precisaoM: number;
}

/** Contrato único do app com o backend. Implementado pelo mock e pelo Supabase. */
export interface Dados {
  modo: 'simulado' | 'supabase';
  usuarioId(): Promise<string>;
  bairros(): Promise<Bairro[]>;
  status(): Promise<StatusBairro[]>;
  relatar(bairroId: number, status: StatusRelato, local?: Localizacao, feitoEm?: string): Promise<void>;
  meuUltimoRelato(bairroId: number): Promise<{ status: StatusRelato; em: string } | null>;
  protocolosAbertos(bairroId?: number): Promise<Protocolo[]>;
  buscarProtocolo(numero: string): Promise<(Protocolo & { resolvido: boolean }) | null>;
  cadastrarProtocolo(numero: string, bairroId: number, abertoEm: string): Promise<void>;
  meusProtocolos(): Promise<Protocolo[]>;
  resolverProtocolo(id: number): Promise<void>;
  relatorio(inicio: Date, fim: Date): Promise<LinhaRelatorio[]>;
  historico(bairroId: number, inicio: Date, fim: Date): Promise<PeriodoHistorico[]>;
}

export class ErroDados extends Error {}
