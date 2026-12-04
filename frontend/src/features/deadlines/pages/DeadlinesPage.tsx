import { useEffect, useMemo, useState } from 'react';
import type { ContextoObra } from '../../books/useBookContext';
import { useApi } from '../../../shared/api/useApi';
import { extrairMensagemErro } from '../../../shared/api/http';
import { useCacheAbas } from '../../auth/AuthProvider';
import { ConfirmModal } from '../../../shared/components/ModalDialog';
import { FadeSwitch, StaggerCard } from '../../../shared/components/MotionBlocks';
import { StatePanel } from '../../../shared/components/StatePanel';
import { ThemedSelect } from '../../../shared/components/ThemedSelect';
import {
  atualizarDeadline,
  atualizarStatusDeadline,
  criarDeadline,
  listarDeadlinesPorLivro,
  removerDeadline,
} from '../deadlines.api';
import type { Deadline, StatusTask } from '../deadlines.api';
import { DeadlineModal } from '../components/DeadlineModal';
import type { DadosFormularioDeadline } from '../components/DeadlineModal';

type Props = {
  idLivro: string;
  contexto: ContextoObra;
  aoNavegar: (caminho: string) => void;
};

type FiltroPrazo = 'TODOS' | 'MINHAS' | 'PENDENTE' | 'EM_ANDAMENTO' | 'ATRASADAS' | 'CONCLUIDA';

const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

function formatarData(valor: string): string {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : formatadorDataHora.format(data);
}

function rotuloStatus(status: StatusTask): string {
  switch (status) {
    case 'PENDENTE':
      return 'Pendente';
    case 'EM_ANDAMENTO':
      return 'Em andamento';
    case 'CONCLUIDA':
      return 'Concluída';
  }
}

function classeStatus(status: StatusTask): string {
  switch (status) {
    case 'PENDENTE':
      return 'badge badge-warning';
    case 'EM_ANDAMENTO':
      return 'badge badge-info';
    case 'CONCLUIDA':
      return 'badge badge-success';
  }
}

export function DeadlinesPage({ idLivro, contexto, aoNavegar }: Props) {
  const api = useApi();
  const { lerCacheAba, salvarCacheAba } = useCacheAbas();
  const chaveCache = `deadlines:${idLivro}`;
  const cacheInicial = lerCacheAba<Deadline[]>(chaveCache);

  const [prazos, definirPrazos] = useState<Deadline[]>(cacheInicial ?? []);
  const [carregando, definirCarregando] = useState(cacheInicial === undefined);
  const [erroCarga, definirErroCarga] = useState<string | null>(null);
  const [tentativa, definirTentativa] = useState(0);
  const [prazoParaExcluir, definirPrazoParaExcluir] = useState<Deadline | null>(null);

  const [filtro, definirFiltro] = useState<FiltroPrazo>('TODOS');
  const [modalAberto, definirModalAberto] = useState(false);
  const [prazoEmEdicao, definirPrazoEmEdicao] = useState<Deadline | null>(null);

  const [processandoId, definirProcessandoId] = useState<string | null>(null);
  const [erroAcao, definirErroAcao] = useState<string | null>(null);
  const [sucessoAcao, definirSucessoAcao] = useState<string | null>(null);

  const ehGestor = contexto.meuPapel === 'GESTOR';
  const idUsuarioAtual = contexto.usuarioAtual?.idUsuario ?? null;

  useEffect(() => {
    if (contexto.carregando || contexto.erro) return;

    const controller = new AbortController();
    const possuiCache = lerCacheAba<Deadline[]>(chaveCache) !== undefined;
    if (!possuiCache) definirCarregando(true);
    definirErroCarga(null);

    listarDeadlinesPorLivro(api, idLivro, controller.signal)
      .then((lista) => {
        if (controller.signal.aborted) return;
        salvarCacheAba(chaveCache, lista);
        definirPrazos(lista);
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        if (lerCacheAba<Deadline[]>(chaveCache) !== undefined) return;
        definirErroCarga(extrairMensagemErro(falha, 'Não foi possível carregar os prazos da obra.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregando(false);
        }
      });

    return () => controller.abort();
  }, [api, idLivro, tentativa, contexto.carregando, contexto.erro, chaveCache]);

  const contadores = useMemo(() => {
    let pendentes = 0;
    let emAndamento = 0;
    let atrasadas = 0;
    let concluidas = 0;
    let minhas = 0;

    for (const p of prazos) {
      if (p.status === 'PENDENTE') pendentes += 1;
      if (p.status === 'EM_ANDAMENTO') emAndamento += 1;
      if (p.status === 'CONCLUIDA') concluidas += 1;
      if (p.atrasada) atrasadas += 1;
      if (idUsuarioAtual && p.idUsuario === idUsuarioAtual) minhas += 1;
    }

    return { total: prazos.length, pendentes, emAndamento, atrasadas, concluidas, minhas };
  }, [prazos, idUsuarioAtual]);

  const prazosFiltrados = useMemo(() => {
    return prazos.filter((p) => {
      switch (filtro) {
        case 'TODOS':
          return true;
        case 'MINHAS':
          return idUsuarioAtual !== null && p.idUsuario === idUsuarioAtual;
        case 'ATRASADAS':
          return p.atrasada;
        case 'PENDENTE':
        case 'EM_ANDAMENTO':
        case 'CONCLUIDA':
          return p.status === filtro;
      }
    });
  }, [prazos, filtro, idUsuarioAtual]);

  function podeAlterarStatus(prazo: Deadline): boolean {
    return ehGestor || (idUsuarioAtual !== null && prazo.idUsuario === idUsuarioAtual);
  }

  function abrirCriacao() {
    definirPrazoEmEdicao(null);
    definirErroAcao(null);
    definirModalAberto(true);
  }

  function abrirEdicao(prazo: Deadline) {
    definirPrazoEmEdicao(prazo);
    definirErroAcao(null);
    definirModalAberto(true);
  }

  async function salvarPrazo(dados: DadosFormularioDeadline) {
    definirErroAcao(null);
    if (prazoEmEdicao) {
      await atualizarDeadline(api, prazoEmEdicao.idDeadline, dados);
      definirSucessoAcao(`Prazo "${dados.titulo}" atualizado com sucesso.`);
    } else {
      await criarDeadline(api, { ...dados, idLivro });
      definirSucessoAcao(`Prazo "${dados.titulo}" criado com sucesso.`);
    }
    definirTentativa((n) => n + 1);
  }

  async function alterarStatus(prazo: Deadline, novoStatus: StatusTask) {
    if (prazo.status === novoStatus || processandoId) return;

    definirProcessandoId(prazo.idDeadline);
    definirErroAcao(null);
    definirSucessoAcao(null);
    try {
      const atualizado = await atualizarStatusDeadline(api, prazo.idDeadline, novoStatus);
      definirPrazos((lista) => {
        const atualizada = lista.map((item) => (item.idDeadline === atualizado.idDeadline ? atualizado : item));
        salvarCacheAba(chaveCache, atualizada);
        return atualizada;
      });
      definirSucessoAcao(
        `Status de "${atualizado.titulo}" atualizado para ${rotuloStatus(atualizado.status)}.`,
      );
    } catch (falha: unknown) {
      definirErroAcao(extrairMensagemErro(falha, 'Não foi possível atualizar o status da entrega.'));
    } finally {
      definirProcessandoId(null);
    }
  }

  async function confirmarExclusaoPrazo() {
    if (!ehGestor || processandoId || !prazoParaExcluir) return;
    const prazo = prazoParaExcluir;

    definirProcessandoId(prazo.idDeadline);
    definirErroAcao(null);
    definirSucessoAcao(null);
    try {
      await removerDeadline(api, prazo.idDeadline);
      definirPrazos((lista) => {
        const atualizada = lista.filter((item) => item.idDeadline !== prazo.idDeadline);
        salvarCacheAba(chaveCache, atualizada);
        return atualizada;
      });
      definirSucessoAcao(`Prazo "${prazo.titulo}" removido.`);
      definirPrazoParaExcluir(null);
    } catch (falha: unknown) {
      definirErroAcao(extrairMensagemErro(falha, 'Não foi possível excluir o prazo.'));
    } finally {
      definirProcessandoId(null);
    }
  }

  const abasFiltro: { id: FiltroPrazo; rotulo: string; qtd: number }[] = [
    { id: 'TODOS', rotulo: 'Todos', qtd: contadores.total },
    { id: 'MINHAS', rotulo: 'Minhas entregas', qtd: contadores.minhas },
    { id: 'PENDENTE', rotulo: 'Pendentes', qtd: contadores.pendentes },
    { id: 'EM_ANDAMENTO', rotulo: 'Em andamento', qtd: contadores.emAndamento },
    { id: 'ATRASADAS', rotulo: 'Atrasados', qtd: contadores.atrasadas },
    { id: 'CONCLUIDA', rotulo: 'Concluídos', qtd: contadores.concluidas },
  ];

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Prazos e Entregas</h1>
          <p className="muted-text">
            {ehGestor
              ? 'Organize os prazos da obra, atribua responsáveis e acompanhe o andamento das entregas.'
              : 'Acompanhe os prazos da obra e atualize o andamento das entregas atribuídas a você.'}
          </p>
        </div>

        {ehGestor && (
          <button type="button" className="btn btn-primary btn-sm" onClick={abrirCriacao}>
            + Novo prazo
          </button>
        )}
      </header>

      {/* Filtros de status */}
      <section className="panel deadlines-filters" aria-label="Filtros de prazos">
        <div className="filter-pills">
          {abasFiltro.map((item) => (
            <button
              key={item.id}
              type="button"
              className={filtro === item.id ? 'filter-pill filter-pill-active' : 'filter-pill'}
              aria-pressed={filtro === item.id}
              onClick={() => definirFiltro(item.id)}
            >
              {item.rotulo} <span className="filter-pill-count">{item.qtd}</span>
            </button>
          ))}
        </div>
      </section>

      {erroAcao && <div className="alert alert-error" role="alert">{erroAcao}</div>}
      {sucessoAcao && <div className="alert alert-success" role="status">{sucessoAcao}</div>}

      <FadeSwitch
        chave={
          carregando
            ? 'loading'
            : erroCarga
              ? 'error'
              : prazos.length === 0
                ? 'empty'
                : prazosFiltrados.length === 0
                  ? `empty-${filtro}`
                  : `list-${filtro}`
        }
      >
        {carregando ? (
          <StatePanel tipo="loading" mensagem="Carregando prazos da obra…" />
        ) : erroCarga ? (
          <StatePanel
            tipo="error"
            titulo="Não foi possível carregar os prazos"
            mensagem={erroCarga}
            acao={(
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => definirTentativa((n) => n + 1)}
              >
                Tentar novamente
              </button>
            )}
          />
        ) : prazos.length === 0 ? (
          <StatePanel
            tipo="empty"
            titulo="Nenhum prazo cadastrado"
            mensagem="Nenhum prazo de entrega foi definido nesta obra ainda."
            acao={ehGestor ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={abrirCriacao}>
                + Criar primeiro prazo
              </button>
            ) : undefined}
          />
        ) : prazosFiltrados.length === 0 ? (
          <StatePanel
            tipo="empty"
            titulo="Nenhum prazo neste filtro"
            mensagem="Nenhum prazo corresponde ao status selecionado."
            acao={(
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => definirFiltro('TODOS')}
              >
                Mostrar todos
              </button>
            )}
          />
        ) : (
          <div className="cards-grid">
            {prazosFiltrados.map((prazo, indice) => {
              const ocupada = processandoId === prazo.idDeadline;
              const ehResponsavel = idUsuarioAtual !== null && prazo.idUsuario === idUsuarioAtual;
              const podeMudar = podeAlterarStatus(prazo);

              return (
                <StaggerCard
                  as="article"
                  key={prazo.idDeadline}
                  indice={indice}
                  className={prazo.atrasada ? 'card deadline-card deadline-card-overdue' : 'card deadline-card'}
                >
                <div className="card-head">
                  <div className="actions-row">
                    <span className={classeStatus(prazo.status)}>
                      {rotuloStatus(prazo.status)}
                    </span>
                    {prazo.atrasada && (
                      <span className="badge badge-error">Atrasado</span>
                    )}
                  </div>
                  <span className="deadline-due">
                    Limite: <strong>{formatarData(prazo.dataLimite)}</strong>
                  </span>
                </div>

                <h2 className="card-title">{prazo.titulo}</h2>

                {prazo.descricao && (
                  <p className="card-desc">{prazo.descricao}</p>
                )}

                <div className="deadline-assignee">
                  <span className="muted-text">Responsável:</span>{' '}
                  <strong>{contexto.obterNomeUsuario(prazo.idUsuario)}</strong>
                  {ehResponsavel && <span className="badge badge-info">Você</span>}
                </div>

                {(podeMudar || ehGestor) && (
                  <div className="deadline-footer">
                    {podeMudar && (
                      <div className="deadline-status-control">
                        <label htmlFor={`status-${prazo.idDeadline}`} className="deadline-status-label">
                          Andamento
                        </label>
                        <ThemedSelect
                          id={`status-${prazo.idDeadline}`}
                          className="deadline-status-select"
                          compact
                          value={prazo.status}
                          options={[
                            { value: 'PENDENTE', label: 'Pendente' },
                            { value: 'EM_ANDAMENTO', label: 'Em andamento' },
                            { value: 'CONCLUIDA', label: 'Concluída' },
                          ]}
                          disabled={ocupada}
                          onChange={(novoStatus) => void alterarStatus(prazo, novoStatus)}
                          ariaLabel={`Andamento de ${prazo.titulo}`}
                        />
                      </div>
                    )}

                    <div className="actions-row">
                      {podeMudar && prazo.status !== 'CONCLUIDA' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={ocupada}
                          onClick={() => void alterarStatus(prazo, 'CONCLUIDA')}
                        >
                          {ocupada ? 'Salvando…' : 'Concluir'}
                        </button>
                      )}
                      {ehGestor && (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={ocupada}
                            onClick={() => abrirEdicao(prazo)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={ocupada}
                            onClick={() => definirPrazoParaExcluir(prazo)}
                          >
                            Excluir
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </StaggerCard>
            );
          })}
        </div>
      )}
      </FadeSwitch>

      <DeadlineModal
        aberto={modalAberto}
        prazoEdicao={prazoEmEdicao}
        participantes={contexto.participantes}
        aoFechar={() => definirModalAberto(false)}
        aoSalvar={salvarPrazo}
      />

      <ConfirmModal
        aberto={Boolean(prazoParaExcluir)}
        titulo="Excluir prazo de entrega?"
        descricao={prazoParaExcluir ? (
          <>
            O prazo <strong>{prazoParaExcluir.titulo}</strong> será removido permanentemente. Esta ação não pode ser desfeita.
          </>
        ) : undefined}
        textoConfirmar="Excluir prazo"
        textoProcessando="Excluindo…"
        variante="danger"
        processando={Boolean(prazoParaExcluir && processandoId === prazoParaExcluir.idDeadline)}
        aoConfirmar={() => void confirmarExclusaoPrazo()}
        aoCancelar={() => definirPrazoParaExcluir(null)}
      />
    </>
  );
}
