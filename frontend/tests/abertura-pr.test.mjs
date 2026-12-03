import assert from 'node:assert/strict';
import test from 'node:test';
import { consultarDetalhePullRequest, criarPullRequest, opcoesDeAbertura } from '../src/features/pull-requests/pullRequests.api.ts';

const branch = (idBranch, idAutor, dados = {}) => ({
  idBranch, idAutor, nome: idBranch, idLivro: 'obra', main: false,
  idCommitAtual: 'commit', idCommitOrigem: null, ...dados,
});
const main = branch('main', 'gestor', { main: true, idCommitAtual: 'main-atual' });
const minha = branch('trabalho', 'escritor');
const alheia = branch('alheia', 'colega');
const outras = [branch('sem-commit', 'escritor', { idCommitAtual: null }), branch('externa', 'escritor', { idLivro: 'outra' })];
const { signal } = new AbortController();

test('encontra a main da obra e limita as origens pelo papel e pelos commits', () => {
  const branches = [...outras, main, minha, alheia];
  assert.deepEqual(opcoesDeAbertura(branches, 'obra', 'escritor', 'ESCRITOR').origens, [minha]);
  assert.deepEqual(opcoesDeAbertura(branches, 'obra', 'gestor', 'GESTOR').origens, [minha, alheia]);
  assert.deepEqual(opcoesDeAbertura(branches, 'obra', 'revisor', 'REVISOR').origens, []);
  assert.equal(opcoesDeAbertura(branches, 'obra', 'gestor', 'GESTOR').destino, main);
});

test('esconde branches que só herdaram commits e as libera após o primeiro commit próprio', () => {
  const herdada = branch('herdada', 'escritor', { idCommitOrigem: 'antigo', idCommitAtual: 'antigo' });
  const herdadaDaPonta = branch('recente', 'escritor', {
    idCommitOrigem: main.idCommitAtual, idCommitAtual: main.idCommitAtual,
  });
  const salva = { ...herdada, idCommitAtual: 'novo' };
  const listar = (selecionada) => opcoesDeAbertura([main, selecionada, herdadaDaPonta], 'obra', 'escritor', 'ESCRITOR');
  assert.deepEqual(listar(herdada).origens, []);
  assert.deepEqual(listar(salva).origens, [salva]);
});

test('identifica a origem indicada sem commit próprio somente quando ela está autorizada', () => {
  const herdada = branch('herdada', 'escritor', { idCommitOrigem: 'antigo', idCommitAtual: 'antigo' });
  const [vazia] = outras;
  const branches = [main, minha, herdada, vazia];
  for (const indicada of [herdada, vazia]) {
    assert.equal(opcoesDeAbertura(branches, 'obra', 'escritor', 'ESCRITOR', indicada.idBranch).indicadaSemCommitProprio, true);
  }
  assert.equal(opcoesDeAbertura(branches, 'obra', 'gestor', 'GESTOR', herdada.idBranch).indicadaSemCommitProprio, true);
  assert.equal(opcoesDeAbertura(branches, 'obra', 'colega', 'ESCRITOR', herdada.idBranch).indicadaSemCommitProprio, false);
  assert.equal(opcoesDeAbertura(branches, 'obra', 'escritor', 'ESCRITOR', minha.idBranch).indicadaSemCommitProprio, false);
});

test('envia somente as branches e os dados do formulário à API de abertura', async () => {
  const dados = { idBranchOrigem: minha.idBranch, idBranchDestino: main.idBranch, titulo: 'Revisão', descricao: null };
  const proposta = { idPullRequest: 'proposta', ...dados };
  const api = async (caminho, opcoes) => {
    assert.equal(caminho, '/api/pull-requests');
    assert.equal(opcoes.method, 'POST');
    assert.equal(opcoes.headers['Content-Type'], 'application/json');
    assert.equal(opcoes.signal, signal);
    assert.deepEqual(JSON.parse(opcoes.body), dados);
    return proposta;
  };
  assert.equal(await criarPullRequest(api, dados, signal), proposta);
});

test('o detalhe associa a proposta às duas branches da obra indicada', async () => {
  const proposta = { idPullRequest: 'proposta', idBranchOrigem: minha.idBranch, idBranchDestino: main.idBranch };
  const api = async (caminho, opcoes) => {
    assert.equal(opcoes.signal, signal);
    if (caminho === '/api/pull-requests/proposta') return proposta;
    if (caminho === '/api/books/obra/branches') return [minha, main];
    assert.equal(caminho, '/api/books/outra/branches');
    return [branch(main.idBranch, 'gestor', { idLivro: 'outra', main: true })];
  };
  assert.deepEqual(await consultarDetalhePullRequest(api, 'obra', 'proposta', signal),
    { proposta, origem: minha, destino: main });
  assert.equal(await consultarDetalhePullRequest(api, 'outra', 'proposta', signal), null);
});
