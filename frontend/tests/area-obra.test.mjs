import assert from 'node:assert/strict';
import test from 'node:test';
import { atualizarObra, carregarAreaDaObra, criarObra } from '../src/features/obras/obras.api.ts';

const obra = { idLivro: 'obra', idDono: 'dona', nomeLivro: 'Crônicas', descricao: null };
const { signal } = new AbortController();

test('cria e atualiza a obra usando os campos do contrato', async () => {
  for (const [salvar, metodo, rota] of [
    [(api, dados) => criarObra(api, dados, signal), 'POST', '/api/books'],
    [(api, dados) => atualizarObra(api, 'obra', dados, signal), 'PUT', '/api/books/obra'],
  ]) {
    const api = async (caminho, opcoes) => {
      assert.equal(caminho, rota);
      assert.equal(opcoes.method, metodo);
      assert.equal(opcoes.headers['Content-Type'], 'application/json');
      assert.equal(opcoes.signal, signal);
      assert.deepEqual(JSON.parse(opcoes.body), { nomeLivro: 'Crônicas', descricao: null });
      return obra;
    };
    assert.equal(await salvar(api, { nomeLivro: 'Crônicas', descricao: null }), obra);
  }
});

test('identifica gestora pelo dono da obra e colaborador pelo próprio vínculo', async () => {
  const caminhos = [];
  const api = async (caminho, opcoes) => {
    caminhos.push(caminho);
    assert.equal(opcoes.signal, signal);
    if (caminho === '/api/books/obra') return obra;
    assert.equal(caminho, '/api/colaboracoes?idLivro=obra');
    return [{ idUsuario: 'colega', cargo: 'REVISOR' }, { idUsuario: 'escritor', cargo: 'ESCRITOR' },
      { idUsuario: 'legado', cargo: 'GESTOR' }];
  };

  assert.deepEqual(await carregarAreaDaObra(api, 'obra', 'dona', signal), { obra, papel: 'GESTOR' });
  assert.deepEqual(caminhos, ['/api/books/obra']);
  assert.deepEqual(await carregarAreaDaObra(api, 'obra', 'escritor', signal), { obra, papel: 'ESCRITOR' });
  assert.deepEqual(caminhos.slice(1), ['/api/books/obra', '/api/colaboracoes?idLivro=obra']);
  assert.equal(await carregarAreaDaObra(api, 'obra', 'sem-vinculo', signal), null);
  assert.deepEqual(await carregarAreaDaObra(api, 'obra', 'legado', signal), { obra, papel: 'COLABORADOR' });
});
