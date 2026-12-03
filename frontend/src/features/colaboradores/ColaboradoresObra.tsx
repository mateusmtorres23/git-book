import { useEffect, useState } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import { useAuth } from '../auth/AuthProvider';
import { listarColaboracoesDaObra } from '../obras/obras.api';
import type { Colaboracao } from '../obras/obras.api';
import { AdicionarColaborador } from './AdicionarColaborador';
import { ColaboradorLinha } from './ColaboradorLinha';
import './colaboradores.css';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; equipe: Colaboracao[] }
  | { tipo: 'erro'; mensagem: string };

export function ColaboradoresObra({ idLivro, idDono }: { idLivro: string; idDono: string }) {
  const { api } = useAuth();
  const [estado, definirEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, definirTentativa] = useState(0);
  const [confirmacao, definirConfirmacao] = useState('');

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

  function registrar(colaboracao: Colaboracao, mensagem: string) {
    definirEstado((atual) => {
      if (atual.tipo !== 'pronto') return atual;
      const indice = atual.equipe.findIndex((item) => item.idColaboracao === colaboracao.idColaboracao);
      const equipe = [...atual.equipe];
      if (indice === -1) equipe.push(colaboracao);
      else equipe[indice] = colaboracao;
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
          aoAdicionar={(colaboracao) => registrar(colaboracao, 'Colaborador adicionado.')} />
        <p className="colaboradores-confirmacao" role="status">{confirmacao}</p>
        {estado.equipe.length ? (
          <ul className="colaboradores-lista" role="list">
            {estado.equipe.map((colaboracao) => (
              <ColaboradorLinha key={colaboracao.idColaboracao} colaboracao={colaboracao}
                ehDono={colaboracao.idUsuario === idDono}
                aoAtualizar={(salva) => registrar(salva, 'Papel atualizado.')} aoRemover={retirar} />
            ))}
          </ul>
        ) : <p role="status">Nenhum colaborador nesta obra.</p>}
      </>}
    </section>
  );
}
