export type AbaObra = 'editor' | 'history' | 'deadlines' | 'merges';

export type RotaApp =
  | { tipo: 'cadastro' }
  | { tipo: 'login' }
  | { tipo: 'home' }
  | { tipo: 'obra'; idLivro: string; aba: AbaObra; branchParam: string | null };

export const CAMINHO_CADASTRO = '/cadastro';
export const CAMINHO_LOGIN = '/login';

export function rotaEditor(idLivro: string, idBranch?: string | null): string {
  const base = `/books/${encodeURIComponent(idLivro)}/editor`;
  return idBranch ? `${base}?branch=${encodeURIComponent(idBranch)}` : base;
}

export function rotaHistorico(idLivro: string, idBranch?: string | null): string {
  const base = `/books/${encodeURIComponent(idLivro)}/history`;
  return idBranch ? `${base}?branch=${encodeURIComponent(idBranch)}` : base;
}

export function rotaPrazos(idLivro: string): string {
  return `/books/${encodeURIComponent(idLivro)}/deadlines`;
}

export function rotaMerges(idLivro: string, idBranchOrigem?: string | null): string {
  const base = `/books/${encodeURIComponent(idLivro)}/merges`;
  return idBranchOrigem ? `${base}?branch=${encodeURIComponent(idBranchOrigem)}` : base;
}

export function interpretarRota(pathname: string, search: string): RotaApp {
  if (pathname === CAMINHO_CADASTRO) {
    return { tipo: 'cadastro' };
  }
  if (pathname === CAMINHO_LOGIN) {
    return { tipo: 'login' };
  }

  const correspondencia = /^\/books\/([^/]+)\/(editor|history|deadlines|merges)\/?$/.exec(pathname);
  if (correspondencia) {
    const idLivro = decodeURIComponent(correspondencia[1]);
    const aba = correspondencia[2] as AbaObra;
    const params = new URLSearchParams(search);
    const branchParam = params.get('branch');
    return { tipo: 'obra', idLivro, aba, branchParam };
  }

  return { tipo: 'home' };
}
