const armazenamento = new Map<string, unknown>();

export function lerCacheAba<T>(chave: string): T | undefined {
  return armazenamento.get(chave) as T | undefined;
}

export function salvarCacheAba<T>(chave: string, valor: T): void {
  armazenamento.set(chave, valor);
}

export function removerCacheAba(chave: string): void {
  armazenamento.delete(chave);
}

export function limparCacheAbas(): void {
  armazenamento.clear();
}
