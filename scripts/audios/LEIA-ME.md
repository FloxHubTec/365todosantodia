# Produção dos áudios

Recebe os roteiros aprovados, gera a narração na ElevenLabs com a voz autorizada do Padre Alex, aplica a trilha, padroniza o volume, envia o arquivo ao armazenamento protegido e cadastra o conteúdo como **rascunho**. A equipe ouve e publica pelo painel.

## Segredos

Nunca no código nem no Git. Defina no terminal ou num `.env` local (ignorado):

| Variável | Para quê |
|---|---|
| `ELEVENLABS_API_KEY` | Chave da API (crie uma chave restrita a Text to Speech e leitura de assinatura) |
| `ELEVENLABS_VOZ_ID` | ID da voz clonada do Padre Alex |
| `AUDIOS_TRILHA` | Caminho do arquivo da trilha instrumental, sem voz, com licença comercial |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Projeto Supabase (as mesmas do app) |
| `SERVIDOR_URL` | Endereço do servidor Next.js |
| `AUDIOS_AUTOR_ID` | ID do autor (Padre Alex) gravado em cada conteúdo |
| `EDITOR_EMAIL`, `EDITOR_SENHA` | Conta da equipe com permissão em Mídias e Conteúdos |

## Passos

```bash
R=/caminho/dos/roteiros
# 1. Quanto custa, o que já foi gerado e o saldo (não gasta crédito)
node scripts/audios/produzir-audios.mjs estimar $R/*.md
# 2. Teste sem ElevenLabs (tom simulado no lugar da voz)
node scripts/audios/produzir-audios.mjs gerar $R/*.md --ids FM-01 --simular
# 3. Amostra única, depois de aprovar o roteiro
node scripts/audios/produzir-audios.mjs gerar $R/*.md --ids FM-01 --confirmar
# 4. Produção, só depois de aprovar a amostra
node scripts/audios/produzir-audios.mjs gerar $R/*.md --confirmar
# 5. Envio e cadastro como rascunho
node scripts/audios/produzir-audios.mjs publicar $R/*.md
```

## Garantias

- Sem `--confirmar`, nada é enviado à ElevenLabs.
- Cada narração tem uma impressão digital (texto, voz, modelo e ajustes). Se já existe, é reaproveitada: rodar de novo não gasta crédito. Só um roteiro alterado é gerado outra vez.
- O cadastro usa identificadores estáveis por roteiro: publicar de novo atualiza o mesmo item, sem duplicar.
- Tudo passa pelas rotas do servidor (`/api/midias/upload` e `/api/escrita`), que conferem a permissão e registram na auditoria.

## Padrão do áudio

Modelo `eleven_multilingual_v2`, voz estável e um pouco mais lenta (velocidade 0,92). Pausas do roteiro: `[pausa]` 1,5 s e `[pausa longa]` 3 s. Trilha entra 3 s antes da voz e sai 4 s depois, a -24 dB, abaixando sozinha durante a fala. Volume final em -16 LUFS, pico -1,5 dBTP, MP3 128 kbps.

Arquivos gerados em `producao-audios/` (fora do Git): `narracao/`, `final/` e `manifesto.json`. Guarde essa pasta: é ela que evita gerar de novo.

Testes: `node --test scripts/audios/roteiros.test.mjs`.
