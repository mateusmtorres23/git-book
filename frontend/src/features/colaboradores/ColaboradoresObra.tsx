import { useEffect, useMemo, useState } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import { lerCacheAba, salvarCacheAba } from '../../shared/cache/tabDataCache';
import { FadeSwitch } from '../../shared/components/MotionBlocks';
import { StatePanel } from '../../shared/components/StatePanel';
import { useAuth } from '../auth/AuthProvider';
import type { ParticipanteLivro } from '../books/books.api';
import type { ContextoObra } from '../books/useBookContext';
import { listarColaboracoesDaObra } from '../obras/obras.api';
import type { Colaboracao } from '../obras/obras.api';
import { AdicionarColaborador } from './AdicionarColaborador';
import { ColaboradorLinha } from './ColaboradorLinha';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; equipe: Colaboracao[] }
  | { tipo: 'erro'; mensagem: string };

export function ColaboradoresObra({ idLivro, idDono, contexto }: {
  idLivro: string;
  idDono: string;
  contexto: ContextoObra;
}) {
  const { api } = useAuth();
  const chaveCache = `colabs:${idLivro}`;
  const [estado, definirEstado] = useState<Estado>(() => {
    const emCache = lerCacheAba<Colaboracao[]>(chaveCache);
    return emCache ? { tipo: 'pronto', equipe: emCache } : { tipo: 'carregando' };
  });
  const [tentativa, definirTentativa] = useState(0);
  const [confirmacao, definirConfirmacao] = useState('');

  const participantesPorId = useMemo(() => {
    const mapa = new Map<string, ParticipanteLivro>();
    for (const p of contexto.participantes) {
      mapa.set(p.idUsuario, p);
    }
    return mapa;
  }, [contexto.participantes]);

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;
    void listarColaboracoesDaObra(api, idLivro, signal).then((equipe) => {
      if (signal.aborted) return;
      salvarCacheAba(chaveCache, equipe);
      definirEstado({ tipo: 'pronto', equipe });
    }, (erro: unknown) => {
      if (signal.aborted) return;
      if (lerCacheAba<Colaboracao[]>(chaveCache)) return;
      const mensagem = erro instanceof ErroApi ? erro.message : 'Não foi possível carregar os colaboradores.';
      definirEstado({ tipo: 'erro', mensagem });
    });
    return () => controlador.abort();
  }, [api, idLivro, tentativa, chaveCache]);

  function registrar(colaboracao: Colaboracao, mensagem: string) {
    definirEstado((atual) => {
      if (atual.tipo !== 'pronto') return atual;
      const indice = atual.equipe.findIndex((item) => item.idColaboracao === colaboracao.idColaboracao);
      const equipe = [...atual.equipe];
      if (indice === -1) equipe.push(colaboracao);
      else equipe[indice] = colaboracao;
      salvarCacheAba(chaveCache, equipe);
      return { tipo: 'pronto', equipe };
    });
    definirConfirmacao(mensagem);
    contexto.recarregar();
  }

  function retirar(idColaboracao: string) {
    definirEstado((atual) => {
      if (atual.tipo !== 'pronto') return atual;
      const equipe = atual.equipe.filter((item) => item.idColaboracao !== idColaboracao);
      salvarCacheAba(chaveCache, equipe);
      return { tipo: 'pronto', equipe };
    });
    definirConfirmacao('Colaborador removido da obra.');
    contexto.recarregar();
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Colaboradores</h1>
          <p className="muted-text">
            Gerencie quem participa desta obra e defina permissões de Escritor ou Revisor.
          </p>
        </div>
        {estado.tipo === 'pronto' && (
          <span className="badge badge-info">{estado.equipe.length} membro(s)</span>
        )}
      </header>

      <FadeSwitch chave={estado.tipo} className="obra-conteudo">
        {estado.tipo === 'carregando' && (
          <StatePanel tipo="loading" mensagem="Carregando equipe da obra…" />
        )}

        {estado.tipo === 'erro' && (
          <StatePanel
            tipo="error"
            titulo="Não foi possível carregar os colaboradores"
            mensagem={estado.mensagem}
            acao={(
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  definirEstado({ tipo: 'carregando' });
                  definirTentativa((atual) => atual + 1);
                }}
              >
                Tentar novamente
              </button>
            )}
          />
        )}

        {estado.tipo === 'pronto' && (
          <>
            <AdicionarColaborador
              idLivro={idLivro}
              aoAdicionar={(colaboracao) => registrar(colaboracao, 'Colaborador adicionado à obra.')}
            />

            {confirmacao && (
              <div className="alert alert-success" role="status">
                {confirmacao}
              </div>
            )}

            {estado.equipe.length ? (
              <ul className="collab-list" role="list">
                {estado.equipe.map((colaboracao) => {
                  const participante = participantesPorId.get(colaboracao.idUsuario);
                  const nomeExibicao = participante?.nomeUsuario ?? contexto.obterNomeUsuario(colaboracao.idUsuario);
                  return (
                    <ColaboradorLinha
                      key={colaboracao.idColaboracao}
                      colaboracao={colaboracao}
                      participante={participante}
                      nomeExibicao={nomeExibicao}
                      ehDono={colaboracao.idUsuario === idDono}
                      aoAtualizar={(salva) => registrar(salva, 'Papel do colaborador atualizado.')}
                      aoRemover={retirar}
                    />
                  );
                })}
              </ul>
            ) : (
              <StatePanel
                tipo="empty"
                titulo="Nenhum colaborador listado"
                mensagem="Convide escritores ou revisores acima usando o e-mail cadastrado."
              />
            )}
          </>
        )}
      </FadeSwitch>
    </>
  );
}
