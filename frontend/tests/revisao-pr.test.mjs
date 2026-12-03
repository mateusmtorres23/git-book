import assert from 'node:assert/strict';
import test from 'node:test';
import { consultarAlteracoesPullRequest, listarPullRequests } from '../src/features/pull-requests/pullRequests.api.ts';
import { tipoDaAlteracao } from '../src/features/pull-requests/apresentacaoPullRequest.ts';

const { signal } = new AbortController();
const versao = { titulo: 'Capítulo', ordem: 1, conteudo: 'Texto da versão' };

test('lista somente pelo endereço da obra e consulta as alterações registradas da proposta', async () => {
  const lista = [{ idPullRequest: 'proposta', status: 'ABERTA' }];
  const comparacao = {
    idPullRequest: 'proposta', idCommitBase: 'base', idCommitOrigem: 'origem',
    idCommitDestinoNaAbertura: 'destino', alteracoes: [{ idCapitulo: 'capitulo', antes: null, depois: versao }],
  };
  const chamadas = [];
  const api = async (caminho, opcoes) => {
    chamadas.push(caminho);
    assert.deepEqual(opcoes, { signal });
    return caminho.endsWith('/changes') ? comparacao : lista;
  };

  assert.equal(await listarPullRequests(api, 'obra', signal), lista);
  assert.equal(await consultarAlteracoesPullRequest(api, 'proposta', signal), comparacao);
  assert.deepEqual(chamadas, ['/api/books/obra/pull-requests', '/api/pull-requests/proposta/changes']);
});

test('distingue capítulos adicionados, editados e removidos pelo par de versões', () => {
  assert.equal(tipoDaAlteracao({ antes: null, depois: versao }), 'Adicionado');
  assert.equal(tipoDaAlteracao({ antes: versao, depois: { ...versao, ordem: 3 } }), 'Editado');
  assert.equal(tipoDaAlteracao({ antes: versao, depois: null }), 'Removido');
});
