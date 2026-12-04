import assert from 'node:assert/strict';
import test from 'node:test';
import { listarObras } from '../src/features/obras/obras.api.ts';
import { filtrarObras } from '../src/features/obras/filtrarObras.ts';
import { criarCacheAbas } from '../src/shared/cache/tabDataCache.ts';

const obras = [
  { idLivro: '1', nomeLivro: 'Crônicas do Mar', descricao: null },
  { idLivro: '2', nomeLivro: 'Caderno de Inverno', descricao: 'Uma viagem ao mar' },
];

test('uma consulta antiga não repõe obras ou indicadores após a troca de sessão', async () => {
  const primeiraSessao = criarCacheAbas();
  primeiraSessao.salvarCacheAba('obras', obras);
  primeiraSessao.salvarCacheAba('sinais', { 1: { prsAbertos: 1 } });
  const respostaAntiga = Promise.withResolvers();
  const gravacaoAntiga = respostaAntiga.promise.then((dados) => [
    primeiraSessao.salvarCacheAba('obras', dados),
    primeiraSessao.salvarCacheAba('sinais', { 1: { prsAbertos: 2 } }),
  ]);

  primeiraSessao.descartar();
  const segundaSessao = criarCacheAbas();
  assert.equal(segundaSessao.lerCacheAba('obras'), undefined);
  await assert.rejects(listarObras(async () => { throw new Error('Consulta indisponível'); }),
    /Consulta indisponível/);
  respostaAntiga.resolve(obras);

  assert.deepEqual(await gravacaoAntiga, [false, false]);
  for (const cache of [primeiraSessao, segundaSessao]) {
    assert.equal(cache.lerCacheAba('obras'), undefined);
    assert.equal(cache.lerCacheAba('sinais'), undefined);
  }
});

test('busca só no título e ignora capitalização, acentos e espaços nas bordas', () => {
  assert.deepEqual(filtrarObras(obras, '  CRONICAS  '), [obras[0]]);
  assert.deepEqual(filtrarObras(obras, 'mar'), [obras[0]]);
  assert.deepEqual(filtrarObras(obras, 'verão'), []);
});

test('exibe a lista completa para uma busca em branco', () => {
  assert.deepEqual(filtrarObras(obras, '   '), obras);
});

test('carrega o catálogo pelo cliente autenticado e repassa o cancelamento', async () => {
  const { signal } = new AbortController();
  const api = async (caminho, opcoes) => {
    assert.equal(caminho, '/api/books');
    assert.equal(opcoes.signal, signal);
    return obras;
  };
  assert.deepEqual(await listarObras(api, signal), obras);
});
