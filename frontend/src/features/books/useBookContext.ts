import { useEffect, useMemo, useState } from 'react';
import { useApi } from '../../shared/api/useApi';
import { extrairMensagemErro } from '../../shared/api/http';
import {
  buscarLivro,
  buscarUsuarioAtual,
  listarParticipantesLivro,
} from './books.api';
import type { CargoColab, Livro, ParticipanteLivro, Usuario } from './books.api';

export type ContextoObra = {
  carregando: boolean;
  erro: string | null;
  usuarioAtual: Usuario | null;
  livro: Livro | null;
  participantes: ParticipanteLivro[];
  meuPapel: CargoColab | null;
  obterNomeUsuario: (idUsuario: string | null | undefined) => string;
  recarregar: () => void;
};

export function useBookContext(idLivro: string | null): ContextoObra {
  const api = useApi();
  const [tentativa, definirTentativa] = useState(0);
  const [carregando, definirCarregando] = useState(Boolean(idLivro));
  const [erro, definirErro] = useState<string | null>(null);
  const [usuarioAtual, definirUsuarioAtual] = useState<Usuario | null>(null);
  const [livro, definirLivro] = useState<Livro | null>(null);
  const [participantes, definirParticipantes] = useState<ParticipanteLivro[]>([]);

  useEffect(() => {
    if (!idLivro) {
      definirCarregando(false);
      definirErro(null);
      definirLivro(null);
      definirParticipantes([]);
      return;
    }

    const controller = new AbortController();
    definirCarregando(true);
    definirErro(null);

    Promise.all([
      buscarUsuarioAtual(api, controller.signal),
      buscarLivro(api, idLivro, controller.signal),
      listarParticipantesLivro(api, idLivro, controller.signal),
    ])
      .then(([usuario, livroEncontrado, listaParticipantes]) => {
        if (controller.signal.aborted) return;
        definirUsuarioAtual(usuario);
        definirLivro(livroEncontrado);
        definirParticipantes(listaParticipantes);
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErro(extrairMensagemErro(falha, 'Não foi possível carregar os dados da obra.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregando(false);
        }
      });

    return () => controller.abort();
  }, [api, idLivro, tentativa]);

  const nomesPorId = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const p of participantes) {
      mapa.set(p.idUsuario, p.nomeUsuario);
    }
    if (usuarioAtual && !mapa.has(usuarioAtual.idUsuario)) {
      mapa.set(usuarioAtual.idUsuario, usuarioAtual.nomeUsuario);
    }
    return mapa;
  }, [participantes, usuarioAtual]);

  const meuPapel = useMemo<CargoColab | null>(() => {
    if (!idLivro || !usuarioAtual) return null;
    if (livro && livro.idDono === usuarioAtual.idUsuario) return 'GESTOR';
    const encontrado = participantes.find((p) => p.idUsuario === usuarioAtual.idUsuario);
    return encontrado?.papel ?? null;
  }, [idLivro, livro, participantes, usuarioAtual]);

  function obterNomeUsuario(idUsuario: string | null | undefined): string {
    if (!idUsuario) return 'Desconhecido';
    return nomesPorId.get(idUsuario) ?? `Usuário ${idUsuario.slice(0, 8)}`;
  }

  return {
    carregando,
    erro,
    usuarioAtual,
    livro,
    participantes,
    meuPapel,
    obterNomeUsuario,
    recarregar: () => definirTentativa((n) => n + 1),
  };
}
