import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ConexaoContexto } from '@/tests/auxiliares';
import { ProvedorConexao, useConexao } from './ConexaoContext';
import { ProvedorPreferencias, usePreferencias } from './PreferenciasContext';

function Controles() {
  const { preferencias, atualizar, restaurarPadrao } = usePreferencias();
  return (
    <>
      <p>tamanho: {preferencias.tamanhoTexto}</p>
      <button type="button" onClick={() => atualizar({ tamanhoTexto: 'extra' })}>extra</button>
      <button type="button" onClick={() => atualizar({ contrasteAmpliado: true, reduzirAnimacoes: true })}>acessivel</button>
      <button type="button" onClick={restaurarPadrao}>padrao</button>
    </>
  );
}

describe('preferências de visualização', () => {
  it('aplica atributos em <html>, persiste e restaura o padrão', async () => {
    const usuario = userEvent.setup();
    const { unmount } = render(
      <ProvedorPreferencias>
        <Controles />
      </ProvedorPreferencias>,
    );
    const html = document.documentElement;
    expect(html.dataset.texto).toBe('normal');

    await usuario.click(screen.getByRole('button', { name: 'extra' }));
    await usuario.click(screen.getByRole('button', { name: 'acessivel' }));
    expect(html.dataset.texto).toBe('extra');
    expect(html.dataset.contraste).toBe('ampliado');
    expect(html.dataset.movimento).toBe('reduzido');

    // Nova visita: a escolha continua.
    unmount();
    render(
      <ProvedorPreferencias>
        <Controles />
      </ProvedorPreferencias>,
    );
    expect(screen.getByText('tamanho: extra')).toBeInTheDocument();
    expect(html.dataset.contraste).toBe('ampliado');

    await usuario.click(screen.getByRole('button', { name: 'padrao' }));
    expect(html.dataset.texto).toBe('normal');
    expect(html.dataset.contraste).toBe('padrao');
  });
});

function EstadoConexao() {
  const { estado, simularOffline } = useConexao();
  return (
    <>
      <p>estado: {estado}</p>
      <button type="button" onClick={() => simularOffline(true)}>simular</button>
    </>
  );
}

describe('conectividade', () => {
  it('acompanha os eventos online e offline do navegador e a simulação', async () => {
    render(
      <ProvedorConexao>
        <EstadoConexao />
      </ProvedorConexao>,
    );
    expect(screen.getByText('estado: online')).toBeInTheDocument();

    act(() => ConexaoContexto.ficarOffline());
    expect(screen.getByText('estado: offline')).toBeInTheDocument();

    act(() => ConexaoContexto.ficarOnline());
    expect(screen.getByText('estado: online')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'simular' }));
    expect(screen.getByText('estado: offline')).toBeInTheDocument();
  });
});
