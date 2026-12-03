import { useCallback, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { useConsulta } from '../../api/useConsulta';
import { caminhoNovoPullRequest, caminhoPullRequest } from '../../app/rotas';
import { useAuth } from '../auth/AuthProvider';
import { formatarDataAbertura, rotulosSituacao } from './apresentacaoPullRequest';
import { listarPullRequests } from './pullRequests.api';
import type { PullRequest } from './pullRequests.api';

type Filtro = PullRequest['status'] | '';
type Navegacao = { seguirLink: MouseEventHandler<HTMLAnchorElement>; idLivro: string };

function Resultados({ propostas, seguirLink, idLivro }: Navegacao & { propostas: PullRequest[] }) {
  const [filtro, definirFiltro] = useState<Filtro>('');
  if (!propostas.length) return <p role="status">Nenhum pull request nesta obra.</p>;

  const visiveis = filtro ? propostas.filter((proposta) => proposta.status === filtro) : propostas;
  return (
    <>
      <label className="pr-filtro">
        Filtrar por situação
        <select value={filtro} onChange={(evento) => definirFiltro(evento.target.value as Filtro)}>
          <option value="">Todas as situações</option>
          {Object.entries(rotulosSituacao).map(([status, rotulo]) =>
            <option key={status} value={status}>{rotulo}</option>)}
        </select>
      </label>
      <p className="pr-resultado" role="status">{!visiveis.length && 'Nenhum pull request nesta situação.'}</p>
      {visiveis.length > 0 && (
        <ul className="pr-lista" role="list">
          {visiveis.map((proposta) => (
            <li className="pr-item" key={proposta.idPullRequest}>
              <h3><a href={caminhoPullRequest(idLivro, proposta.idPullRequest)}
                onClick={seguirLink}>{proposta.titulo}</a></h3>
              <div className="obra-acoes">
                <span className="pr-situacao">{rotulosSituacao[proposta.status]}</span>
                <time dateTime={proposta.dataAbertura}>{formatarDataAbertura(proposta.dataAbertura)}</time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ListaPullRequests({ idLivro, podeAbrir, seguirLink }: Navegacao & { podeAbrir: boolean }) {
  const { api } = useAuth();
  const carregar = useCallback((signal: AbortSignal) => listarPullRequests(api, idLivro, signal), [api, idLivro]);
  const { estado, repetir } = useConsulta(carregar, 'Não foi possível carregar os pull requests.');

  return (
    <section>
      <header className="obra-acoes pr-cabecalho">
        <h2>Pull requests</h2>
        {podeAbrir && <a className="obra-primario" href={caminhoNovoPullRequest(idLivro)}
          onClick={seguirLink}>Abrir pull request</a>}
      </header>
      {estado.tipo === 'carregando' && <p role="status">Carregando pull requests…</p>}
      {estado.tipo === 'erro' && <>
        <p role="alert">{estado.mensagem}</p>
        <button type="button" onClick={repetir}>Tentar novamente</button>
      </>}
      {estado.tipo === 'pronto' && <Resultados propostas={estado.dados} seguirLink={seguirLink} idLivro={idLivro} />}
    </section>
  );
}
