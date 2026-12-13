/** Chave-valor simples: localStorage na web, memória no app nativo (temporário). */
const memoria = new Map<string, string>();
const ls: Storage | undefined = (globalThis as { localStorage?: Storage }).localStorage;

export const armazenamento = {
  ler<T>(chave: string): T | null {
    const v = ls ? ls.getItem(chave) : (memoria.get(chave) ?? null);
    return v ? (JSON.parse(v) as T) : null;
  },
  gravar(chave: string, valor: unknown) {
    const v = JSON.stringify(valor);
    if (ls) ls.setItem(chave, v);
    else memoria.set(chave, v);
  },
};

export function uuid(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
