export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      aceites_termos: {
        Row: {
          aceito_em: string
          documento: string
          id: string
          usuario_id: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          documento: string
          id?: string
          usuario_id: string
          versao: string
        }
        Update: {
          aceito_em?: string
          documento?: string
          id?: string
          usuario_id?: string
          versao?: string
        }
        Relationships: [
          {
            foreignKeyName: "aceites_termos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      administrador_funcoes: {
        Row: {
          administrador_id: string
          funcao_id: string
        }
        ComputedFields: never
        Insert: {
          administrador_id: string
          funcao_id: string
        }
        Update: {
          administrador_id?: string
          funcao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "administrador_funcoes_administrador_id_fkey"
            columns: ["administrador_id"]
            isOneToOne: false
            referencedRelation: "administradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrador_funcoes_funcao_id_fkey"
            columns: ["funcao_id"]
            isOneToOne: false
            referencedRelation: "funcoes"
            referencedColumns: ["id"]
          },
        ]
      }
      administrador_permissoes: {
        Row: {
          administrador_id: string
          criado_em: string
          motivo: string | null
          permissao_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          administrador_id: string
          criado_em?: string
          motivo?: string | null
          permissao_id: string
          tipo: string
        }
        Update: {
          administrador_id?: string
          criado_em?: string
          motivo?: string | null
          permissao_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "administrador_permissoes_administrador_id_fkey"
            columns: ["administrador_id"]
            isOneToOne: false
            referencedRelation: "administradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administrador_permissoes_permissao_id_fkey"
            columns: ["permissao_id"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["id"]
          },
        ]
      }
      administradores: {
        Row: {
          atualizado_em: string
          criado_em: string
          criado_por: string | null
          id: string
          situacao: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          situacao?: string
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          situacao?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "administradores_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "administradores_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      areas_explorar: {
        Row: {
          ativa: boolean
          descricao: string
          destino: string
          icone: string
          id: string
          ordem: number
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          descricao?: string
          destino: string
          icone?: string
          id?: string
          ordem?: number
          titulo: string
        }
        Update: {
          ativa?: boolean
          descricao?: string
          destino?: string
          icone?: string
          id?: string
          ordem?: number
          titulo?: string
        }
        Relationships: []
      }
      asaas_eventos: {
        Row: {
          asaas_event_id: string
          evento: string
          id: string
          payload: NonNullable<Json>
          processado_em: string | null
          recebido_em: string
          status: string
        }
        ComputedFields: never
        Insert: {
          asaas_event_id: string
          evento: string
          id?: string
          payload: NonNullable<Json>
          processado_em?: string | null
          recebido_em?: string
          status?: string
        }
        Update: {
          asaas_event_id?: string
          evento?: string
          id?: string
          payload?: NonNullable<Json>
          processado_em?: string | null
          recebido_em?: string
          status?: string
        }
        Relationships: []
      }
      assinantes: {
        Row: {
          atualizado_em: string
          cpf_cnpj: string | null
          criado_em: string
          data_ingresso: string
          foto_url: string | null
          id: string
          nome: string
          numero_publico: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cpf_cnpj?: string | null
          criado_em?: string
          data_ingresso?: string
          foto_url?: string | null
          id?: string
          nome: string
          numero_publico?: string
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          cpf_cnpj?: string | null
          criado_em?: string
          data_ingresso?: string
          foto_url?: string | null
          id?: string
          nome?: string
          numero_publico?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assinantes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      assinaturas: {
        Row: {
          assinante_id: string
          atualizado_em: string
          cancelada_em: string | null
          condicoes: NonNullable<Json>
          criado_em: string
          id: string
          inicio: string
          mudanca_programada: Json | null
          plano_id: string
          reativada_em: string | null
          recorrente: boolean
          situacao: string
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          assinante_id: string
          atualizado_em?: string
          cancelada_em?: string | null
          condicoes?: NonNullable<Json>
          criado_em?: string
          id?: string
          inicio?: string
          mudanca_programada?: Json | null
          plano_id: string
          reativada_em?: string | null
          recorrente?: boolean
          situacao?: string
          vencimento?: string | null
        }
        Update: {
          assinante_id?: string
          atualizado_em?: string
          cancelada_em?: string | null
          condicoes?: NonNullable<Json>
          criado_em?: string
          id?: string
          inicio?: string
          mudanca_programada?: Json | null
          plano_id?: string
          reativada_em?: string | null
          recorrente?: boolean
          situacao?: string
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_assinante_id_fkey"
            columns: ["assinante_id"]
            isOneToOne: false
            referencedRelation: "assinantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      autores: {
        Row: {
          ativo: boolean
          atualizado_em: string
          bio: string | null
          criado_em: string
          foto_url: string | null
          id: string
          nome: string
          papeis: string[]
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          bio?: string | null
          criado_em?: string
          foto_url?: string | null
          id?: string
          nome: string
          papeis?: string[]
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          bio?: string | null
          criado_em?: string
          foto_url?: string | null
          id?: string
          nome?: string
          papeis?: string[]
        }
        Relationships: []
      }
      beneficiarios: {
        Row: {
          administradores_financeiros: NonNullable<Json>
          atualizado_em: string
          atualizado_por: string | null
          chave_pix: string | null
          cnpj: string | null
          conta_destino: Json | null
          conta_gateway: string | null
          contato_email: string | null
          contato_telefone: string | null
          criado_em: string
          estruturas: NonNullable<Json>
          id: string
          nome_fantasia: string
          razao_social: string | null
          responsavel_legal: string | null
          situacao: string
          status_cadastral: string
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          administradores_financeiros?: NonNullable<Json>
          atualizado_em?: string
          atualizado_por?: string | null
          chave_pix?: string | null
          cnpj?: string | null
          conta_destino?: Json | null
          conta_gateway?: string | null
          contato_email?: string | null
          contato_telefone?: string | null
          criado_em?: string
          estruturas?: NonNullable<Json>
          id: string
          nome_fantasia: string
          razao_social?: string | null
          responsavel_legal?: string | null
          situacao?: string
          status_cadastral?: string
          wallet_id: string
        }
        Update: {
          administradores_financeiros?: NonNullable<Json>
          atualizado_em?: string
          atualizado_por?: string | null
          chave_pix?: string | null
          cnpj?: string | null
          conta_destino?: Json | null
          conta_gateway?: string | null
          contato_email?: string | null
          contato_telefone?: string | null
          criado_em?: string
          estruturas?: NonNullable<Json>
          id?: string
          nome_fantasia?: string
          razao_social?: string | null
          responsavel_legal?: string | null
          situacao?: string
          status_cadastral?: string
          wallet_id?: string
        }
        Relationships: []
      }
      categorias: {
        Row: {
          arquivada: boolean
          ativa: boolean
          atualizado_em: string
          criado_em: string
          descricao: string | null
          icone: string | null
          id: string
          imagem_url: string | null
          modulo: string
          nome: string
          ordem: number
          pai_id: string | null
          slug: string
        }
        ComputedFields: never
        Insert: {
          arquivada?: boolean
          ativa?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          imagem_url?: string | null
          modulo: string
          nome: string
          ordem?: number
          pai_id?: string | null
          slug: string
        }
        Update: {
          arquivada?: boolean
          ativa?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          imagem_url?: string | null
          modulo?: string
          nome?: string
          ordem?: number
          pai_id?: string | null
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "categorias_pai_id_fkey"
            columns: ["pai_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes_gateway: {
        Row: {
          assinante_id: string
          atualizado_em: string
          criado_em: string
          id_externo: string
          provedor: string
        }
        ComputedFields: never
        Insert: {
          assinante_id: string
          atualizado_em?: string
          criado_em?: string
          id_externo: string
          provedor: string
        }
        Update: {
          assinante_id?: string
          atualizado_em?: string
          criado_em?: string
          id_externo?: string
          provedor?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_gateway_assinante_id_fkey"
            columns: ["assinante_id"]
            isOneToOne: false
            referencedRelation: "assinantes"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacao_registros: {
        Row: {
          conciliado_em: string
          divergencia: string | null
          id: string
          id_externo: string
          liquidacao_centavos: number | null
          parcela: number
          situacao_externa: string
          tarifa_centavos: number | null
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          conciliado_em?: string
          divergencia?: string | null
          id?: string
          id_externo: string
          liquidacao_centavos?: number | null
          parcela?: number
          situacao_externa: string
          tarifa_centavos?: number | null
          valor_centavos: number
        }
        Update: {
          conciliado_em?: string
          divergencia?: string | null
          id?: string
          id_externo?: string
          liquidacao_centavos?: number | null
          parcela?: number
          situacao_externa?: string
          tarifa_centavos?: number | null
          valor_centavos?: number
        }
        Relationships: []
      }
      conteudo_categorias_secundarias: {
        Row: {
          categoria_id: string
          conteudo_id: string
        }
        ComputedFields: never
        Insert: {
          categoria_id: string
          conteudo_id: string
        }
        Update: {
          categoria_id?: string
          conteudo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_categorias_secundarias_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_categorias_secundarias_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudo_materiais: {
        Row: {
          conteudo_id: string
          material_id: string
        }
        ComputedFields: never
        Insert: {
          conteudo_id: string
          material_id: string
        }
        Update: {
          conteudo_id?: string
          material_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_materiais_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_materiais_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudo_planos: {
        Row: {
          conteudo_id: string
          plano_id: string
        }
        ComputedFields: never
        Insert: {
          conteudo_id: string
          plano_id: string
        }
        Update: {
          conteudo_id?: string
          plano_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_planos_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_planos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudos: {
        Row: {
          arquivo_url: string | null
          atualizado_em: string
          autor_id: string | null
          bibliotecas: string[]
          capa_midia_id: string | null
          capa_url: string | null
          categoria_id: string | null
          checklist: string[] | null
          classificacao_temporal: string
          criado_em: string
          data_especifica: string | null
          data_producao: string | null
          data_publicacao: string | null
          demonstrativo: boolean
          derivado_de: string | null
          descricao: string
          duracao_segundos: number | null
          espacos: string[]
          fonte: string | null
          formato: string | null
          id: string
          indisponivel: boolean
          janela: Json | null
          midia_id: string | null
          paginas: number | null
          palavras_chave: string[]
          permite_download: boolean
          pratica: string | null
          publicar_em: string | null
          reutilizavel: boolean
          roteiro: Json | null
          somente_em_colecao: boolean
          status_editorial: string
          tamanho_bytes: number | null
          texto: string[] | null
          tipo_midia: string
          titulo: string
          validade_ate: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_url?: string | null
          atualizado_em?: string
          autor_id?: string | null
          bibliotecas?: string[]
          capa_midia_id?: string | null
          capa_url?: string | null
          categoria_id?: string | null
          checklist?: string[] | null
          classificacao_temporal?: string
          criado_em?: string
          data_especifica?: string | null
          data_producao?: string | null
          data_publicacao?: string | null
          demonstrativo?: boolean
          derivado_de?: string | null
          descricao?: string
          duracao_segundos?: number | null
          espacos?: string[]
          fonte?: string | null
          formato?: string | null
          id?: string
          indisponivel?: boolean
          janela?: Json | null
          midia_id?: string | null
          paginas?: number | null
          palavras_chave?: string[]
          permite_download?: boolean
          pratica?: string | null
          publicar_em?: string | null
          reutilizavel?: boolean
          roteiro?: Json | null
          somente_em_colecao?: boolean
          status_editorial?: string
          tamanho_bytes?: number | null
          texto?: string[] | null
          tipo_midia: string
          titulo: string
          validade_ate?: string | null
        }
        Update: {
          arquivo_url?: string | null
          atualizado_em?: string
          autor_id?: string | null
          bibliotecas?: string[]
          capa_midia_id?: string | null
          capa_url?: string | null
          categoria_id?: string | null
          checklist?: string[] | null
          classificacao_temporal?: string
          criado_em?: string
          data_especifica?: string | null
          data_producao?: string | null
          data_publicacao?: string | null
          demonstrativo?: boolean
          derivado_de?: string | null
          descricao?: string
          duracao_segundos?: number | null
          espacos?: string[]
          fonte?: string | null
          formato?: string | null
          id?: string
          indisponivel?: boolean
          janela?: Json | null
          midia_id?: string | null
          paginas?: number | null
          palavras_chave?: string[]
          permite_download?: boolean
          pratica?: string | null
          publicar_em?: string | null
          reutilizavel?: boolean
          roteiro?: Json | null
          somente_em_colecao?: boolean
          status_editorial?: string
          tamanho_bytes?: number | null
          texto?: string[] | null
          tipo_midia?: string
          titulo?: string
          validade_ate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conteudos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "autores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_capa_midia_id_fkey"
            columns: ["capa_midia_id"]
            isOneToOne: false
            referencedRelation: "midias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_derivado_de_fkey"
            columns: ["derivado_de"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_midia_id_fkey"
            columns: ["midia_id"]
            isOneToOne: false
            referencedRelation: "midias"
            referencedColumns: ["id"]
          },
        ]
      }
      dados_administrativos: {
        Row: {
          atualizado_em: string
          colecao: string
          criado_em: string
          dados: NonNullable<Json>
          id: string
          modulo: string
          registro_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          colecao: string
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          modulo: string
          registro_id: string
        }
        Update: {
          atualizado_em?: string
          colecao?: string
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          modulo?: string
          registro_id?: string
        }
        Relationships: []
      }
      dados_pessoais: {
        Row: {
          atualizado_em: string
          colecao: string
          criado_em: string
          dados: NonNullable<Json>
          id: string
          registro_id: string
          titular_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          colecao: string
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          registro_id: string
          titular_id: string
          versao?: number
        }
        Update: {
          atualizado_em?: string
          colecao?: string
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          registro_id?: string
          titular_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "dados_pessoais_titular_id_fkey"
            columns: ["titular_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      dispositivos: {
        Row: {
          autorizado: boolean
          criado_em: string
          descricao: string
          id: string
          ultimo_acesso: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          autorizado?: boolean
          criado_em?: string
          descricao: string
          id?: string
          ultimo_acesso?: string | null
          usuario_id: string
        }
        Update: {
          autorizado?: boolean
          criado_em?: string
          descricao?: string
          id?: string
          ultimo_acesso?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispositivos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      distribuicoes_conteudo: {
        Row: {
          assinante_id: string
          configuracao_versao: number
          conteudo_id: string | null
          criada_em: string
          data: string
          espaco: string
          id: string
          origem: string
          regra: string
        }
        ComputedFields: never
        Insert: {
          assinante_id: string
          configuracao_versao?: number
          conteudo_id?: string | null
          criada_em?: string
          data: string
          espaco: string
          id?: string
          origem: string
          regra: string
        }
        Update: {
          assinante_id?: string
          configuracao_versao?: number
          conteudo_id?: string | null
          criada_em?: string
          data?: string
          espaco?: string
          id?: string
          origem?: string
          regra?: string
        }
        Relationships: [
          {
            foreignKeyName: "distribuicoes_conteudo_assinante_id_fkey"
            columns: ["assinante_id"]
            isOneToOne: false
            referencedRelation: "assinantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distribuicoes_conteudo_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
        ]
      }
      etapa_conteudos: {
        Row: {
          conteudo_id: string
          etapa_id: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          conteudo_id: string
          etapa_id: string
          ordem?: number
        }
        Update: {
          conteudo_id?: string
          etapa_id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "etapa_conteudos_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapa_conteudos_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "jornada_etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      etapa_materiais: {
        Row: {
          etapa_id: string
          material_id: string
        }
        ComputedFields: never
        Insert: {
          etapa_id: string
          material_id: string
        }
        Update: {
          etapa_id?: string
          material_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "etapa_materiais_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "jornada_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapa_materiais_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
        ]
      }
      etapa_planos: {
        Row: {
          etapa_id: string
          plano_id: string
        }
        ComputedFields: never
        Insert: {
          etapa_id: string
          plano_id: string
        }
        Update: {
          etapa_id?: string
          plano_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "etapa_planos_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "jornada_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapa_planos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      evangelhos: {
        Row: {
          atualizado_em: string
          audio_conteudo_id: string | null
          autor_id: string | null
          data: string
          demonstrativo: boolean
          fonte: string | null
          referencia: string | null
          reflexao: Json | null
          tempo_liturgico: string | null
          texto: string[] | null
          traducao: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          audio_conteudo_id?: string | null
          autor_id?: string | null
          data: string
          demonstrativo?: boolean
          fonte?: string | null
          referencia?: string | null
          reflexao?: Json | null
          tempo_liturgico?: string | null
          texto?: string[] | null
          traducao?: string | null
        }
        Update: {
          atualizado_em?: string
          audio_conteudo_id?: string | null
          autor_id?: string | null
          data?: string
          demonstrativo?: boolean
          fonte?: string | null
          referencia?: string | null
          reflexao?: Json | null
          tempo_liturgico?: string | null
          texto?: string[] | null
          traducao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evangelhos_audio_conteudo_id_fkey"
            columns: ["audio_conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_auditoria: {
        Row: {
          acao: string
          alvo_usuario_id: string | null
          ator_nome: string | null
          ator_usuario_id: string | null
          categoria: string
          dados: NonNullable<Json>
          detalhe: string | null
          id: string
          ocorrido_em: string
          origem: string | null
          perfil: string | null
          resultado: string
          sessao_suporte_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          alvo_usuario_id?: string | null
          ator_nome?: string | null
          ator_usuario_id?: string | null
          categoria: string
          dados?: NonNullable<Json>
          detalhe?: string | null
          id?: string
          ocorrido_em?: string
          origem?: string | null
          perfil?: string | null
          resultado?: string
          sessao_suporte_id?: string | null
        }
        Update: {
          acao?: string
          alvo_usuario_id?: string | null
          ator_nome?: string | null
          ator_usuario_id?: string | null
          categoria?: string
          dados?: NonNullable<Json>
          detalhe?: string | null
          id?: string
          ocorrido_em?: string
          origem?: string | null
          perfil?: string | null
          resultado?: string
          sessao_suporte_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eventos_auditoria_alvo_usuario_id_fkey"
            columns: ["alvo_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_auditoria_ator_usuario_id_fkey"
            columns: ["ator_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_auditoria_sessao_suporte_id_fkey"
            columns: ["sessao_suporte_id"]
            isOneToOne: false
            referencedRelation: "sessoes_suporte"
            referencedColumns: ["id"]
          },
        ]
      }
      execucoes_automacao: {
        Row: {
          atualizada_em: string
          automacao_id: string | null
          automacao_nome: string
          automacao_versao: number
          canal: string
          chave: string
          criada_em: string
          destinatario_id: string
          evento: NonNullable<Json>
          id: string
          modelo_id: string | null
          motivo: string | null
          notificacao_id: string | null
          programada_para: string
          proxima_tentativa: string | null
          resultado: string | null
          status: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          atualizada_em?: string
          automacao_id?: string | null
          automacao_nome: string
          automacao_versao?: number
          canal: string
          chave: string
          criada_em?: string
          destinatario_id: string
          evento: NonNullable<Json>
          id?: string
          modelo_id?: string | null
          motivo?: string | null
          notificacao_id?: string | null
          programada_para: string
          proxima_tentativa?: string | null
          resultado?: string | null
          status?: string
          tentativas?: number
        }
        Update: {
          atualizada_em?: string
          automacao_id?: string | null
          automacao_nome?: string
          automacao_versao?: number
          canal?: string
          chave?: string
          criada_em?: string
          destinatario_id?: string
          evento?: NonNullable<Json>
          id?: string
          modelo_id?: string | null
          motivo?: string | null
          notificacao_id?: string | null
          programada_para?: string
          proxima_tentativa?: string | null
          resultado?: string | null
          status?: string
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "execucoes_automacao_destinatario_id_fkey"
            columns: ["destinatario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "execucoes_automacao_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      execucoes_distribuicao: {
        Row: {
          configuracao_versao: number
          criadas: number
          data: string
          duplicidades_impedidas: number
          elegiveis: number
          espaco: string
          id: string
          iniciada_em: string
          por: string
          sem_conteudo: number
        }
        ComputedFields: never
        Insert: {
          configuracao_versao: number
          criadas?: number
          data: string
          duplicidades_impedidas?: number
          elegiveis?: number
          espaco: string
          id: string
          iniciada_em?: string
          por: string
          sem_conteudo?: number
        }
        Update: {
          configuracao_versao?: number
          criadas?: number
          data?: string
          duplicidades_impedidas?: number
          elegiveis?: number
          espaco?: string
          id?: string
          iniciada_em?: string
          por?: string
          sem_conteudo?: number
        }
        Relationships: []
      }
      funcao_permissoes: {
        Row: {
          funcao_id: string
          permissao_id: string
        }
        ComputedFields: never
        Insert: {
          funcao_id: string
          permissao_id: string
        }
        Update: {
          funcao_id?: string
          permissao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "funcao_permissoes_funcao_id_fkey"
            columns: ["funcao_id"]
            isOneToOne: false
            referencedRelation: "funcoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funcao_permissoes_permissao_id_fkey"
            columns: ["permissao_id"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["id"]
          },
        ]
      }
      funcoes: {
        Row: {
          ativa: boolean
          atualizado_em: string
          criado_em: string
          descricao: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativa?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      historico_assinaturas: {
        Row: {
          assinante_id: string
          em: string
          id: string
          motivo: string | null
          pagamento_id: string | null
          plano_de: string | null
          plano_para: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          assinante_id: string
          em?: string
          id?: string
          motivo?: string | null
          pagamento_id?: string | null
          plano_de?: string | null
          plano_para?: string | null
          tipo: string
        }
        Update: {
          assinante_id?: string
          em?: string
          id?: string
          motivo?: string | null
          pagamento_id?: string | null
          plano_de?: string | null
          plano_para?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "historico_assinaturas_assinante_id_fkey"
            columns: ["assinante_id"]
            isOneToOne: false
            referencedRelation: "assinantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_assinaturas_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_assinaturas_plano_de_fkey"
            columns: ["plano_de"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_assinaturas_plano_para_fkey"
            columns: ["plano_para"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      integracoes_credenciais: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          campo: string
          chave_id: string
          dica: string | null
          iv: string
          servico: string
          tag: string
          valor_cifrado: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          campo: string
          chave_id?: string
          dica?: string | null
          iv: string
          servico: string
          tag: string
          valor_cifrado: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          campo?: string
          chave_id?: string
          dica?: string | null
          iv?: string
          servico?: string
          tag?: string
          valor_cifrado?: string
        }
        Relationships: [
          {
            foreignKeyName: "integracoes_credenciais_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      jornada_etapas: {
        Row: {
          descricao: string | null
          id: string
          jornada_id: string
          libera_em: string | null
          modulo_id: string | null
          numero: number
          pergunta: string | null
          permite_anotacoes: boolean
          texto: string[] | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id?: string
          jornada_id: string
          libera_em?: string | null
          modulo_id?: string | null
          numero: number
          pergunta?: string | null
          permite_anotacoes?: boolean
          texto?: string[] | null
          titulo: string
        }
        Update: {
          descricao?: string | null
          id?: string
          jornada_id?: string
          libera_em?: string | null
          modulo_id?: string | null
          numero?: number
          pergunta?: string | null
          permite_anotacoes?: boolean
          texto?: string[] | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornada_etapas_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_etapas_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "jornada_modulos"
            referencedColumns: ["id"]
          },
        ]
      }
      jornada_materiais: {
        Row: {
          jornada_id: string
          material_id: string
        }
        ComputedFields: never
        Insert: {
          jornada_id: string
          material_id: string
        }
        Update: {
          jornada_id?: string
          material_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornada_materiais_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_materiais_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
        ]
      }
      jornada_modulos: {
        Row: {
          descricao: string | null
          id: string
          jornada_id: string
          ordem: number
          titulo: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id?: string
          jornada_id: string
          ordem?: number
          titulo: string
        }
        Update: {
          descricao?: string | null
          id?: string
          jornada_id?: string
          ordem?: number
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornada_modulos_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
        ]
      }
      jornada_planos: {
        Row: {
          jornada_id: string
          plano_id: string
        }
        ComputedFields: never
        Insert: {
          jornada_id: string
          plano_id: string
        }
        Update: {
          jornada_id?: string
          plano_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornada_planos_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_planos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      jornadas: {
        Row: {
          acesso_apos_periodo: boolean
          apresentador_id: string | null
          atualizado_em: string
          autor_id: string | null
          capa_midia_id: string | null
          capa_url: string | null
          categoria_id: string | null
          criado_em: string
          demonstrativo: boolean
          descricao: string
          duracao_dias: number | null
          duracao_estimada_minutos: number | null
          edicao: string | null
          finalidade: string
          id: string
          inicio_coletivo: string | null
          janela: Json | null
          liberacao_modo: string
          modulo: string
          ordem: number
          palavras_chave: string[]
          publicar_em: string | null
          slug: string
          status_editorial: string
          subtitulo: string | null
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          acesso_apos_periodo?: boolean
          apresentador_id?: string | null
          atualizado_em?: string
          autor_id?: string | null
          capa_midia_id?: string | null
          capa_url?: string | null
          categoria_id?: string | null
          criado_em?: string
          demonstrativo?: boolean
          descricao?: string
          duracao_dias?: number | null
          duracao_estimada_minutos?: number | null
          edicao?: string | null
          finalidade?: string
          id?: string
          inicio_coletivo?: string | null
          janela?: Json | null
          liberacao_modo?: string
          modulo: string
          ordem?: number
          palavras_chave?: string[]
          publicar_em?: string | null
          slug: string
          status_editorial?: string
          subtitulo?: string | null
          tipo: string
          titulo: string
        }
        Update: {
          acesso_apos_periodo?: boolean
          apresentador_id?: string | null
          atualizado_em?: string
          autor_id?: string | null
          capa_midia_id?: string | null
          capa_url?: string | null
          categoria_id?: string | null
          criado_em?: string
          demonstrativo?: boolean
          descricao?: string
          duracao_dias?: number | null
          duracao_estimada_minutos?: number | null
          edicao?: string | null
          finalidade?: string
          id?: string
          inicio_coletivo?: string | null
          janela?: Json | null
          liberacao_modo?: string
          modulo?: string
          ordem?: number
          palavras_chave?: string[]
          publicar_em?: string | null
          slug?: string
          status_editorial?: string
          subtitulo?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornadas_apresentador_id_fkey"
            columns: ["apresentador_id"]
            isOneToOne: false
            referencedRelation: "autores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornadas_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "autores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornadas_capa_midia_id_fkey"
            columns: ["capa_midia_id"]
            isOneToOne: false
            referencedRelation: "midias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornadas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      legendas: {
        Row: {
          idioma: string
          midia_id: string
          rotulo: string
          url: string
        }
        ComputedFields: never
        Insert: {
          idioma: string
          midia_id: string
          rotulo: string
          url: string
        }
        Update: {
          idioma?: string
          midia_id?: string
          rotulo?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "legendas_midia_id_fkey"
            columns: ["midia_id"]
            isOneToOne: false
            referencedRelation: "midias"
            referencedColumns: ["id"]
          },
        ]
      }
      mensagens_acolhimento: {
        Row: {
          id: string
          ordem: number
          texto: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          ordem: number
          texto: string
        }
        Update: {
          id?: string
          ordem?: number
          texto?: string
        }
        Relationships: []
      }
      midias: {
        Row: {
          atualizado_em: string
          autor: string | null
          cadastrado_em: string
          direitos: string
          duracao_segundos: number | null
          formato: string
          id: string
          nome: string
          origem: string
          paginas: number | null
          permite_download: boolean
          status: string
          tamanho_bytes: number | null
          tipo: string
          url: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          autor?: string | null
          cadastrado_em?: string
          direitos?: string
          duracao_segundos?: number | null
          formato: string
          id?: string
          nome: string
          origem?: string
          paginas?: number | null
          permite_download?: boolean
          status?: string
          tamanho_bytes?: number | null
          tipo: string
          url: string
          versao?: number
        }
        Update: {
          atualizado_em?: string
          autor?: string | null
          cadastrado_em?: string
          direitos?: string
          duracao_segundos?: number | null
          formato?: string
          id?: string
          nome?: string
          origem?: string
          paginas?: number | null
          permite_download?: boolean
          status?: string
          tamanho_bytes?: number | null
          tipo?: string
          url?: string
          versao?: number
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          criada_em: string
          destino: string | null
          id: string
          lida_em: string | null
          texto: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criada_em?: string
          destino?: string | null
          id: string
          lida_em?: string | null
          texto: string
          titulo: string
          usuario_id: string
        }
        Update: {
          criada_em?: string
          destino?: string | null
          id?: string
          lida_em?: string | null
          texto?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          assinante_id: string
          atualizado_em: string
          cartao_final: string | null
          chave_idempotencia: string
          codigo: string
          condicoes: NonNullable<Json>
          confirmado_em: string | null
          criado_em: string
          expira_em: string | null
          id: string
          id_externo: string | null
          metodo: string
          motivo_recusa: string | null
          operacao: string
          parcelas: number
          reembolso: Json | null
          situacao: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          assinante_id: string
          atualizado_em?: string
          cartao_final?: string | null
          chave_idempotencia: string
          codigo: string
          condicoes?: NonNullable<Json>
          confirmado_em?: string | null
          criado_em?: string
          expira_em?: string | null
          id?: string
          id_externo?: string | null
          metodo: string
          motivo_recusa?: string | null
          operacao: string
          parcelas?: number
          reembolso?: Json | null
          situacao?: string
          valor_centavos: number
        }
        Update: {
          assinante_id?: string
          atualizado_em?: string
          cartao_final?: string | null
          chave_idempotencia?: string
          codigo?: string
          condicoes?: NonNullable<Json>
          confirmado_em?: string | null
          criado_em?: string
          expira_em?: string | null
          id?: string
          id_externo?: string | null
          metodo?: string
          motivo_recusa?: string | null
          operacao?: string
          parcelas?: number
          reembolso?: Json | null
          situacao?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_assinante_id_fkey"
            columns: ["assinante_id"]
            isOneToOne: false
            referencedRelation: "assinantes"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos_gateway: {
        Row: {
          assinatura_gateway_id: string | null
          atualizado_em: string
          chave_idempotencia: string
          criado_em: string
          id: string
          id_externo: string
          link: string | null
          metodo: string
          pagamento_id: string | null
          situacao: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          assinatura_gateway_id?: string | null
          atualizado_em?: string
          chave_idempotencia: string
          criado_em?: string
          id?: string
          id_externo: string
          link?: string | null
          metodo: string
          pagamento_id?: string | null
          situacao: string
          valor_centavos: number
        }
        Update: {
          assinatura_gateway_id?: string | null
          atualizado_em?: string
          chave_idempotencia?: string
          criado_em?: string
          id?: string
          id_externo?: string
          link?: string | null
          metodo?: string
          pagamento_id?: string | null
          situacao?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_gateway_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis_preferencias: {
        Row: {
          atualizado_em: string
          consentimentos: NonNullable<Json>
          contraste: string
          reduzir_animacao: boolean
          tamanho_texto: string
          tutorial_concluido: boolean
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          consentimentos?: NonNullable<Json>
          contraste?: string
          reduzir_animacao?: boolean
          tamanho_texto?: string
          tutorial_concluido?: boolean
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          consentimentos?: NonNullable<Json>
          contraste?: string
          reduzir_animacao?: boolean
          tamanho_texto?: string
          tutorial_concluido?: boolean
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfis_preferencias_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      permissoes: {
        Row: {
          acao: string
          escopo: string
          id: string
          modulo: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          escopo?: string
          id?: string
          modulo: string
        }
        Update: {
          acao?: string
          escopo?: string
          id?: string
          modulo?: string
        }
        Relationships: []
      }
      planos: {
        Row: {
          arquivado_em: string | null
          ativo: boolean
          atualizado_em: string
          beneficios: NonNullable<Json>
          cobranca: string
          criado_em: string
          descricao: string
          id: string
          ilustrativo: boolean
          meses: number
          metodos: string[]
          nome: string
          parcelas_maximas: number
          preco_centavos: number
          renovacao: string | null
          versao: number
          vigente_desde: string
        }
        ComputedFields: never
        Insert: {
          arquivado_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          beneficios?: NonNullable<Json>
          cobranca?: string
          criado_em?: string
          descricao?: string
          id?: string
          ilustrativo?: boolean
          meses: number
          metodos?: string[]
          nome: string
          parcelas_maximas?: number
          preco_centavos: number
          renovacao?: string | null
          versao?: number
          vigente_desde?: string
        }
        Update: {
          arquivado_em?: string | null
          ativo?: boolean
          atualizado_em?: string
          beneficios?: NonNullable<Json>
          cobranca?: string
          criado_em?: string
          descricao?: string
          id?: string
          ilustrativo?: boolean
          meses?: number
          metodos?: string[]
          nome?: string
          parcelas_maximas?: number
          preco_centavos?: number
          renovacao?: string | null
          versao?: number
          vigente_desde?: string
        }
        Relationships: []
      }
      planos_versoes: {
        Row: {
          alterada_por: string | null
          criada_em: string
          dados: NonNullable<Json>
          id: string
          plano_id: string
          situacao: string
          versao: number
          vigente_ate: string | null
          vigente_desde: string
        }
        ComputedFields: never
        Insert: {
          alterada_por?: string | null
          criada_em?: string
          dados: NonNullable<Json>
          id?: string
          plano_id: string
          situacao?: string
          versao: number
          vigente_ate?: string | null
          vigente_desde: string
        }
        Update: {
          alterada_por?: string | null
          criada_em?: string
          dados?: NonNullable<Json>
          id?: string
          plano_id?: string
          situacao?: string
          versao?: number
          vigente_ate?: string | null
          vigente_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "planos_versoes_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      registros_consentimento: {
        Row: {
          assinante_id: string
          canal: string
          categoria: string
          em: string
          id: string
          ligado: boolean
          origem: string
          versao_texto: string
        }
        ComputedFields: never
        Insert: {
          assinante_id: string
          canal: string
          categoria: string
          em?: string
          id?: string
          ligado: boolean
          origem: string
          versao_texto: string
        }
        Update: {
          assinante_id?: string
          canal?: string
          categoria?: string
          em?: string
          id?: string
          ligado?: boolean
          origem?: string
          versao_texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "registros_consentimento_assinante_id_fkey"
            columns: ["assinante_id"]
            isOneToOne: false
            referencedRelation: "assinantes"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_split_versoes: {
        Row: {
          criada_em: string
          criada_por: string | null
          id: string
          observacao: string
          responsavel_tarifa: string
          tarifas: Json | null
          valor_fixo_centavos: number
          versao: number
          vigente_ate: string | null
          vigente_desde: string
        }
        ComputedFields: never
        Insert: {
          criada_em?: string
          criada_por?: string | null
          id?: string
          observacao?: string
          responsavel_tarifa: string
          tarifas?: Json | null
          valor_fixo_centavos: number
          versao: number
          vigente_ate?: string | null
          vigente_desde: string
        }
        Update: {
          criada_em?: string
          criada_por?: string | null
          id?: string
          observacao?: string
          responsavel_tarifa?: string
          tarifas?: Json | null
          valor_fixo_centavos?: number
          versao?: number
          vigente_ate?: string | null
          vigente_desde?: string
        }
        Relationships: []
      }
      saques: {
        Row: {
          aprovado_por: string | null
          atualizado_em: string
          beneficiario_id: string
          chave_idempotencia: string
          codigo: string | null
          concluido_em: string | null
          confirmado_por: string
          conta_destino_descricao: string | null
          conta_destino_id: string | null
          criado_em: string
          historico: NonNullable<Json>
          id: string
          id_externo: string | null
          situacao: string
          solicitado_por: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          aprovado_por?: string | null
          atualizado_em?: string
          beneficiario_id: string
          chave_idempotencia: string
          codigo?: string | null
          concluido_em?: string | null
          confirmado_por: string
          conta_destino_descricao?: string | null
          conta_destino_id?: string | null
          criado_em?: string
          historico?: NonNullable<Json>
          id?: string
          id_externo?: string | null
          situacao?: string
          solicitado_por: string
          valor_centavos: number
        }
        Update: {
          aprovado_por?: string | null
          atualizado_em?: string
          beneficiario_id?: string
          chave_idempotencia?: string
          codigo?: string | null
          concluido_em?: string | null
          confirmado_por?: string
          conta_destino_descricao?: string | null
          conta_destino_id?: string | null
          criado_em?: string
          historico?: NonNullable<Json>
          id?: string
          id_externo?: string | null
          situacao?: string
          solicitado_por?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "saques_beneficiario_id_fkey"
            columns: ["beneficiario_id"]
            isOneToOne: false
            referencedRelation: "beneficiarios"
            referencedColumns: ["id"]
          },
        ]
      }
      sessoes_suporte: {
        Row: {
          aberta_por: string
          alvo_tipo: string
          alvo_usuario_id: string
          chamado_id: string | null
          encerrada_em: string | null
          escopo: string[]
          expira_em: string
          id: string
          iniciada_em: string
          motivo: string
        }
        ComputedFields: never
        Insert: {
          aberta_por: string
          alvo_tipo: string
          alvo_usuario_id: string
          chamado_id?: string | null
          encerrada_em?: string | null
          escopo?: string[]
          expira_em: string
          id?: string
          iniciada_em?: string
          motivo: string
        }
        Update: {
          aberta_por?: string
          alvo_tipo?: string
          alvo_usuario_id?: string
          chamado_id?: string | null
          encerrada_em?: string | null
          escopo?: string[]
          expira_em?: string
          id?: string
          iniciada_em?: string
          motivo?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessoes_suporte_aberta_por_fkey"
            columns: ["aberta_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessoes_suporte_alvo_usuario_id_fkey"
            columns: ["alvo_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      sincronizacao_operacoes: {
        Row: {
          cliente_operacao_id: string
          colecao: string
          conflito: Json | null
          criada_em: string
          dados: Json | null
          id: string
          recebida_em: string
          registro_id: string
          situacao: string
          tipo: string
          usuario_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          cliente_operacao_id: string
          colecao: string
          conflito?: Json | null
          criada_em: string
          dados?: Json | null
          id?: string
          recebida_em?: string
          registro_id: string
          situacao?: string
          tipo: string
          usuario_id: string
          versao: number
        }
        Update: {
          cliente_operacao_id?: string
          colecao?: string
          conflito?: Json | null
          criada_em?: string
          dados?: Json | null
          id?: string
          recebida_em?: string
          registro_id?: string
          situacao?: string
          tipo?: string
          usuario_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "sincronizacao_operacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_exclusao: {
        Row: {
          situacao: string
          solicitada_em: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          situacao?: string
          solicitada_em?: string
          usuario_id: string
        }
        Update: {
          situacao?: string
          solicitada_em?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_exclusao_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          atualizado_em: string
          criado_em: string
          email: string
          id: string
          situacao: string
          telefone: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          email: string
          id: string
          situacao?: string
          telefone?: string | null
          tipo?: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          email?: string
          id?: string
          situacao?: string
          telefone?: string | null
          tipo?: string
        }
        Relationships: []
      }
      vendas_regra_split: {
        Row: {
          centavos_365: number
          id: string
          meses: number
          pagamento_id: string | null
          registrada_em: string
          regra_versao: number
          remuneracao_centavos: number
          valor_fixo_centavos: number
          valor_liquido_centavos: number
        }
        ComputedFields: never
        Insert: {
          centavos_365: number
          id?: string
          meses: number
          pagamento_id?: string | null
          registrada_em?: string
          regra_versao: number
          remuneracao_centavos: number
          valor_fixo_centavos: number
          valor_liquido_centavos: number
        }
        Update: {
          centavos_365?: number
          id?: string
          meses?: number
          pagamento_id?: string | null
          registrada_em?: string
          regra_versao?: number
          remuneracao_centavos?: number
          valor_fixo_centavos?: number
          valor_liquido_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "vendas_regra_split_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      vitrine_itens: {
        Row: {
          id: string
          item_id: string
          ordem: number
          secao: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          ordem?: number
          secao: string
          tipo: string
        }
        Update: {
          id?: string
          item_id?: string
          ordem?: number
          secao?: string
          tipo?: string
        }
        Relationships: []
      }
      whatsapp_eventos: {
        Row: {
          campo: string
          evento_id: string
          id: string
          modelo: string | null
          motivo: string | null
          recebido_em: string
          status: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          evento_id: string
          id?: string
          modelo?: string | null
          motivo?: string | null
          recebido_em?: string
          status?: string | null
          tipo?: string | null
        }
        Update: {
          campo?: string
          evento_id?: string
          id?: string
          modelo?: string | null
          motivo?: string | null
          recebido_em?: string
          status?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      eh_administrador: { Args: Record<PropertyKey, never>; Returns: boolean }
      eh_master: { Args: Record<PropertyKey, never>; Returns: boolean }
      gerar_numero_publico: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      meu_administrador_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      minhas_funcoes: { Args: Record<PropertyKey, never>; Returns: string[] }
      minhas_permissoes: { Args: Record<PropertyKey, never>; Returns: string[] }
      reivindicar_evento_asaas: {
        Args: Record<PropertyKey, never>
        Returns: {
          asaas_event_id: string
          evento: string
          id: string
          payload: NonNullable<Json>
          processado_em: string | null
          recebido_em: string
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "asaas_eventos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      tem_permissao: {
        Args: { p_acao: string; p_escopo?: string; p_modulo: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
