const mockRelatar = jest.fn();
jest.mock('../dados', () => ({ dados: { relatar: (...a: unknown[]) => mockRelatar(...a) } }));

import { armazenamento } from '../armazenamento';
import { enviarPendentes, pendentes, relatarOuGuardar } from '../fila-relatos';

const semRede = () => Promise.reject(new TypeError('Failed to fetch'));

beforeEach(() => {
  mockRelatar.mockReset();
  armazenamento.gravar('paraty:relatos-pendentes', []);
});

describe('fila de relatos offline', () => {
  it('envia na hora quando há internet', async () => {
    mockRelatar.mockResolvedValue(undefined);
    await expect(relatarOuGuardar(1, 'sem_luz')).resolves.toBe('enviado');
    expect(pendentes()).toBe(0);
  });

  it('guarda sem internet e mantém só o último relato do bairro', async () => {
    mockRelatar.mockImplementation(semRede);
    await expect(relatarOuGuardar(1, 'sem_luz')).resolves.toBe('guardado');
    await relatarOuGuardar(1, 'voltou');
    await relatarOuGuardar(2, 'sem_luz');
    expect(pendentes()).toBe(2);
  });

  it('envia os guardados quando a conexão volta, com a hora real', async () => {
    mockRelatar.mockImplementation(semRede);
    await relatarOuGuardar(1, 'sem_luz');
    mockRelatar.mockReset().mockResolvedValue(undefined);
    await expect(enviarPendentes()).resolves.toBe(1);
    expect(pendentes()).toBe(0);
    expect(mockRelatar).toHaveBeenCalledWith(1, 'sem_luz', undefined, expect.stringMatching(/^\d{4}-\d\d-\d\dT/));
  });

  it('erro que não é de rede (ex.: limite de 2 min) não fica na fila', async () => {
    mockRelatar.mockRejectedValue(new Error('Aguarde 2 minutos'));
    await expect(relatarOuGuardar(1, 'sem_luz')).rejects.toThrow('Aguarde');
    expect(pendentes()).toBe(0);
  });
});
