import assert from 'node:assert/strict';
import test from 'node:test';
import { criarSugestao, listarSugestoes, lerVersaoProposta, retirarSugestao } from '../src/features/sugestoes/sugestoes.api.ts';
import { podeRetirarSugestao, trechoDaSelecao } from '../src/features/sugestoes/regrasSugestao.ts';

const { signal } = new AbortController();
const sugestao = { idSugestao: 'sugestao', idUsuario: 'autora', status: 'PENDENTE' };

test('mapeia uma seleção para os índices UTF-16 do texto registrado', () => {
  assert.deepEqual(trechoDaSelecao('A\r\n📚\r\nB', 2, 5), {
    posicaoInicial: 3, posicaoFim: 7, trechoOriginal: '📚\r\n',
  });
  assert.equal(trechoDaSelecao('A B', 1, 2), null);
  assert.equal(trechoDaSelecao('A B', 2, 2), null);
});

test('retirada pelo autor revisor ou pelo gestor após a perda desse papel', () => {
  const revisores = [{ idUsuario: 'autora', cargo: 'REVISOR' }];
  assert.equal(podeRetirarSugestao(sugestao, 'ABERTA', 'REVISOR', 'autora', null), true);
  assert.equal(podeRetirarSugestao(sugestao, 'ABERTA', 'REVISOR', 'colega', null), false);
  assert.equal(podeRetirarSugestao(sugestao, 'ABERTA', 'GESTOR', 'gestor', revisores), false);
  assert.equal(podeRetirarSugestao(sugestao, 'ABERTA', 'GESTOR', 'gestor', null), false);
  assert.equal(podeRetirarSugestao(sugestao, 'ABERTA', 'GESTOR', 'gestor', []), true);
  assert.equal(podeRetirarSugestao({ ...sugestao, idUsuario: 'gestor' }, 'ABERTA', 'GESTOR', 'gestor', null), true);
  assert.equal(podeRetirarSugestao(sugestao, 'MERGEADA', 'GESTOR', 'gestor', []), false);
  assert.equal(podeRetirarSugestao({ ...sugestao, status: 'RETIRADA' }, 'ABERTA', 'GESTOR', 'gestor', []), false);
});

test('consulta a versão fixada e envia criação e retirada aos endpoints da sugestão', async () => {
  const dados = { idCapitulo: 'capitulo', categoria: 'Clareza', trechoOriginal: 'Antes', trechoSugerido: 'Depois',
    justificativa: 'Melhora a leitura.', posicaoInicial: 3, posicaoFim: 8 };
  const chamadas = [];
  const api = async (rota, opcoes) => {
    assert.equal(opcoes.signal, signal);
    chamadas.push([rota, opcoes.method ?? 'GET', opcoes.body ? JSON.parse(opcoes.body) : null]);
    if (opcoes.method === 'POST') assert.equal(opcoes.headers['Content-Type'], 'application/json');
  };
  await lerVersaoProposta(api, 'pr', signal);
  await listarSugestoes(api, 'pr', signal);
  await criarSugestao(api, 'pr', dados, signal);
  await retirarSugestao(api, 'sugestao', signal);
  assert.deepEqual(chamadas, [
    ['/api/pull-requests/pr/content', 'GET', null],
    ['/api/pull-requests/pr/suggestions', 'GET', null],
    ['/api/pull-requests/pr/suggestions', 'POST', dados],
    ['/api/suggestions/sugestao/withdraw', 'PATCH', null],
  ]);
});
