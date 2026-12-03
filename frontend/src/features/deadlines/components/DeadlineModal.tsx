import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { extrairMensagemErro } from '../../../shared/api/http';
import type { ParticipanteLivro } from '../../books/books.api';
import type { Deadline } from '../deadlines.api';

export type DadosFormularioDeadline = {
  idUsuario: string;
  titulo: string;
  descricao: string | null;
  dataLimite: string;
};

type Props = {
  aberto: boolean;
  prazoEdicao: Deadline | null;
  participantes: ParticipanteLivro[];
  aoFechar: () => void;
  aoSalvar: (dados: DadosFormularioDeadline) => Promise<void>;
};

function paraDatetimeLocal(valorIso: string): string {
  // Aceita "2026-12-20T23:59:00" e devolve "2026-12-20T23:59" para <input type="datetime-local">
  return valorIso.length >= 16 ? valorIso.slice(0, 16) : valorIso;
}

function paraLocalDateTimeApi(valorInput: string): string {
  return valorInput.length === 16 ? `${valorInput}:00` : valorInput;
}

function sugerirDataPadrao(): string {
  const futura = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${futura.getFullYear()}-${pad(futura.getMonth() + 1)}-${pad(futura.getDate())}T18:00`;
}

function rotuloPapelCurto(papel: ParticipanteLivro['papel']): string {
  switch (papel) {
    case 'GESTOR':
      return 'Gestor';
    case 'ESCRITOR':
      return 'Escritor';
    case 'REVISOR':
      return 'Revisor';
  }
}

export function DeadlineModal({
  aberto,
  prazoEdicao,
  participantes,
  aoFechar,
  aoSalvar,
}: Props) {
  const [titulo, definirTitulo] = useState('');
  const [descricao, definirDescricao] = useState('');
  const [idUsuario, definirIdUsuario] = useState('');
  const [dataLimite, definirDataLimite] = useState('');
  const [enviando, definirEnviando] = useState(false);
  const [erro, definirErro] = useState<string | null>(null);
  const tituloRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!aberto) return;

    if (prazoEdicao) {
      definirTitulo(prazoEdicao.titulo);
      definirDescricao(prazoEdicao.descricao ?? '');
      definirIdUsuario(prazoEdicao.idUsuario);
      definirDataLimite(paraDatetimeLocal(prazoEdicao.dataLimite));
    } else {
      definirTitulo('');
      definirDescricao('');
      definirIdUsuario(participantes[0]?.idUsuario ?? '');
      definirDataLimite(sugerirDataPadrao());
    }
    definirErro(null);
    tituloRef.current?.focus();
  }, [aberto, prazoEdicao, participantes]);

  useEffect(() => {
    if (!aberto) return;

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !enviando) {
        aoFechar();
      }
    }

    window.addEventListener('keydown', aoPressionarTecla);
    return () => window.removeEventListener('keydown', aoPressionarTecla);
  }, [aberto, enviando, aoFechar]);

  if (!aberto) return null;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const tituloLimpo = titulo.trim();
    const descricaoLimpa = descricao.trim();

    if (!tituloLimpo) {
      definirErro('Informe o título da entrega.');
      tituloRef.current?.focus();
      return;
    }

    if (tituloLimpo.length > 150) {
      definirErro('O título deve ter no máximo 150 caracteres.');
      tituloRef.current?.focus();
      return;
    }

    if (!idUsuario) {
      definirErro('Selecione o participante responsável pela entrega.');
      return;
    }

    if (!dataLimite) {
      definirErro('Informe a data e hora limite da entrega.');
      return;
    }

    definirEnviando(true);
    definirErro(null);
    try {
      await aoSalvar({
        idUsuario,
        titulo: tituloLimpo,
        descricao: descricaoLimpa.length > 0 ? descricaoLimpa : null,
        dataLimite: paraLocalDateTimeApi(dataLimite),
      });
      aoFechar();
    } catch (falha: unknown) {
      definirErro(extrairMensagemErro(falha, 'Não foi possível salvar o prazo.'));
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-prazo"
      onClick={(e) => {
        if (e.target === e.currentTarget && !enviando) aoFechar();
      }}
    >
      <div className="modal-card modal-card-wide">
        <h2 id="titulo-modal-prazo" className="card-title">
          {prazoEdicao ? 'Editar prazo' : 'Novo prazo de entrega'}
        </h2>

        <form className="modal-form" onSubmit={(e) => void enviar(e)} noValidate>
          <div className="field">
            <label htmlFor="prazo-titulo">Título da entrega</label>
            <input
              ref={tituloRef}
              id="prazo-titulo"
              className="input"
              type="text"
              maxLength={150}
              placeholder="ex: Entregar primeira versão do capítulo 3"
              value={titulo}
              onChange={(e) => definirTitulo(e.target.value)}
              disabled={enviando}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="prazo-descricao">Descrição (opcional)</label>
            <textarea
              id="prazo-descricao"
              className="textarea"
              rows={3}
              placeholder="Detalhes ou orientações para o responsável…"
              value={descricao}
              onChange={(e) => definirDescricao(e.target.value)}
              disabled={enviando}
            />
          </div>

          <div className="modal-row-2">
            <div className="field">
              <label htmlFor="prazo-responsavel">Responsável</label>
              <select
                id="prazo-responsavel"
                className="select"
                value={idUsuario}
                onChange={(e) => definirIdUsuario(e.target.value)}
                disabled={enviando || participantes.length === 0}
                required
              >
                {participantes.map((p) => (
                  <option key={p.idUsuario} value={p.idUsuario}>
                    {p.nomeUsuario} ({rotuloPapelCurto(p.papel)})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="prazo-data-limite">Data e hora limite</label>
              <input
                id="prazo-data-limite"
                className="input"
                type="datetime-local"
                value={dataLimite}
                onChange={(e) => definirDataLimite(e.target.value)}
                disabled={enviando}
                required
              />
            </div>
          </div>

          {erro && (
            <div className="alert alert-error" role="alert">
              {erro}
            </div>
          )}

          <div className="actions-row modal-actions">
            <button type="button" className="btn btn-secondary" onClick={aoFechar} disabled={enviando}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={enviando}>
              {enviando ? 'Salvando…' : prazoEdicao ? 'Salvar alterações' : 'Criar prazo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
