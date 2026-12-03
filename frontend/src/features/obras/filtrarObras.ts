import type { Obra } from './obras.api';

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');
}

export function filtrarObras(obras: readonly Obra[], busca: string) {
  const termo = normalizar(busca.trim());
  return termo ? obras.filter((obra) => normalizar(obra.nomeLivro).includes(termo)) : obras;
}
