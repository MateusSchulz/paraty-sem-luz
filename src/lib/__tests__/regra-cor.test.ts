import { calcularCores, type RelatoRegra } from '../regra-cor';

const H = 3_600_000;
const AGORA = Date.UTC(2026, 11, 13, 12);
const r = (userId: string, status: RelatoRegra['status'], horasAtras: number, bairroId = 1): RelatoRegra => ({
  userId, bairroId, status, em: AGORA - horasAtras * H,
});
const cor = (relatos: RelatoRegra[], protocolos: Parameters<typeof calcularCores>[2] = []) =>
  calcularCores([1], relatos, protocolos, AGORA)[0];

describe('regra de cor (espelho de status_bairros)', () => {
  it('sem relatos é verde (não existe cinza)', () => {
    expect(cor([]).cor).toBe('verde');
  });

  it('um relato de falta deixa amarelo', () => {
    expect(cor([r('a', 'sem_luz', 1)]).cor).toBe('amarelo');
  });

  it('vermelho exige mais de 80% e pelo menos 3 pessoas', () => {
    expect(cor([r('a', 'sem_luz', 1), r('b', 'sem_luz', 1)]).cor).toBe('amarelo');
    expect(cor([r('a', 'sem_luz', 1), r('b', 'sem_luz', 1), r('c', 'sem_luz', 1)]).cor).toBe('vermelho');
    const quatroUm = ['a', 'b', 'c', 'd'].map((u) => r(u, 'sem_luz', 1)).concat(r('e', 'voltou', 1));
    expect(cor(quatroUm).cor).toBe('amarelo'); // 80% não é mais que 80%
  });

  it('vale só o último relato de cada pessoa', () => {
    expect(cor([r('a', 'sem_luz', 5), r('a', 'voltou', 1)]).cor).toBe('verde');
  });

  it('"sem luz" não expira sozinho, mesmo depois de dias', () => {
    expect(cor([r('a', 'sem_luz', 24 * 5)]).cor).toBe('amarelo');
  });

  it('"sem luz" com mais de 72 h cai quando um vizinho diz que voltou', () => {
    const c = cor([r('a', 'sem_luz', 80), r('b', 'voltou', 2)]);
    expect(c.cor).toBe('verde');
    expect(c.semLuz).toBe(0);
  });

  it('"voltou" vale 24 h', () => {
    expect(cor([r('a', 'voltou', 23)]).voltou).toBe(1);
    expect(cor([r('a', 'voltou', 25)]).voltou).toBe(0);
  });

  it('protocolo aberto conta como sem luz para quem cadastrou', () => {
    const c = cor([], [{ userId: 'a', bairroId: 1, aberto: true }, { userId: 'b', bairroId: 1, aberto: false }]);
    expect(c.cor).toBe('amarelo');
    expect(c.protocolosAbertos).toBe(1);
  });
});
