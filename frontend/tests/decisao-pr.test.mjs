import assert from 'node:assert/strict';
import test from 'node:test';
import { podeDecidirPullRequest } from '../src/features/pull-requests/apresentacaoPullRequest.ts';
import { aprovarPullRequest, rejeitarPullRequest } from '../src/features/pull-requests/pullRequests.api.ts';

const { signal } = new AbortController();

test('reserva decisões de propostas abertas ao gestor e ao revisor', () => {
  const combinacoes = [
    ['GESTOR', 'ABERTA', true],
    ['REVISOR', 'ABERTA', true],
    ['ESCRITOR', 'ABERTA', false],
    ['COLABORADOR', 'ABERTA', false],
    ['GESTOR', 'MERGEADA', false],
    ['REVISOR', 'REJEITADA', false],
  ];
  for (const [papel, status, esperado] of combinacoes) {
    assert.equal(podeDecidirPullRequest(papel, status), esperado);
  }
});

test('aprova sem corpo e devolve a situação confirmada pela API', async () => {
  const integrada = { idPullRequest: 'pr', status: 'MERGEADA', idCommitMerge: 'merge' };
  const api = async (rota, opcoes) => {
    assert.equal(rota, '/api/pull-requests/pr/approve');
    assert.deepEqual(opcoes, { method: 'PATCH', signal });
    return integrada;
  };
  assert.equal(await aprovarPullRequest(api, 'pr', signal), integrada);
});

test('envia a justificativa da rejeição em JSON', async () => {
  const rejeitada = { idPullRequest: 'pr', status: 'REJEITADA', justificativaRejeicao: 'Revisar capítulo.' };
  const api = async (rota, opcoes) => {
    assert.equal(rota, '/api/pull-requests/pr/reject');
    assert.equal(opcoes.method, 'PATCH');
    assert.deepEqual(opcoes.headers, { 'Content-Type': 'application/json' });
    assert.deepEqual(JSON.parse(opcoes.body), { justificativa: 'Revisar capítulo.' });
    assert.equal(opcoes.signal, signal);
    return rejeitada;
  };
  assert.equal(await rejeitarPullRequest(api, 'pr', 'Revisar capítulo.', signal), rejeitada);
});
