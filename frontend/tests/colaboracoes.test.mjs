import assert from 'node:assert/strict';
import test from 'node:test';
import { adicionarColaborador, alterarCargo, removerColaborador } from '../src/features/colaboradores/colaboracoes.api.ts';
import { listarColaboracoesDaObra } from '../src/features/obras/obras.api.ts';

const { signal } = new AbortController();
const colaboracao = { idColaboracao: 'vinculo', idLivro: 'livro', idUsuario: 'usuario', cargo: 'ESCRITOR' };

test('lista os vínculos com o filtro da obra', async () => {
  const api = async (caminho, opcoes) => {
    assert.equal(caminho, '/api/colaboracoes?idLivro=livro');
    assert.deepEqual(opcoes, { signal });
    return [colaboracao];
  };
  assert.deepEqual(await listarColaboracoesDaObra(api, 'livro', signal), [colaboracao]);
});

test('adiciona por e-mail e altera ou remove pelo ID da colaboração', async () => {
  for (const [executar, method, caminho, dados] of [
    [(api) => adicionarColaborador(api, 'livro', 'pessoa@example.test', 'ESCRITOR', signal),
      'POST', '/api/colaboracoes', { idLivro: 'livro', email: 'pessoa@example.test', cargo: 'ESCRITOR' }],
    [(api) => alterarCargo(api, 'vinculo', 'REVISOR', signal),
      'PATCH', '/api/colaboracoes/vinculo', { cargo: 'REVISOR' }],
    [(api) => removerColaborador(api, 'vinculo', signal), 'DELETE', '/api/colaboracoes/vinculo', null],
  ]) {
    const api = async (rota, opcoes) => {
      assert.equal(rota, caminho);
      assert.equal(opcoes.method, method);
      assert.equal(opcoes.signal, signal);
      if (dados) {
        assert.equal(opcoes.headers['Content-Type'], 'application/json');
        assert.deepEqual(JSON.parse(opcoes.body), dados);
      } else {
        assert.equal(opcoes.body, undefined);
      }
      return dados ? colaboracao : null;
    };
    assert.equal(await executar(api), dados ? colaboracao : null);
  }
});
