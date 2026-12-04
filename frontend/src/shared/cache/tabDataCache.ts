export function criarCacheAbas() {
  const armazenamento = new Map<string, unknown>();
  let ativo = true;

  return {
    lerCacheAba<T>(chave: string): T | undefined {
      return armazenamento.get(chave) as T | undefined;
    },
    salvarCacheAba<T>(chave: string, valor: T): boolean {
      if (!ativo) return false;
      armazenamento.set(chave, valor);
      return true;
    },
    descartar() {
      ativo = false;
      armazenamento.clear();
    },
  };
}

export type CacheAbas = ReturnType<typeof criarCacheAbas>;
