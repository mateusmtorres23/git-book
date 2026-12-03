import assert from 'node:assert/strict';
import test from 'node:test';
import { criarApiAutenticada } from '../src/api/apiAutenticada.ts';

test('envia o token atual e preserva os demais cabeçalhos', async (t) => {
  let token = 'primeiro';
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json([]));
  const api = criarApiAutenticada(async () => token);

  assert.deepEqual(await api('/api/books', { headers: { Accept: 'application/json' } }), []);
  token = 'renovado';
  await api('/api/books');
  const [url, opcoes] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/books');
  assert.equal(opcoes.headers.get('Authorization'), 'Bearer primeiro');
  assert.equal(opcoes.headers.get('Accept'), 'application/json');
  assert.equal(fetch.mock.calls[1].arguments[1].headers.get('Authorization'), 'Bearer renovado');
});

test('distingue sessão ausente de permissão negada', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ detail: 'Acesso negado.' }, { status: 403 }));

  await assert.rejects(criarApiAutenticada(async () => null)('/api/books'), { status: 401 });
  assert.equal(fetch.mock.callCount(), 0);
  await assert.rejects(criarApiAutenticada(async () => 'token')('/api/books'), {
    status: 403, message: 'Acesso negado.',
  });
});

test('recusa destino externo e aceita resposta sem corpo', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  const api = criarApiAutenticada(async () => 'token');

  await assert.rejects(api('//exemplo.test/api/books'), TypeError);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(await api('/api/colaboracoes/1', { method: 'DELETE' }), null);
});
