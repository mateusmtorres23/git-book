import assert from 'node:assert/strict';
import test from 'node:test';
import { caminhoNovaObra, caminhoNovoPullRequest, caminhoObra, caminhoPullRequest, destinoDepoisDoLogin, lerRotaObra, rotaEditor, rotaHistorico } from '../src/app/rotas.ts';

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

test('as áreas da obra têm caminhos protegidos próprios', () => {
  assert.equal(destinoDepoisDoLogin(caminhoNovaObra), '/obras/nova');
  for (const secao of ['editor', 'historico', 'colaboradores', 'pull-requests']) {
    assert.equal(caminhoObra(livro, secao), `/obras/${livro}/${secao}`);
    assert.deepEqual(lerRotaObra(caminhoObra(livro, secao), ''), { idLivro: livro, secao });
  }
});

test('reconhece a abertura sem origem pré-selecionada e o detalhe de uma proposta', () => {
  assert.equal(caminhoNovoPullRequest(livro), `/obras/${livro}/pull-requests/novo`);
  assert.deepEqual(lerRotaObra(caminhoNovoPullRequest(livro), ''), {
    secao: 'novoPullRequest', idLivro: livro, idBranchOrigem: null,
  });
  assert.deepEqual(lerRotaObra(caminhoPullRequest(livro, branch), ''), {
    secao: 'pullRequest', idLivro: livro, idPullRequest: branch,
  });
  assert.equal(lerRotaObra(`/obras/${livro}/pull-requests/invalido`, ''), null);
});

test('descarta retornos externos, públicos ou para a API', () => {
  for (const caminho of ['https://exemplo.test/', '//exemplo.test/', '/\\exemplo.test/', '/login', '/api/books']) {
    assert.equal(destinoDepoisDoLogin(caminho), '/');
  }
});

test('liga editor, histórico e prazos à área da obra com as URLs usadas na navegação', () => {
  assert.equal(rotaEditor(livro, branch), `/obras/${livro}/editor?branch=${branch}`);
  assert.equal(rotaHistorico(livro, branch), `/obras/${livro}/historico?branch=${branch}`);
  assert.deepEqual(lerRotaObra(caminhoObra(livro, 'prazos'), ''), { secao: 'prazos', idLivro: livro });
});

test('mantém links da main válidos, inclusive no retorno do login', () => {
  const busca = `?branch=${branch}`;
  for (const [aba, secao] of [['editor', 'editor'], ['history', 'historico'], ['deadlines', 'prazos'], ['merges', 'pull-requests']]) {
    const caminho = `/books/${livro}/${aba}`;
    assert.deepEqual(lerRotaObra(caminho, ''), { secao, idLivro: livro });
    assert.equal(destinoDepoisDoLogin(`${caminho}${busca}#inicio`), `${caminho}${busca}#inicio`);
  }
  assert.deepEqual(lerRotaObra(`/books/${livro}/merges`, busca), {
    secao: 'novoPullRequest', idLivro: livro, idBranchOrigem: branch,
  });
});
