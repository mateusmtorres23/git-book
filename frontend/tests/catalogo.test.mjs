import assert from 'node:assert/strict';
import test from 'node:test';
import { listarObras } from '../src/features/obras/obras.api.ts';
import { filtrarObras } from '../src/features/obras/filtrarObras.ts';

const obras = [
  { idLivro: '1', nomeLivro: 'Crônicas do Mar', descricao: null },
  { idLivro: '2', nomeLivro: 'Caderno de Inverno', descricao: 'Uma viagem ao mar' },
];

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
