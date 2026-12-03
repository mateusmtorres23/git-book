import { useEffect, useState } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import { useApi } from '../../shared/api/useApi';
import { useAuth } from '../auth/AuthProvider';
import { listarParticipantesLivro } from '../books/books.api';
import type { ParticipanteLivro } from '../books/books.api';
import { listarColaboracoesDaObra } from '../obras/obras.api';
import type { Colaboracao } from '../obras/obras.api';
import { AdicionarColaborador } from './AdicionarColaborador';
import { ColaboradorLinha } from './ColaboradorLinha';
import './colaboradores.css';

type VinculoEquipe = Colaboracao & { emailInformado?: string };
type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; equipe: VinculoEquipe[] }
  | { tipo: 'erro'; mensagem: string };

export function ColaboradoresObra({ idLivro, idDono }: { idLivro: string; idDono: string }) {
  const { api } = useAuth();
  const cliente = useApi();
  const [estado, definirEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, definirTentativa] = useState(0);
  const [confirmacao, definirConfirmacao] = useState('');
  const [perfis, definirPerfis] = useState(() => new Map<string, ParticipanteLivro>());
  const [tentativaPerfis, definirTentativaPerfis] = useState(0);
  const [erroPerfis, definirErroPerfis] = useState(false);

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;
    void listarColaboracoesDaObra(api, idLivro, signal).then((equipe) => {
      if (!signal.aborted) definirEstado({ tipo: 'pronto', equipe });
    }, (erro: unknown) => {
      if (signal.aborted) return;
      const mensagem = erro instanceof ErroApi ? erro.message : 'Não foi possível carregar os colaboradores.';
      definirEstado({ tipo: 'erro', mensagem });
    });
    return () => controlador.abort();
  }, [api, idLivro, tentativa]);

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;
    void listarParticipantesLivro(cliente, idLivro, signal).then((participantes) => {
      if (!signal.aborted) definirPerfis(new Map(participantes.map((perfil) => [perfil.idUsuario, perfil])));
    }, () => {
      if (!signal.aborted) definirErroPerfis(true);
    });
    return () => controlador.abort();
  }, [cliente, idLivro, tentativaPerfis]);

  function recarregarPerfis() {
    definirErroPerfis(false);
    definirTentativaPerfis((atual) => atual + 1);
  }

  function registrar(colaboracao: VinculoEquipe, mensagem: string) {
    definirEstado((atual) => {
      if (atual.tipo !== 'pronto') return atual;
      const indice = atual.equipe.findIndex((item) => item.idColaboracao === colaboracao.idColaboracao);
      const equipe = [...atual.equipe];
      if (indice === -1) equipe.push(colaboracao);
      else equipe[indice] = { ...equipe[indice], ...colaboracao };
      return { tipo: 'pronto', equipe };
    });
    definirConfirmacao(mensagem);
  }

  function retirar(idColaboracao: string) {
    definirEstado((atual) => atual.tipo === 'pronto'
      ? { tipo: 'pronto', equipe: atual.equipe.filter((item) => item.idColaboracao !== idColaboracao) } : atual);
    definirConfirmacao('Colaborador removido.');
  }

  return (
    <section className="colaboradores">
      <h2>Colaboradores</h2>
      {estado.tipo === 'carregando' && <p role="status">Carregando colaboradores…</p>}
      {estado.tipo === 'erro' && <>
        <p role="alert">{estado.mensagem}</p>
        <button type="button" onClick={() => {
          definirEstado({ tipo: 'carregando' });
          definirTentativa((atual) => atual + 1);
        }}>Tentar novamente</button>
      </>}
      {estado.tipo === 'pronto' && <>
        <AdicionarColaborador idLivro={idLivro}
          aoAdicionar={(colaboracao, emailInformado) => {
            registrar({ ...colaboracao, emailInformado }, 'Colaborador adicionado.');
            recarregarPerfis();
          }} />
        <p className="colaboradores-confirmacao" role="status">{confirmacao}</p>
        {erroPerfis && <>
          <p role="alert">Não foi possível carregar os nomes e e-mails dos colaboradores.</p>
          <button type="button" onClick={recarregarPerfis}>Tentar carregar nomes e e-mails novamente</button>
        </>}
        {estado.equipe.length ? (
          <ul className="colaboradores-lista" role="list">
            {estado.equipe.map((colaboracao) => (
              <ColaboradorLinha key={colaboracao.idColaboracao} colaboracao={colaboracao}
                perfil={perfis.get(colaboracao.idUsuario)} emailInformado={colaboracao.emailInformado}
                ehDono={colaboracao.idUsuario === idDono}
                aoAtualizar={(salva) => registrar(salva, 'Papel atualizado.')} aoRemover={retirar} />
            ))}
          </ul>
        ) : <p role="status">Nenhum colaborador nesta obra.</p>}
      </>}
    </section>
  );
}
