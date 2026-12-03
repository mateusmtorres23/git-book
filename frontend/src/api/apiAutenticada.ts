export type ApiAutenticada = <T = unknown>(caminho: string, opcoes?: RequestInit) => Promise<T>;

export class ErroApi extends Error {
  readonly status: number;

  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}

export function criarApiAutenticada(
  obterToken: (tokenRecusado?: string) => Promise<string | null>,
  invalidarToken?: (tokenRecusado: string) => void,
): ApiAutenticada {
  return async <T>(caminho: string, opcoes: RequestInit = {}): Promise<T> => {
    const base = 'https://gitbook.invalid';
    const url = new URL(caminho, base);
    if (!caminho.startsWith('/api/') || url.origin !== base || !url.pathname.startsWith('/api/')) {
      throw new TypeError('Informe um caminho local da API.');
    }

    function enviar(token: string) {
      opcoes.signal?.throwIfAborted();
      const headers = new Headers(opcoes.headers);
      headers.set('Authorization', `Bearer ${token}`);
      return fetch(caminho, { ...opcoes, headers, mode: 'same-origin' });
    }

    opcoes.signal?.throwIfAborted();
    const token = await obterToken();
    if (!token) throw new ErroApi(401, 'Não foi possível confirmar sua sessão.');

    let resposta = await enviar(token);
    if (resposta.status === 401) {
      opcoes.signal?.throwIfAborted();
      const renovado = await obterToken(token);
      opcoes.signal?.throwIfAborted();
      if (renovado) {
        resposta = await enviar(renovado);
        if (resposta.status === 401) invalidarToken?.(renovado);
      }
    }

    if (resposta.status === 204) return null as T;
    if (resposta.ok) return resposta.json() as Promise<T>;

    const problema: unknown = await resposta.json().catch(() => null);
    let mensagem = 'Não foi possível concluir a operação.';
    if (problema && typeof problema === 'object') {
      if ('detail' in problema && typeof problema.detail === 'string') mensagem = problema.detail;
      if ('erros' in problema && Array.isArray(problema.erros)) {
        const erros = problema.erros.filter((erro: unknown) => typeof erro === 'string');
        if (erros.length) mensagem = erros.join(' ');
      }
    }
    throw new ErroApi(resposta.status, mensagem);
  };
}
