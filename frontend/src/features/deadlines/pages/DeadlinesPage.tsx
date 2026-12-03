import { useEffect, useMemo, useState } from 'react';
import { BookAreaLayout } from '../../books/components/BookAreaLayout';
import { useBookContext } from '../../books/useBookContext';
import { useApi } from '../../../shared/api/useApi';
import { extrairMensagemErro } from '../../../shared/api/http';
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

export function DeadlinesPage({ idLivro, aoNavegar }: Props) {
  const contexto = useBookContext(idLivro);
  const api = useApi();

  const [prazos, definirPrazos] = useState<Deadline[]>([]);
  const [carregando, definirCarregando] = useState(true);
  const [erroCarga, definirErroCarga] = useState<string | null>(null);
  const [tentativa, definirTentativa] = useState(0);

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
    definirCarregando(true);
    definirErroCarga(null);

    listarDeadlinesPorLivro(api, idLivro, controller.signal)
      .then((lista) => {
        if (controller.signal.aborted) return;
        definirPrazos(lista);
      })
      .catch((falha: unknown) => {
        if (controller.signal.aborted) return;
        definirErroCarga(extrairMensagemErro(falha, 'Não foi possível carregar os prazos da obra.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          definirCarregando(false);
        }
      });

    return () => controller.abort();
  }, [api, idLivro, tentativa, contexto.carregando, contexto.erro]);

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
      definirPrazos((lista) =>
        lista.map((item) => (item.idDeadline === atualizado.idDeadline ? atualizado : item)),
      );
      definirSucessoAcao(
        `Status de "${atualizado.titulo}" atualizado para ${rotuloStatus(atualizado.status)}.`,
      );
    } catch (falha: unknown) {
      definirErroAcao(extrairMensagemErro(falha, 'Não foi possível atualizar o status da entrega.'));
    } finally {
      definirProcessandoId(null);
    }
  }

  async function excluirPrazo(prazo: Deadline) {
    if (!ehGestor || processandoId) return;
    const confirmou = window.confirm(
      `Excluir o prazo "${prazo.titulo}"? Esta ação não pode ser desfeita.`,
    );
    if (!confirmou) return;

    definirProcessandoId(prazo.idDeadline);
    definirErroAcao(null);
    definirSucessoAcao(null);
    try {
      await removerDeadline(api, prazo.idDeadline);
      definirPrazos((lista) => lista.filter((item) => item.idDeadline !== prazo.idDeadline));
      definirSucessoAcao(`Prazo "${prazo.titulo}" removido.`);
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
    <BookAreaLayout idLivro={idLivro} abaAtiva="deadlines" contexto={contexto} aoNavegar={aoNavegar}>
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

      {carregando ? (
        <section className="panel" role="status">
          <p className="muted-text">Carregando prazos da obra…</p>
        </section>
      ) : erroCarga ? (
        <section className="panel">
          <div className="alert alert-error" role="alert">{erroCarga}</div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => definirTentativa((n) => n + 1)}
          >
            Tentar novamente
          </button>
        </section>
      ) : prazos.length === 0 ? (
        <section className="panel">
          <p className="muted-text">
            Nenhum prazo cadastrado nesta obra ainda.
          </p>
          {ehGestor && (
            <div className="actions-row">
              <button type="button" className="btn btn-primary btn-sm" onClick={abrirCriacao}>
                + Criar primeiro prazo
              </button>
            </div>
          )}
        </section>
      ) : prazosFiltrados.length === 0 ? (
        <section className="panel">
          <p className="muted-text">Nenhum prazo corresponde ao filtro selecionado.</p>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => definirFiltro('TODOS')}
            >
              Mostrar todos
            </button>
          </div>
        </section>
      ) : (
        <div className="cards-grid">
          {prazosFiltrados.map((prazo) => {
            const ocupada = processandoId === prazo.idDeadline;
            const ehResponsavel = idUsuarioAtual !== null && prazo.idUsuario === idUsuarioAtual;
            const podeMudar = podeAlterarStatus(prazo);

            return (
              <article
                key={prazo.idDeadline}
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
                        <select
                          id={`status-${prazo.idDeadline}`}
                          className="select deadline-status-select"
                          value={prazo.status}
                          disabled={ocupada}
                          onChange={(e) => void alterarStatus(prazo, e.target.value as StatusTask)}
                        >
                          <option value="PENDENTE">Pendente</option>
                          <option value="EM_ANDAMENTO">Em andamento</option>
                          <option value="CONCLUIDA">Concluída</option>
                        </select>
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
                            onClick={() => void excluirPrazo(prazo)}
                          >
                            Excluir
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <DeadlineModal
        aberto={modalAberto}
        prazoEdicao={prazoEmEdicao}
        participantes={contexto.participantes}
        aoFechar={() => definirModalAberto(false)}
        aoSalvar={salvarPrazo}
      />
    </BookAreaLayout>
  );
}
