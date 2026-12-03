import { useEffect, useState } from 'react';
import type { MouseEventHandler } from 'react';
import { ErroApi } from '../../api/apiAutenticada';
import { caminhoObra } from '../../app/rotas';
import { useAuth } from '../auth/AuthProvider';
import { filtrarObras } from './filtrarObras';
import { listarObras } from './obras.api';
import type { Obra } from './obras.api';
import './catalogo.css';

type AbrirObra = { aoAbrirObra: MouseEventHandler<HTMLAnchorElement> };
type Catalogo =
  | { tipo: 'carregando' }
  | { tipo: 'pronto'; obras: Obra[] }
  | { tipo: 'erro'; mensagem: string };

function ListaObras({ obras, aoAbrirObra }: AbrirObra & { obras: Obra[] }) {
  const [busca, definirBusca] = useState('');
  if (!obras.length) return <p role="status">Você ainda não tem obras.</p>;

  const filtradas = filtrarObras(obras, busca);
  return (
    <>
      <label className="catalogo-busca">
        Buscar por título
        <input type="search" value={busca} onChange={(evento) => definirBusca(evento.target.value)} />
      </label>
      <p className="catalogo-resultado" role="status">{filtradas.length === 0 && 'Nenhuma obra encontrada.'}</p>
      {filtradas.length > 0 && (
        <ul className="catalogo-lista" role="list">
          {filtradas.map((obra) => (
            <li key={obra.idLivro}>
              <h3><a href={caminhoObra(obra.idLivro)} onClick={aoAbrirObra}>{obra.nomeLivro}</a></h3>
              {obra.versao && <span className="badge badge-info">v{obra.versao}</span>}
              {obra.descricao?.trim() && <p>{obra.descricao}</p>}
              <div className="actions-row">
                <a href={caminhoObra(obra.idLivro, 'editor')} onClick={aoAbrirObra}>Editor</a>
                <a href={caminhoObra(obra.idLivro, 'historico')} onClick={aoAbrirObra}>Histórico</a>
                <a href={caminhoObra(obra.idLivro, 'prazos')} onClick={aoAbrirObra}>Prazos</a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function CatalogoObras({ aoAbrirObra }: AbrirObra) {
  const { api } = useAuth();
  const [catalogo, definirCatalogo] = useState<Catalogo>({ tipo: 'carregando' });
  const [tentativa, definirTentativa] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;
    void listarObras(api, signal).then((obras) => {
      if (!signal.aborted) definirCatalogo({ tipo: 'pronto', obras });
    }, (erro: unknown) => {
      if (signal.aborted) return;
      const mensagem = erro instanceof ErroApi ? erro.message : 'Não foi possível carregar as obras.';
      definirCatalogo({ tipo: 'erro', mensagem });
    });
    return () => controlador.abort();
  }, [api, tentativa]);

  function tentarNovamente() {
    definirCatalogo({ tipo: 'carregando' });
    definirTentativa((anterior) => anterior + 1);
  }

  return (
    <section aria-labelledby="minhas-obras">
      <h2 id="minhas-obras">Minhas obras</h2>
      {catalogo.tipo === 'carregando' && <p role="status">Carregando obras…</p>}
      {catalogo.tipo === 'erro' && (
        <>
          <p role="alert">{catalogo.mensagem}</p>
          <button type="button" onClick={tentarNovamente}>Tentar novamente</button>
        </>
      )}
      {catalogo.tipo === 'pronto' && <ListaObras obras={catalogo.obras} aoAbrirObra={aoAbrirObra} />}
    </section>
  );
}
