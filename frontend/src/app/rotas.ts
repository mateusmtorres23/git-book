const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const caminhoNovaObra = '/obras/nova';
export type SecaoObra = 'editor' | 'historico' | 'colaboradores' | 'pull-requests';

export type RotaObra =
  | { secao: 'obra' | SecaoObra; idLivro: string }
  | { secao: 'novoPullRequest'; idLivro: string; idBranchOrigem: string | null }
  | { secao: 'pullRequest'; idLivro: string; idPullRequest: string };

export function caminhoObra(idLivro: string, secao?: SecaoObra) {
  const base = `/obras/${encodeURIComponent(idLivro)}`;
  return secao ? `${base}/${secao}` : base;
}

export function caminhoNovoPullRequest(idLivro: string, idBranchOrigem?: string) {
  const base = `${caminhoObra(idLivro, 'pull-requests')}/novo`;
  return idBranchOrigem ? `${base}?${new URLSearchParams({ idBranchOrigem })}` : base;
}

export function caminhoPullRequest(idLivro: string, idPullRequest: string) {
  return `${caminhoObra(idLivro, 'pull-requests')}/${encodeURIComponent(idPullRequest)}`;
}

export function lerRotaObra(caminho: string, busca: string): RotaObra | null {
  const rota = /^\/obras\/([^/]+)(?:\/(editor|historico|colaboradores|pull-requests)(?:\/([^/]+))?)?\/?$/.exec(caminho);
  if (!rota || !uuid.test(rota[1])) return null;

  const idLivro = rota[1].toLowerCase();
  const secao = rota[2] as SecaoObra | undefined;
  const proposta = rota[3];
  if (!proposta) return { secao: secao ?? 'obra', idLivro };
  if (secao !== 'pull-requests') return null;
  if (proposta !== 'novo') {
    return uuid.test(proposta) ? { secao: 'pullRequest', idLivro, idPullRequest: proposta.toLowerCase() } : null;
  }

  const origem = new URLSearchParams(busca).get('idBranchOrigem');
  const idBranchOrigem = origem && uuid.test(origem) ? origem.toLowerCase() : null;
  return { secao: 'novoPullRequest', idLivro, idBranchOrigem };
}

export function destinoDepoisDoLogin(destino: unknown) {
  if (typeof destino !== 'string' || !destino.startsWith('/')) return '/';

  const base = 'https://gitbook.invalid';
  try {
    const url = new URL(destino, base);
    if (url.origin === base && (url.pathname === '/' || url.pathname.startsWith('/obras/'))) {
      return url.pathname + url.search + url.hash;
    }
  } catch {
    return '/';
  }

  return '/';
}
