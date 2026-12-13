export type Cor = 'verde' | 'amarelo' | 'vermelho' | 'cinza';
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
  relatar(bairroId: number, status: StatusRelato, local?: Localizacao): Promise<void>;
  meuUltimoRelato(bairroId: number): Promise<{ status: StatusRelato; em: string } | null>;
  protocolosAbertos(bairroId?: number): Promise<Protocolo[]>;
  buscarProtocolo(numero: string): Promise<(Protocolo & { resolvido: boolean }) | null>;
  cadastrarProtocolo(numero: string, bairroId: number, abertoEm: string): Promise<void>;
  meusProtocolos(): Promise<Protocolo[]>;
  resolverProtocolo(id: number): Promise<void>;
}

export class ErroDados extends Error {}
