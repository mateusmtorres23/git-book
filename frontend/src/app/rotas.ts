const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type RotaObra =
  | { secao: 'obra'; idLivro: string }
  | { secao: 'novoPullRequest'; idLivro: string; idBranchOrigem: string | null };

export function caminhoObra(idLivro: string) {
  return `/obras/${encodeURIComponent(idLivro)}`;
}

export function caminhoNovoPullRequest(idLivro: string, idBranchOrigem: string) {
  const parametros = new URLSearchParams({ idBranchOrigem });
  return `${caminhoObra(idLivro)}/pull-requests/novo?${parametros}`;
}

export function lerRotaObra(caminho: string, busca: string): RotaObra | null {
  const rota = /^\/obras\/([^/]+)(\/pull-requests\/novo)?\/?$/.exec(caminho);
  if (!rota || !uuid.test(rota[1])) return null;

  const idLivro = rota[1].toLowerCase();
  if (!rota[2]) return { secao: 'obra', idLivro };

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
