export type StatusAgendamento = 'pendente' | 'agendado' | 'confirmado' | 'em_atendimento' | 'concluido' | 'cancelado';
export type CanalAgendamento = 'online' | 'balcao' | 'whatsapp';
export type StatusComanda = 'aberta' | 'paga' | 'cancelada';
export type TipoItemComanda = 'servico' | 'produto';
export type StatusFinanceiro = 'pendente' | 'pago' | 'cancelado';
export type TipoFinanceiro = 'receita' | 'despesa';

export interface Empresa {
  id: number;
  nome: string;
  cnpj: string;
  telefone: string;
  whatsapp: string;
  email: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  slug: string;
  bio: string;
  logo_url: string;
  banner_url: string;
  horario_abertura: string; // Ex: '09:00'
  horario_fechamento: string; // Ex: '20:00'
  intervalo_minutos: number; // Ex: 30
  dias_funcionamento: number[]; // 0 = Domingo, 1 = Segunda ... 6 = Sabado
  instagram?: string;
  google_maps_url?: string;
  chave_pix?: string;
  tipo_chave_pix?: string;
  sobre_titulo?: string;
  sobre_texto?: string;
  sobre_foto_url?: string;
  vitrine_titulo?: string;
  vitrine_subtitulo?: string;
  vitrine_banner_url?: string;
  vitrine_sobre_nos?: string;
  moeda?: string; // Ex: 'Bs.' ou 'R$'
  pais?: string; // Ex: 'Bolívia' ou 'Brasil'
  tipo_negocio?: 'barbearia' | 'salao_beleza' | 'estetica';
}

export interface Profissional {
  id: number;
  id_empresa: number;
  nome: string;
  email: string;
  telefone: string;
  cargo: string;
  foto_url: string;
  comissao_percentual: number;
  cor_agenda: string;
  ativo: boolean;
  dias_atendimento: number[];
  horario_inicio: string;
  horario_fim: string;
}

export interface Cliente {
  id: number;
  id_empresa: number;
  nome: string;
  telefone: string;
  email: string;
  cpf?: string;
  data_nascimento?: string;
  observacao?: string;
  created_at: string;
  total_agendamentos?: number;
  total_gasto?: number;
  ultima_visita?: string;
}

export interface CategoriaServico {
  id: number;
  id_empresa: number;
  nome: string;
  icone?: string;
}

export interface Servico {
  id: number;
  id_empresa: number;
  id_categoria: number;
  nome: string;
  descricao?: string;
  preco: number;
  duracao_minutos: number;
  comissao_percentual: number;
  imagem_url?: string;
  foto_url?: string;
  ativo: boolean;
  profissionais_ids?: number[];
  categoria?: string;
}

export interface Agendamento {
  id: number;
  id_empresa: number;
  id_cliente: number | string;
  cliente_nome: string;
  cliente_telefone: string;
  id_profissional: number;
  profissional_nome: string;
  servicos_ids: number[];
  servicos_nomes: string[];
  data: string; // YYYY-MM-DD
  horario_inicio: string; // HH:mm
  horario_fim: string; // HH:mm
  valor_total: number;
  duracao_total_minutos?: number;
  status: StatusAgendamento;
  observacao?: string;
  canal: CanalAgendamento;
  whatsapp_lembrete_enviado?: boolean;
  created_at?: string;
}

export interface ComandaItem {
  id: string;
  tipo: TipoItemComanda;
  item_id: number;
  nome: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
  id_profissional?: number;
  profissional_nome?: string;
  comissao_percentual?: number;
}

export interface Comanda {
  id: number;
  id_empresa: number;
  numero: number;
  id_cliente?: number | string;
  cliente_nome: string;
  id_agendamento?: number;
  itens: ComandaItem[];
  subtotal: number;
  desconto: number;
  valor_total: number;
  status: StatusComanda;
  forma_pagamento?: string;
  dt_abertura: string;
  dt_fechamento?: string;
  observacao?: string;
}

export interface CategoriaProduto {
  id: number;
  id_empresa: number;
  nome: string;
}

export interface Produto {
  id: number;
  id_empresa: number;
  id_categoria: number;
  categoria?: string;
  nome: string;
  categoria_nome?: string;
  preco_custo: number;
  preco_venda: number;
  estoque_atual: number;
  estoque_minimo: number;
  codigo_barras?: string;
  ativo: boolean;
  descricao?: string;
  foto_url?: string;
  destaque_vitrine?: boolean;
  disponivel_loja?: boolean;
  comissao_venda_percentual?: number;
}

export interface ContaComissao {
  id: number;
  id_empresa: number;
  id_profissional: number;
  profissional_nome: string;
  tipo: 'servico' | 'produto';
  descricao: string;
  valor_base: number;
  percentual_comissao: number;
  valor_comissao: number;
  status: 'pendente' | 'paga';
  data_criacao: string;
  data_pagamento?: string;
  comanda_id?: number;
  cliente_nome?: string;
}

export interface TransacaoFinanceira {
  id: number;
  id_empresa: number;
  tipo: TipoFinanceiro;
  categoria: string;
  descricao: string;
  valor: number;
  data_vencimento: string;
  data_pagamento?: string;
  status: StatusFinanceiro;
  forma_pagamento?: string;
  comanda_id?: number;
  comissao_id?: number;
  data?: string;
}

export interface WhatsAppConfig {
  id_empresa: number;
  habilitado: boolean;
  instancia_nome: string;
  status_conexao: 'conectado' | 'desconectado' | 'qrcode';
  servidor_url: string;
  api_key?: string;
  session_name?: string;
  template_confirmacao: string;
  template_lembrete: string;
  template_pos_atendimento: string;
  template_retorno?: string;
}

export interface CaixaSessao {
  id: number;
  id_empresa: number;
  status: 'aberto' | 'fechado';
  data_abertura: string;
  data_fechamento?: string;
  saldo_inicial: number;
  saldo_dinheiro_informado?: number;
  saldo_esperado?: number;
  diferenca?: number;
  total_dinheiro: number;
  total_pix: number;
  total_cartao_debito: number;
  total_cartao_credito: number;
  total_sangrias: number;
  total_suprimentos: number;
  observacao?: string;
}

export interface MovimentacaoCaixa {
  id: number;
  id_caixa: number;
  id_empresa: number;
  tipo: 'sangria' | 'suprimento';
  valor: number;
  motivo: string;
  data_hora: string;
}

export interface LinktreeLink {
  id: string;
  titulo: string;
  subtitulo?: string;
  url: string;
  icone: string;
  ativo: boolean;
  destaque?: boolean;
}

export interface LinktreeConfig {
  id_empresa: number;
  habilitado: boolean;
  titulo_bio: string;
  subtitulo_bio: string;
  cor_fundo: string;
  links: LinktreeLink[];
  exibir_chave_pix: boolean;
  exibir_horarios: boolean;
  exibir_qrcode_mesa: boolean;
}
