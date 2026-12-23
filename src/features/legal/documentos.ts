/**
 * Termos de uso e política de privacidade oficiais, publicados com autorização da responsável
 * em 23/12/2026. O mesmo texto está na página de vendas (termos.html e privacidade.html):
 * uma mudança aqui precisa ser feita lá também, com nova versão e data.
 * Não citar fornecedores pelo nome (decisão da responsável), só o tipo de empresa.
 */
export interface DocumentoLegal {
  titulo: string;
  versao: string;
  introducao: string;
  /** Cada bloco é um parágrafo ou, quando é uma lista de textos, uma lista de itens. Aceita **negrito** e [texto](link). */
  secoes: Array<{ titulo: string; blocos: Array<string | string[]> }>;
}

export type TipoDocumento = 'termos' | 'privacidade';

/** Versão gravada junto com o aceite no cadastro. */
export const VERSAO_DOCUMENTOS = '2';
export const DATA_DOCUMENTOS = '23 de dezembro de 2026';

export const DOCUMENTOS: Record<TipoDocumento, DocumentoLegal> = {
  termos: {
    titulo: 'Termos de uso',
    versao: VERSAO_DOCUMENTOS,
    introducao: 'Estes termos explicam as regras para comprar e usar o 365 Todo Santo Dia. Leia com calma antes de concluir a compra. Ao comprar ou usar o aplicativo, você concorda com eles.',
    secoes: [
      {
        titulo: 'Em resumo',
        blocos: [
          [
            'Você tem 7 dias para desistir e receber 100% do valor de volta.',
            'A cobrança todo mês só existe no plano Mensal e se você escolher. Dá para cancelar quando quiser.',
            'O acesso é pessoal e chega pelo e-mail que você informar.',
            'O 365 não substitui acompanhamento profissional.',
          ],
        ],
      },
      {
        titulo: '1. Quem somos',
        blocos: [
          'O 365 Todo Santo Dia é oferecido por:',
          '**Stella Domus Clínica Integrada de Saúde Ltda**, CNPJ 65.119.413/0001-35, Rua João David de Souza, 157, Centro, Santa Maria do Cambucá, PE, CEP 55765-000.',
          'Os conteúdos são de autoria do Padre Alex. O desenvolvimento e a gestão da tecnologia são da FloxHub Tecnologia Ltda, CNPJ 61.277.415/0001-00. Para falar com a gente, escreva para [contato@365todosantodia.com.br](mailto:contato@365todosantodia.com.br).',
        ],
      },
      {
        titulo: '2. O que é o 365',
        blocos: [
          'É um aplicativo de cuidado espiritual e emocional, com áudios, orações, Evangelho, jornadas, diário, planner, materiais e encontros ao vivo. Ele abre no navegador do celular ou do computador e pode ser instalado na tela inicial. Você precisa de um aparelho com navegador atualizado e de internet para comprar, entrar e baixar conteúdos.',
        ],
      },
      {
        titulo: '3. Quem pode comprar',
        blocos: [
          'A compra é para maiores de 18 anos. Menores de idade só podem usar o aplicativo com autorização e acompanhamento da mãe, do pai ou do responsável legal, que faz a compra em nome próprio.',
        ],
      },
      {
        titulo: '4. Planos e preços',
        blocos: [
          [
            '**Mensal:** acesso por 1 mês.',
            '**Trimestral:** acesso por 3 meses.',
            '**Anual:** acesso por 12 meses.',
          ],
          'O preço, as parcelas e o que cada plano inclui aparecem na página de vendas. Vale o valor mostrado na tela no momento em que você confirma a compra. Ofertas com cupom ou número limitado de vagas valem enquanto houver vagas. Uma mudança futura de preço não altera a compra que você já fez.',
          'O prazo do plano começa quando o pagamento é confirmado.',
        ],
      },
      {
        titulo: '5. Pagamento e liberação do acesso',
        blocos: [
          'O pagamento é feito por Pix ou cartão e processado por uma plataforma de pagamento. Os dados do cartão são digitados na página segura dessa plataforma, e nós não temos acesso ao número completo nem ao código de segurança.',
          'Depois que o pagamento é confirmado, enviamos um e-mail para você criar a sua senha e entrar. Isso costuma levar poucos minutos. Confira se o e-mail está certo antes de pagar. Se a mensagem não chegar, olhe a caixa de spam e escreva para [contato@365todosantodia.com.br](mailto:contato@365todosantodia.com.br).',
        ],
      },
      {
        titulo: '6. Renovação',
        blocos: [
          'Os planos Trimestral e Anual não renovam sozinhos. No plano Mensal, você escolhe ao comprar: pagar só um mês, que não renova sozinho, ou autorizar a cobrança todo mês, no Pix automático ou no cartão. Na cobrança todo mês, o valor contratado é cobrado uma vez por mês, na data do seu vencimento, até você cancelar. Você cancela quando quiser no aplicativo, em Perfil, Minha assinatura, Gerenciar renovação. O Pix automático também pode ser cancelado no aplicativo do seu banco. Depois de cancelar, não há novas cobranças e o acesso continua até o fim do período já pago. Parcelar o plano no cartão não é renovação.',
        ],
      },
      {
        titulo: '7. Garantia de 7 dias e devolução',
        blocos: [
          'Você pode desistir da compra em até 7 dias corridos, contados do dia em que o acesso for liberado, sem precisar explicar o motivo. Devolvemos 100% do valor pago. Essa garantia respeita o direito de arrependimento do artigo 49 do Código de Defesa do Consumidor.',
          'Para pedir, escreva para [contato@365todosantodia.com.br](mailto:contato@365todosantodia.com.br) com o e-mail usado na compra, ou abra no aplicativo Perfil, Meus pagamentos, Pedir reembolso. A devolução é feita pelo mesmo meio de pagamento. No cartão, o prazo para o valor aparecer na fatura depende do banco emissor. Com a devolução, o acesso é encerrado.',
        ],
      },
      {
        titulo: '8. Cancelamento depois dos 7 dias',
        blocos: [
          'Você pode cancelar quando quiser. O acesso continua até o fim do período pago e não há novas cobranças além das parcelas da compra já feita. Os planos Trimestral e Anual são contratados pelo período inteiro, por isso o cancelamento depois dos 7 dias não gera devolução do tempo restante, salvo nos casos previstos em lei ou quando a falha for nossa.',
        ],
      },
      {
        titulo: '9. Encontros, sessão individual e retiro',
        blocos: [
          'Os encontros ao vivo têm data e horário avisados pelo aplicativo ou pelo grupo. Se for preciso remarcar, avisamos assim que possível. As gravações ficam disponíveis durante o seu plano. A sessão individual de direção espiritual e o Retiro Quaresmal 2027 fazem parte do plano Anual, e as orientações de agendamento e participação são enviadas depois da compra.',
        ],
      },
      {
        titulo: '10. Sua conta',
        blocos: [
          'A conta é individual. Guarde bem a sua senha, mantenha seus dados corretos e avise a gente se desconfiar que outra pessoa entrou na sua conta.',
        ],
      },
      {
        titulo: '11. Direitos autorais e uso permitido',
        blocos: [
          'Áudios, textos, e-books, vídeos, imagens e marca são protegidos por lei. Você pode usar tudo para o seu cuidado pessoal, durante o prazo do plano. Não é permitido:',
          [
            'copiar, vender, publicar ou distribuir os conteúdos;',
            'emprestar ou dividir a senha;',
            'gravar ou divulgar os encontros sem autorização;',
            'copiar o aplicativo ou tentar burlar a sua segurança.',
          ],
          'O que você escreve no diário continua sendo seu.',
        ],
      },
      {
        titulo: '12. Grupo do WhatsApp',
        blocos: [
          'A participação no grupo é opcional. Nele, seu nome e seu número ficam visíveis para os outros participantes, conforme as regras do WhatsApp. Pedimos respeito, sigilo sobre o que as pessoas partilham e nenhuma propaganda. Quem ofender ou expuser alguém pode ser retirado do grupo.',
        ],
      },
      {
        titulo: '13. Cuidado com a sua saúde',
        blocos: [
          'O 365 é um caminho de cuidado espiritual e emocional. Ele não é atendimento médico ou psicológico, não faz diagnóstico e não substitui acompanhamento profissional. Também não prometemos resultados, porque cada caminhada é diferente. Em sofrimento intenso, ligue para o CVV, no 188, que atende de graça, 24 horas. Em emergência, ligue 192.',
        ],
      },
      {
        titulo: '14. Funcionamento e mudanças no aplicativo',
        blocos: [
          'Trabalhamos para manter o aplicativo sempre no ar, mas podem acontecer pausas para manutenção ou falhas de internet e de fornecedores. Podemos melhorar ou trocar conteúdos e recursos, sem retirar o que é essencial no plano que você comprou. Se uma falha nossa impedir o uso, vamos corrigir, compensar o tempo perdido ou devolver o valor correspondente, como prevê a lei.',
        ],
      },
      {
        titulo: '15. Suspensão do acesso',
        blocos: [
          'Podemos suspender ou encerrar a conta em caso de fraude, pagamento contestado de forma indevida ou descumprimento grave destes termos. Sempre que possível, avisamos antes e ouvimos você.',
        ],
      },
      {
        titulo: '16. Seus dados',
        blocos: [
          'O uso dos seus dados pessoais está explicado na Política de privacidade.',
        ],
      },
      {
        titulo: '17. Mudanças nestes termos',
        blocos: [
          'Se estes termos mudarem, publicamos a nova versão nesta página, com a data. Mudanças importantes são avisadas por e-mail ou no aplicativo. Elas não diminuem direitos de uma compra já feita.',
        ],
      },
      {
        titulo: '18. Lei e solução de problemas',
        blocos: [
          'Estes termos seguem as leis do Brasil. Se algo não estiver bem, fale primeiro com a gente em [contato@365todosantodia.com.br](mailto:contato@365todosantodia.com.br). Se não resolvermos, você pode procurar o Procon, o site [consumidor.gov.br](https://www.consumidor.gov.br) ou a Justiça, na cidade onde você mora.',
        ],
      },
    ],
  },
  privacidade: {
    titulo: 'Política de privacidade',
    versao: VERSAO_DOCUMENTOS,
    introducao: 'Esta política explica quais dados pessoais usamos, para quê, com quem são compartilhados e quais são os seus direitos. Ela vale para a página de vendas e para o aplicativo 365 Todo Santo Dia, e segue a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).',
    secoes: [
      {
        titulo: 'Em resumo',
        blocos: [
          [
            'Não vendemos os seus dados.',
            'O número do seu cartão fica com a plataforma de pagamento, nunca com a gente.',
            'A equipe não lê o seu diário nem os registros de como você se sente.',
            'Você pode pedir cópia, correção ou exclusão dos seus dados.',
          ],
        ],
      },
      {
        titulo: '1. Quem é responsável pelos seus dados',
        blocos: [
          '**Stella Domus Clínica Integrada de Saúde Ltda**, CNPJ 65.119.413/0001-35, Rua João David de Souza, 157, Centro, Santa Maria do Cambucá, PE, CEP 55765-000.',
          'O canal para qualquer assunto sobre dados pessoais é [contato@365todosantodia.com.br](mailto:contato@365todosantodia.com.br).',
        ],
      },
      {
        titulo: '2. Quais dados usamos',
        blocos: [
          '**Na compra**',
          [
            'Nome, e-mail, plano escolhido, forma de pagamento, valor e cupom.',
            'CPF, quando o pagamento é por Pix.',
            'No cartão, a plataforma de pagamento pede na página dela os dados do cartão, CPF, telefone e endereço.',
            'Situação do pagamento, para liberar o acesso.',
          ],
          '**No aplicativo**',
          [
            'Dados da conta: nome, e-mail, celular, foto, se você quiser colocar, e senha, que fica guardada de forma codificada.',
            'Uso: conteúdos ouvidos, progresso, favoritos, preferências e assinatura.',
            'O que você decide registrar: diário, como se sente, planner, metas e anotações.',
            'Pedidos de ajuda que você envia.',
          ],
          '**Coletados pela navegação**',
          [
            'Endereço de internet (IP), tipo de aparelho e navegador, data e hora de acesso, usados para funcionamento e segurança.',
            'Na página de vendas, dados de visita e de compra coletados por uma ferramenta de anúncios, explicados no item 6.',
          ],
        ],
      },
      {
        titulo: '3. Para que usamos e por que podemos usar',
        blocos: [
          [
            '**Vender, receber e entregar o acesso:** para cumprir o contrato com você.',
            '**Mostrar o conteúdo e guardar o seu progresso:** para cumprir o contrato com você.',
            '**Enviar e-mails sobre compra, senha e assinatura:** para cumprir o contrato com você.',
            '**Guardar registros de pagamento:** para cumprir obrigações fiscais e legais.',
            '**Evitar fraude e proteger o sistema:** por legítimo interesse e para a segurança de quem compra.',
            '**Medir o resultado dos anúncios:** por legítimo interesse em divulgar o 365. Você pode se opor, como mostra o item 6.',
            '**Enviar novidades e ofertas:** só com a sua autorização, que pode ser retirada a qualquer momento.',
          ],
        ],
      },
      {
        titulo: '4. Diário, sentimentos e fé',
        blocos: [
          'O que você escreve no diário e registra sobre como se sente pode revelar informações sobre a sua saúde e a sua fé. A lei chama isso de dado pessoal sensível, e ele merece mais cuidado. Só guardamos esses registros porque você escolhe escrevê-los, e apenas para mostrá-los de volta a você.',
          'Eles ficam ligados à sua conta, com regras no banco de dados que só permitem a leitura por você. Não aparecem para a administração do aplicativo e não são usados em relatórios nem em anúncios. Você pode apagar os seus registros no próprio aplicativo.',
        ],
      },
      {
        titulo: '5. Com quem compartilhamos',
        blocos: [
          'Compartilhamos só o necessário, com empresas que nos ajudam a fazer o 365 funcionar:',
          [
            'plataforma de pagamento;',
            'FloxHub Tecnologia, que desenvolve e mantém o aplicativo;',
            'empresa de banco de dados;',
            'empresa que hospeda a página, o aplicativo e o servidor;',
            'empresa que envia os e-mails;',
            'empresa de anúncios;',
            'empresa de buscador;',
            'WhatsApp, se você entrar no grupo. Seu nome e seu número ficam visíveis para os participantes, e valem as regras do próprio WhatsApp.',
          ],
          'Também podemos entregar dados a autoridades quando a lei ou uma ordem judicial exigir. Não vendemos nem alugamos dados pessoais.',
        ],
      },
      {
        titulo: '6. Cookies e anúncios',
        blocos: [
          'A página de vendas usa uma ferramenta de uma empresa de anúncios. Ela usa cookies e informa a essa empresa que alguém visitou a página, começou uma compra ou comprou, com o plano e o valor. Isso serve para saber quais anúncios funcionam e para mostrar anúncios a quem pode ter interesse. Não enviamos por essa ferramenta o seu nome, CPF, e-mail ou o que você escreve no aplicativo.',
          'Se não quiser, você pode bloquear cookies no seu navegador ou ajustar as preferências de anúncios nas suas redes sociais. A compra continua funcionando.',
          'A página e o aplicativo também guardam no seu aparelho informações necessárias, como o pedido em andamento, a sua sessão e os conteúdos baixados.',
        ],
      },
      {
        titulo: '7. Dados fora do Brasil',
        blocos: [
          'Alguns desses fornecedores guardam ou processam dados em outros países, principalmente nos Estados Unidos. Isso é necessário para entregar o serviço que você contratou, e fazemos essa transferência dentro das regras da LGPD.',
        ],
      },
      {
        titulo: '8. Por quanto tempo guardamos',
        blocos: [
          [
            '**Conta e cadastro:** enquanto a conta existir e por até 30 dias depois da exclusão.',
            '**Diário, sentimentos e planner:** enquanto a conta existir ou até você apagar.',
            '**Pagamentos:** 5 anos, por causa das obrigações fiscais.',
            '**Pedidos de ajuda:** 2 anos depois de encerrados.',
            '**Registros de segurança:** 5 anos.',
          ],
          'Podemos guardar algo por mais tempo quando a lei exigir ou para defesa em processo.',
        ],
      },
      {
        titulo: '9. Seus direitos',
        blocos: [
          'Você pode, sem pagar nada:',
          [
            'confirmar se usamos os seus dados e pedir uma cópia;',
            'corrigir dados incompletos ou errados;',
            'pedir a exclusão ou o bloqueio de dados desnecessários;',
            'pedir a transferência dos dados para outro serviço;',
            'saber com quem compartilhamos;',
            'retirar uma autorização que tenha dado e se opor a um uso;',
            'pedir a exclusão da conta.',
          ],
          'Escreva para [contato@365todosantodia.com.br](mailto:contato@365todosantodia.com.br), de preferência com o e-mail da sua conta. Podemos pedir uma confirmação de identidade, para proteger você. Alguns dados, como os de pagamento, precisam ser guardados pelo prazo da lei mesmo depois da exclusão. Se não ficar satisfeito com a resposta, você também pode procurar a Autoridade Nacional de Proteção de Dados (ANPD), em [gov.br/anpd](https://www.gov.br/anpd).',
        ],
      },
      {
        titulo: '10. Como protegemos',
        blocos: [
          'Usamos conexão segura, senhas codificadas, acesso limitado por função e registro das ações administrativas. Nenhum sistema é totalmente livre de riscos. Se acontecer um incidente que possa trazer risco ou dano importante a você, avisaremos você e a ANPD, como a lei determina.',
        ],
      },
      {
        titulo: '11. Crianças e adolescentes',
        blocos: [
          'O 365 é voltado para adultos e a compra é para maiores de 18 anos. Se soubermos que uma criança ou um adolescente criou conta sem autorização do responsável, vamos excluir os dados. Se você é responsável e percebeu isso, escreva para a gente.',
        ],
      },
      {
        titulo: '12. Mudanças nesta política',
        blocos: [
          'Se esta política mudar, publicamos a nova versão nesta página, com a data. Mudanças importantes são avisadas por e-mail ou no aplicativo.',
          'Veja também os Termos de uso.',
        ],
      },
    ],
  },
};
