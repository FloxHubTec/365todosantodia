import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Abas } from './Abas';
import { Botao } from './Botao';
import { Interruptor } from './Escolhas';
import { Campo } from './Campo';
import { Paginacao } from './Paginacao';
import { Dialogo } from './Sobreposicao';

describe('Botao', () => {
  it('em carregamento fica ocupado, desabilitado e com texto próprio', async () => {
    const aoClicar = vi.fn();
    render(
      <Botao carregando textoCarregando="Salvando..." onClick={aoClicar}>
        Salvar
      </Botao>,
    );
    const botao = screen.getByRole('button', { name: /Salvando/ });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(botao);
    expect(aoClicar).not.toHaveBeenCalled();
  });
});

describe('Campo', () => {
  it('liga rótulo, ajuda e erro ao controle', () => {
    render(<Campo rotulo="E-mail" ajuda="Usado para entrar." erro="Informe um e-mail válido." />);
    const campo = screen.getByLabelText('E-mail');
    expect(campo).toHaveAccessibleDescription(/Usado para entrar\..*Informe um e-mail válido\./);
    expect(campo).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('Interruptor', () => {
  it('anuncia o estado e mostra Ligado ou Desligado em texto', async () => {
    function Teste() {
      const [ligado, setLigado] = useState(false);
      return <Interruptor rotulo="Lembretes" ligado={ligado} aoMudar={setLigado} />;
    }
    render(<Teste />);
    const chave = screen.getByRole('switch', { name: /Lembretes/ });
    expect(chave).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Desligado')).toBeInTheDocument();
    await userEvent.click(chave);
    expect(chave).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Ligado')).toBeInTheDocument();
  });
});

describe('Abas', () => {
  it('navega pelas setas, Home e End', async () => {
    render(
      <Abas
        rotulo="Exemplo"
        abas={[
          { id: 'a', titulo: 'Primeira', conteudo: 'conteúdo A' },
          { id: 'b', titulo: 'Segunda', conteudo: 'conteúdo B' },
          { id: 'c', titulo: 'Terceira', conteudo: 'conteúdo C' },
        ]}
      />,
    );
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('tab', { name: 'Primeira' }));
    await usuario.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('conteúdo B');
    await usuario.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Terceira' })).toHaveFocus();
    await usuario.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveFocus();
    await usuario.keyboard('{ArrowLeft}{Home}');
    expect(screen.getByRole('tab', { name: 'Primeira' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Paginacao', () => {
  it('mostra o intervalo e desabilita os limites', async () => {
    const aoMudar = vi.fn();
    render(<Paginacao pagina={1} tamanho={10} total={24} aoMudar={aoMudar} />);
    expect(screen.getByText(/Mostrando 1 a 10 de 24/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Anterior/ })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /Próxima/ }));
    expect(aoMudar).toHaveBeenCalledWith(2);
  });
});

describe('Dialogo', () => {
  it('abre com título acessível e devolve o foco ao fechar', async () => {
    function Teste() {
      const [aberto, setAberto] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setAberto(true)}>
            Abrir
          </button>
          <Dialogo aberto={aberto} aoFechar={() => setAberto(false)} titulo="Confirmar escolha">
            <p>Conteúdo</p>
          </Dialogo>
        </>
      );
    }
    render(<Teste />);
    const abrir = screen.getByRole('button', { name: 'Abrir' });
    await userEvent.click(abrir);
    const dialogo = screen.getByRole('dialog', { name: 'Confirmar escolha' });
    expect(dialogo).toHaveAttribute('open');
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(dialogo).not.toHaveAttribute('open');
    expect(abrir).toHaveFocus();
  });
});
