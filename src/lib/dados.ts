import { criarDadosSimulados } from './dados-simulados';
import { criarDadosSupabase } from './dados-supabase';
import type { Dados } from './tipos';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Sem as variáveis do Supabase, o app roda com dados simulados. */
export const dados: Dados = url && chave ? criarDadosSupabase(url, chave) : criarDadosSimulados();
