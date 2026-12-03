import assert from 'node:assert/strict';
import test from 'node:test';
import { caminhoNovoPullRequest, caminhoObra, destinoDepoisDoLogin, lerRotaObra } from '../src/app/rotas.ts';

const livro = '11111111-1111-1111-1111-111111111111';
const branch = '22222222-2222-2222-2222-222222222222';

test('reconhece a área da obra e a origem recebida do editor', () => {
  assert.deepEqual(lerRotaObra(caminhoObra(livro), ''), { secao: 'obra', idLivro: livro });
  const url = new URL(caminhoNovoPullRequest(livro, branch), 'https://gitbook.test');
  assert.equal(url.pathname, `/obras/${livro}/pull-requests/novo`);
  assert.deepEqual(lerRotaObra(url.pathname, url.search), {
    secao: 'novoPullRequest', idLivro: livro, idBranchOrigem: branch,
  });
  assert.equal(lerRotaObra('/obras/abc', ''), null);
});

test('retorna ao caminho, parâmetros e fragmento após o login', () => {
  const destino = `/obras/${livro}/pull-requests/novo?idBranchOrigem=${branch}#formulario`;
  assert.equal(destinoDepoisDoLogin(destino), destino);
});

test('descarta retornos externos, públicos ou para a API', () => {
  for (const caminho of ['https://exemplo.test/', '//exemplo.test/', '/\\exemplo.test/', '/login', '/api/books']) {
    assert.equal(destinoDepoisDoLogin(caminho), '/');
  }
});
