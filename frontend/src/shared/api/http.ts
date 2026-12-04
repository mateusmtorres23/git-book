export type TipoErroApi =
  | 'validacao'
  | 'naoAutenticado'
  | 'semPermissao'
  | 'naoEncontrado'
  | 'conflito'
  | 'servidor'
  | 'rede';

export class ErroApi extends Error {
  readonly status: number;
  readonly tipo: TipoErroApi;
  readonly erros: string[];

  constructor(status: number, tipo: TipoErroApi, mensagem: string, erros: string[] = []) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
    this.tipo = tipo;
    this.erros = erros;
  }
}

export type OpcoesRequisicao = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
};

export type ClienteApi = {
  requisitar: <T>(caminho: string, opcoes?: OpcoesRequisicao) => Promise<T>;
};

function classificarStatus(status: number): TipoErroApi {
  switch (status) {
    case 400:
      return 'validacao';
    case 401:
      return 'naoAutenticado';
    case 403:
      return 'semPermissao';
    case 404:
      return 'naoEncontrado';
    case 409:
      return 'conflito';
    default:
      return 'servidor';
  }
}

function mensagemPadraoPorStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Verifique os dados informados e tente novamente.';
    case 401:
      return 'Sua sessão expirou. Faça login novamente.';
    case 403:
      return 'Você não tem permissão para realizar esta ação.';
    case 404:
      return 'O recurso solicitado não foi encontrado.';
    case 409:
      return 'Conflito ao concluir a operação.';
    default:
      return 'Não foi possível concluir a solicitação. Tente novamente.';
  }
}

async function lerErroResposta(resposta: Response): Promise<ErroApi> {
  const payload: unknown = await resposta.json().catch(() => null);
  let mensagem = mensagemPadraoPorStatus(resposta.status);
  let erros: string[] = [];

  if (payload && typeof payload === 'object') {
    if ('erros' in payload && Array.isArray(payload.erros)) {
      erros = payload.erros.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }

    if ('detail' in payload && typeof payload.detail === 'string' && payload.detail.trim().length > 0) {
      mensagem = payload.detail.trim();
    } else if (erros.length > 0) {
      mensagem = erros[0];
    } else if ('title' in payload && typeof payload.title === 'string' && payload.title.trim().length > 0) {
      mensagem = payload.title.trim();
    }
  }

  return new ErroApi(resposta.status, classificarStatus(resposta.status), mensagem, erros);
}

export function extrairMensagemErro(erro: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (erro instanceof ErroApi) {
    return erro.erros.length > 0 && erro.status === 400 ? erro.erros.join(' ') : erro.message;
  }
  if (erro instanceof Error && erro.message.trim().length > 0) {
    return erro.message;
  }
  return fallback;
}

export function criarClienteApi(
  obterTokenValido: (tokenRecusado?: string) => Promise<string | null>,
  invalidarToken?: (tokenRecusado: string) => void,
): ClienteApi {
  async function executarComToken(
    caminho: string,
    opcoes: OpcoesRequisicao,
    token: string,
  ): Promise<Response> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const init: RequestInit = {
      method: opcoes.method ?? 'GET',
      headers,
      credentials: 'same-origin',
      mode: 'same-origin',
      signal: opcoes.signal,
    };

    if (opcoes.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opcoes.body);
    }

    try {
      return await fetch(caminho, init);
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === 'AbortError') {
        throw erro;
      }
      throw new ErroApi(0, 'rede', 'Não foi possível comunicar com o servidor. Verifique sua conexão.');
    }
  }

  return {
    async requisitar<T>(caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
      const token = await obterTokenValido();
      if (!token) {
        throw new ErroApi(401, 'naoAutenticado', mensagemPadraoPorStatus(401));
      }

      let resposta = await executarComToken(caminho, opcoes, token);

      if (resposta.status === 401) {
        const novoToken = await obterTokenValido(token);
        if (!novoToken) {
          throw new ErroApi(401, 'naoAutenticado', mensagemPadraoPorStatus(401));
        }
        resposta = await executarComToken(caminho, opcoes, novoToken);
        if (resposta.status === 401) invalidarToken?.(novoToken);
      }

      if (!resposta.ok) {
        throw await lerErroResposta(resposta);
      }

      if (resposta.status === 204) {
        return undefined as T;
      }

      const texto = await resposta.text();
      if (!texto.trim()) {
        return undefined as T;
      }

      return JSON.parse(texto) as T;
    },
  };
}
