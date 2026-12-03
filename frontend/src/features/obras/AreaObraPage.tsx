import { useEffect, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import { caminhoNovoPullRequest } from '../../app/rotas';
import type { RotaObra } from '../../app/rotas';
import { useAuth } from '../auth/AuthProvider';
import { lerIdUsuario } from '../auth/usuarioSessao';
import { ColaboradoresObra } from '../colaboradores/ColaboradoresObra';
import { AberturaPullRequest } from '../pull-requests/AberturaPullRequest';
import { DetalhePullRequest } from '../pull-requests/DetalhePullRequest';
import { NavegacaoObra, SecaoEmPreparacao } from './NavegacaoObra';
import { ResumoObra } from './ResumoObra';
import { carregarAreaDaObra } from './obras.api';
import type { AreaObra, Obra, PapelObra } from './obras.api';

const nomes: Record<PapelObra, string> = {
  GESTOR: 'Gestor', ESCRITOR: 'Escritor', REVISOR: 'Revisor', COLABORADOR: 'Colaborador',
};

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; area: AreaObra }
  | { tipo: 'erro'; mensagem: string; podeRepetir: boolean };

export function AreaObraPage({ rota, seguirLink, aoAbrirPullRequest }: {
  rota: RotaObra;
  seguirLink: MouseEventHandler<HTMLAnchorElement>;
  aoAbrirPullRequest: (idPullRequest: string) => void;
}) {
  const { api, sessao } = useAuth();
  const idUsuario = sessao && lerIdUsuario(sessao.token);
  const { idLivro } = rota;
  const [estado, definirEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, definirTentativa] = useState(0);

  useEffect(() => {
    if (!idUsuario) return;

    const controlador = new AbortController();
    const { signal } = controlador;
    void carregarAreaDaObra(api, idLivro, idUsuario, signal).then((area) => {
      if (signal.aborted) return;
      definirEstado(area ? { tipo: 'pronto', area }
        : { tipo: 'erro', mensagem: 'Seu vínculo com a obra não foi encontrado.', podeRepetir: false });
    }, (erro: unknown) => {
      if (signal.aborted) return;
      const mensagem = erro instanceof ErroApi ? erro.message : 'Não foi possível carregar a obra.';
      const podeRepetir = !(erro instanceof ErroApi && [403, 404].includes(erro.status));
      definirEstado({ tipo: 'erro', mensagem, podeRepetir });
    });
    return () => controlador.abort();
  }, [api, idLivro, idUsuario, tentativa]);

  function atualizar(obra: Obra) {
    definirEstado((atual) => atual.tipo === 'pronto' ? { ...atual, area: { ...atual.area, obra } } : atual);
  }

  const podeGerenciar = estado.tipo === 'pronto' && estado.area.papel === 'GESTOR';
  const podeAbrirPullRequest = podeGerenciar || (estado.tipo === 'pronto' && estado.area.papel === 'ESCRITOR');
  return (
    <main className="obra-pagina">
      <a href="/" onClick={seguirLink}>Minhas obras</a>
      {!idUsuario ? <p role="alert">Não foi possível identificar o usuário da sessão.</p> : (
        <>
          {estado.tipo === 'carregando' && <p role="status">Carregando obra…</p>}
          {estado.tipo === 'erro' && (
            <>
              <p role="alert">{estado.mensagem}</p>
              {estado.podeRepetir && <button type="button" onClick={() => {
                definirEstado({ tipo: 'carregando' });
                definirTentativa((atual) => atual + 1);
              }}>Tentar novamente</button>}
            </>
          )}
          {estado.tipo === 'pronto' && (
            <>
              <h1>{estado.area.obra.nomeLivro}</h1>
              <p>Seu papel: <strong>{nomes[estado.area.papel]}</strong></p>
              <NavegacaoObra rota={rota} podeGerenciar={podeGerenciar} seguirLink={seguirLink} />
              {rota.secao === 'obra' && (
                <ResumoObra obra={estado.area.obra} podeGerenciar={podeGerenciar} aoAtualizar={atualizar} />
              )}
              {rota.secao === 'colaboradores' && (podeGerenciar
                ? <ColaboradoresObra idLivro={idLivro} idDono={estado.area.obra.idDono} />
                : <p role="alert">A gestão de colaboradores é restrita ao dono da obra.</p>)}
              {rota.secao === 'pull-requests' && (
                <section>
                  <h2>Pull requests</h2>
                  {podeAbrirPullRequest && <a className="obra-primario"
                    href={caminhoNovoPullRequest(idLivro)} onClick={seguirLink}>Abrir pull request</a>}
                </section>
              )}
              {rota.secao === 'novoPullRequest' && (
                <section>
                  <h2>Abrir pull request</h2>
                  {podeAbrirPullRequest ? (
                    <AberturaPullRequest key={rota.idBranchOrigem ?? ''} idLivro={idLivro}
                      idUsuario={idUsuario} papel={estado.area.papel} idBranchOrigem={rota.idBranchOrigem} aoAbrir={aoAbrirPullRequest} />
                  ) : <p role="alert">Seu papel nesta obra não permite abrir pull requests.</p>}
                </section>
              )}
              {rota.secao === 'pullRequest' && <DetalhePullRequest idLivro={idLivro} idPullRequest={rota.idPullRequest} />}
              {(rota.secao === 'editor' || rota.secao === 'historico') && <SecaoEmPreparacao secao={rota.secao} />}
            </>
          )}
        </>
      )}
    </main>
  );
}
