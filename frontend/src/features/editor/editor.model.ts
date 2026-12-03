import type { AlteracaoCapituloInput } from './commits.api';
import type { VersaoLivro } from './branches.api';

export type CapituloBase = {
  idCapitulo: string;
  titulo: string;
  ordem: number;
  conteudo: string;
};

export type CapituloRascunho = {
  chaveLocal: string;
  idCapitulo: string | null;
  titulo: string;
  ordem: number;
  conteudo: string;
};

export type ResumoAlteracoes = {
  alteracoes: AlteracaoCapituloInput[];
  criados: number;
  editados: number;
  excluidos: CapituloBase[];
  idsAlterados: Set<string>;
  errosValidacao: string[];
};

export function inicializarRascunho(versao: VersaoLivro): {
  base: CapituloBase[];
  rascunho: CapituloRascunho[];
} {
  const ordenados = [...versao.capitulos]
    .filter((c) => !c.excluido)
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));

  const base: CapituloBase[] = ordenados.map((c, indice) => ({
    idCapitulo: c.idCapitulo,
    titulo: c.titulo ?? '',
    ordem: c.ordem ?? indice + 1,
    conteudo: c.conteudo ?? '',
  }));

  const rascunho: CapituloRascunho[] = base.map((c) => ({
    chaveLocal: c.idCapitulo,
    idCapitulo: c.idCapitulo,
    titulo: c.titulo,
    ordem: c.ordem,
    conteudo: c.conteudo,
  }));

  return { base, rascunho };
}

export function proximaOrdemDisponivel(rascunho: CapituloRascunho[]): number {
  if (rascunho.length === 0) return 1;
  return Math.max(...rascunho.map((c) => c.ordem)) + 1;
}

export function moverCapitulo(
  rascunho: CapituloRascunho[],
  chaveLocal: string,
  direcao: 'subir' | 'descer',
): CapituloRascunho[] {
  const indice = rascunho.findIndex((c) => c.chaveLocal === chaveLocal);
  if (indice === -1) return rascunho;

  const alvo = direcao === 'subir' ? indice - 1 : indice + 1;
  if (alvo < 0 || alvo >= rascunho.length) return rascunho;

  const copia = rascunho.map((c) => ({ ...c }));
  const ordemAtual = copia[indice].ordem;
  copia[indice].ordem = copia[alvo].ordem;
  copia[alvo].ordem = ordemAtual;

  const temp = copia[indice];
  copia[indice] = copia[alvo];
  copia[alvo] = temp;

  return copia;
}

export function restaurarCapituloExcluido(
  rascunho: CapituloRascunho[],
  capitulo: CapituloBase,
): CapituloRascunho[] {
  if (rascunho.some((c) => c.idCapitulo === capitulo.idCapitulo)) {
    return rascunho;
  }

  const ordemLivre = rascunho.some((c) => c.ordem === capitulo.ordem)
    ? proximaOrdemDisponivel(rascunho)
    : capitulo.ordem;

  const restaurado: CapituloRascunho = {
    chaveLocal: capitulo.idCapitulo,
    idCapitulo: capitulo.idCapitulo,
    titulo: capitulo.titulo,
    ordem: ordemLivre,
    conteudo: capitulo.conteudo,
  };

  return [...rascunho, restaurado].sort((a, b) => a.ordem - b.ordem);
}

export function calcularAlteracoes(
  base: CapituloBase[],
  rascunho: CapituloRascunho[],
): ResumoAlteracoes {
  const basePorId = new Map<string, CapituloBase>();
  for (const item of base) {
    basePorId.set(item.idCapitulo, item);
  }

  const idsPresentes = new Set<string>();
  const alteracoes: AlteracaoCapituloInput[] = [];
  const idsAlterados = new Set<string>();
  const errosValidacao: string[] = [];
  const ordensUsadas = new Set<number>();
  let criados = 0;
  let editados = 0;

  for (const item of rascunho) {
    const tituloLimpo = item.titulo.trim();

    if (tituloLimpo.length === 0) {
      errosValidacao.push(`O capítulo na posição ${item.ordem} precisa de um título.`);
    } else if (tituloLimpo.length > 150) {
      errosValidacao.push(`O título "${tituloLimpo.slice(0, 30)}…" excede 150 caracteres.`);
    }

    if (!Number.isInteger(item.ordem) || item.ordem <= 0) {
      errosValidacao.push(`A posição do capítulo "${tituloLimpo || 'sem título'}" deve ser maior que zero.`);
    } else if (ordensUsadas.has(item.ordem)) {
      errosValidacao.push(`Existem capítulos duplicados na posição ${item.ordem}.`);
    } else {
      ordensUsadas.add(item.ordem);
    }

    if (item.idCapitulo === null) {
      criados += 1;
      idsAlterados.add(item.chaveLocal);
      alteracoes.push({
        idCapitulo: null,
        titulo: tituloLimpo,
        ordem: item.ordem,
        conteudo: item.conteudo,
        excluido: false,
      });
      continue;
    }

    idsPresentes.add(item.idCapitulo);
    const original = basePorId.get(item.idCapitulo);
    if (!original) continue;

    const mudou =
      tituloLimpo !== original.titulo
      || item.ordem !== original.ordem
      || item.conteudo !== original.conteudo;

    if (mudou) {
      editados += 1;
      idsAlterados.add(item.chaveLocal);
      alteracoes.push({
        idCapitulo: item.idCapitulo,
        titulo: tituloLimpo,
        ordem: item.ordem,
        conteudo: item.conteudo,
        excluido: false,
      });
    }
  }

  const excluidos: CapituloBase[] = [];
  for (const original of base) {
    if (!idsPresentes.has(original.idCapitulo)) {
      excluidos.push(original);
      alteracoes.push({
        idCapitulo: original.idCapitulo,
        titulo: null,
        ordem: null,
        conteudo: null,
        excluido: true,
      });
    }
  }

  return {
    alteracoes,
    criados,
    editados,
    excluidos,
    idsAlterados,
    errosValidacao,
  };
}

export function contarPalavrasECaracteres(texto: string): { palavras: number; caracteres: number } {
  const limpo = texto.trim();
  const palavras = limpo.length === 0 ? 0 : limpo.split(/\s+/).length;
  return { palavras, caracteres: texto.length };
}
