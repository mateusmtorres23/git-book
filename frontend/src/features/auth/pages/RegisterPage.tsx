import { useRef, useState } from 'react';
import type { FormEvent, MouseEventHandler } from 'react';
import { cadastrar } from '../auth.api';
import type { DadosCadastro } from '../auth.api';

type CampoCadastro = keyof DadosCadastro;
type ErrosCadastro = Partial<Record<CampoCadastro, string>>;

function validarCadastro(dados: DadosCadastro, formatoEmailInvalido: boolean): ErrosCadastro {
  const erros: ErrosCadastro = {};

  if (!dados.nomeUsuario.trim()) {
    erros.nomeUsuario = 'Informe seu nome.';
  } else if (dados.nomeUsuario.length > 100) {
    erros.nomeUsuario = 'O nome deve ter até 100 caracteres.';
  }

  if (!dados.email.trim()) {
    erros.email = 'Informe seu e-mail.';
  } else if (dados.email.length > 100) {
    erros.email = 'O e-mail deve ter até 100 caracteres.';
  } else if (formatoEmailInvalido) {
    erros.email = 'Informe um e-mail válido.';
  }

  if (!dados.senha.trim()) {
    erros.senha = 'Informe sua senha.';
  } else if (dados.senha.length < 8) {
    erros.senha = 'A senha deve ter pelo menos oito caracteres.';
  } else if (new TextEncoder().encode(dados.senha).length > 72) {
    erros.senha = 'A senha deve ter até 72 bytes em UTF-8.';
  }

  return erros;
}

const campos = [
  { nome: 'nomeUsuario', rotulo: 'Nome', tipo: 'text', autocomplete: 'name', placeholder: 'Seu nome completo' },
  { nome: 'email', rotulo: 'E-mail', tipo: 'email', autocomplete: 'email', placeholder: 'voce@exemplo.com' },
  { nome: 'senha', rotulo: 'Senha', tipo: 'password', autocomplete: 'new-password', placeholder: 'Mínimo de 8 caracteres' },
] as const;

type RegisterPageProps = {
  aoCadastrar: (email: string) => void;
  aoAbrirLogin: MouseEventHandler<HTMLAnchorElement>;
};

export function RegisterPage({ aoCadastrar, aoAbrirLogin }: RegisterPageProps) {
  const [erros, definirErros] = useState<ErrosCadastro>({});
  const [mensagens, definirMensagens] = useState<string[]>([]);
  const [enviando, definirEnviando] = useState(false);
  const [mostrarSenha, definirMostrarSenha] = useState(false);
  const envioEmAndamento = useRef(false);

  async function enviarCadastro(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (envioEmAndamento.current) return;

    const formulario = evento.currentTarget;
    const nome = formulario.querySelector<HTMLInputElement>('#cadastro-nomeUsuario')!;
    const email = formulario.querySelector<HTMLInputElement>('#cadastro-email')!;
    const senha = formulario.querySelector<HTMLInputElement>('#cadastro-senha')!;
    const dados = { nomeUsuario: nome.value, email: email.value, senha: senha.value };
    const errosLocais = validarCadastro(dados, email.validity.typeMismatch);
    definirErros(errosLocais);
    definirMensagens([]);

    const primeiroInvalido = campos.find(({ nome }) => errosLocais[nome]);
    if (primeiroInvalido) {
      formulario.querySelector<HTMLInputElement>(`#cadastro-${primeiroInvalido.nome}`)?.focus();
      return;
    }

    envioEmAndamento.current = true;
    definirEnviando(true);
    try {
      const resultado = await cadastrar(dados);
      switch (resultado.tipo) {
        case 'criado':
          senha.value = '';
          aoCadastrar(dados.email);
          break;
        case 'emailDuplicado':
          definirErros({ email: resultado.mensagem });
          email.focus();
          break;
        case 'dadosInvalidos':
          definirMensagens(resultado.mensagens);
          break;
        case 'falhaComunicacao':
          definirMensagens([resultado.mensagem]);
          break;
      }
    } finally {
      envioEmAndamento.current = false;
      definirEnviando(false);
    }
  }

  return (
    <form className="auth-form-body" onSubmit={enviarCadastro} noValidate>
      {campos.map(({ nome, rotulo, tipo, autocomplete, placeholder }) => {
        const campoSenha = nome === 'senha';
        const tipoAtual = campoSenha && mostrarSenha ? 'text' : tipo;

        return (
          <div className="auth-input-group" key={nome}>
            <label className="auth-input-label" htmlFor={`cadastro-${nome}`}>{rotulo}</label>
            <div className="auth-input-wrap">
              <input
                id={`cadastro-${nome}`}
                name={nome}
                type={tipoAtual}
                className={campoSenha ? 'auth-input auth-input-password' : 'auth-input'}
                autoComplete={autocomplete}
                placeholder={placeholder}
                required
                readOnly={enviando}
                aria-invalid={Boolean(erros[nome])}
                aria-describedby={erros[nome] ? `cadastro-${nome}-erro` : undefined}
                onChange={() => definirErros((atuais) => ({ ...atuais, [nome]: undefined }))}
              />
              {campoSenha && (
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-pressed={mostrarSenha}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => definirMostrarSenha((atual) => !atual)}
                >
                  {mostrarSenha ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M3 3L21 21M10.58 10.58A2 2 0 0 0 13.42 13.42M9.88 5.09A9.77 9.77 0 0 1 12 4.8C16.8 4.8 20.5 8.2 21.8 12A12.2 12.2 0 0 1 18.6 16.4M6.6 6.6C4.4 8 2.9 10 2.2 12C3.5 15.8 7.2 19.2 12 19.2C13.6 19.2 15.1 18.8 16.4 18.1"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M2.2 12C3.5 8.2 7.2 4.8 12 4.8C16.8 4.8 20.5 8.2 21.8 12C20.5 15.8 16.8 19.2 12 19.2C7.2 19.2 3.5 15.8 2.2 12Z"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="12" cy="12" r="2.75" stroke="currentColor" strokeWidth="1.75" />
                    </svg>
                  )}
                </button>
              )}
            </div>
            {erros[nome] && (
              <p className="auth-field-error" id={`cadastro-${nome}-erro`} role="alert">
                {erros[nome]}
              </p>
            )}
          </div>
        );
      })}

      {mensagens.length > 0 && (
        <ul className="auth-alert-list" role="alert">
          {mensagens.map((mensagem, indice) => <li key={indice}>{mensagem}</li>)}
        </ul>
      )}

      <button type="submit" className="auth-submit-btn" disabled={enviando}>
        {enviando ? 'Criando conta…' : 'Criar conta'}
      </button>

      <p className="auth-alt-row">
        Já tem uma conta?{' '}
        <a href="/login" onClick={aoAbrirLogin}>Entrar</a>
      </p>
    </form>
  );
}
