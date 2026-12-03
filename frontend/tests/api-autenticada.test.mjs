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
  const obterToken = t.mock.fn(async () => 'token');
  await assert.rejects(criarApiAutenticada(obterToken)('/api/books'), {
    status: 403, message: 'Acesso negado.',
  });
  assert.equal(obterToken.mock.callCount(), 1);
});

test('repete uma mutação recusada com o novo token e as mesmas opções', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_url, opcoes) =>
    opcoes.headers.get('Authorization') === 'Bearer novo' ? Response.json({ salvo: true }) : new Response(null, { status: 401 }));
  const obterToken = t.mock.fn(async (recusado) => recusado ? 'novo' : 'antigo');
  const api = criarApiAutenticada(obterToken);
  const { signal } = new AbortController();
  const url = '/api/colaboracoes/1';
  const body = JSON.stringify({ cargo: 'REVISOR' });
  const opcoes = { method: 'PATCH', body, headers: { 'Content-Type': 'application/json' }, signal };

  assert.deepEqual(await api(url, opcoes), { salvo: true });
  assert.deepEqual(obterToken.mock.calls.map((chamada) => chamada.arguments), [[], ['antigo']]);
  assert.equal(fetch.mock.callCount(), 2);
  for (const chamada of fetch.mock.calls) {
    const [destino, init] = chamada.arguments;
    assert.equal(destino, url);
    assert.equal(init.method, opcoes.method);
    assert.equal(init.body, body);
    assert.equal(init.signal, signal);
    assert.equal(init.headers.get('Content-Type'), 'application/json');
  }
});

test('para se a renovação não devolver token e sinaliza o token de um segundo 401', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));
  const invalidar = t.mock.fn();
  const semRenovacao = criarApiAutenticada(async (recusado) => recusado ? null : 'antigo', invalidar);
  await assert.rejects(semRenovacao('/api/books'), { status: 401 });
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(invalidar.mock.callCount(), 0);

  const renovada = criarApiAutenticada(async (recusado) => recusado ? 'novo' : 'antigo', invalidar);
  await assert.rejects(renovada('/api/books'), { status: 401 });
  assert.equal(fetch.mock.callCount(), 3);
  assert.deepEqual(invalidar.mock.calls.map((chamada) => chamada.arguments), [['novo']]);
});

test('respeita o cancelamento durante a renovação e não reenvia a requisição', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));
  const controlador = new AbortController();
  const api = criarApiAutenticada(async (recusado) => {
    if (!recusado) return 'antigo';
    controlador.abort();
    return 'novo';
  });
  await assert.rejects(api('/api/books', { signal: controlador.signal }), { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 1);
});

test('recusa destino externo e aceita resposta sem corpo', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  const api = criarApiAutenticada(async () => 'token');

  await assert.rejects(api('//exemplo.test/api/books'), TypeError);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(await api('/api/colaboracoes/1', { method: 'DELETE' }), null);
});
