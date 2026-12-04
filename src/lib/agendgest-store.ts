import type {
  Agendamento,
  CaixaSessao,
  CanalAgendamento,
  CategoriaProduto,
  CategoriaServico,
  Cliente,
  Comanda,
  ComandaItem,
  ContaComissao,
  Empresa,
  LinktreeConfig,
  LinktreeLink,
  MovimentacaoCaixa,
  Produto,
  Profissional,
  Servico,
  StatusAgendamento,
  StatusComanda,
  TransacaoFinanceira,
  WhatsAppConfig,
} from '../types/agendgest';
import {
  desconectarWaha,
  enviarTextoWaha,
  extrairNumeroDaSessao,
  obterQrCodeWaha,
  resolverSessaoWaha,
} from './waha-client';

// ─── Helpers ────────────────────────────────────────────────────────────────

export function hojeISO(): string {
  const d = new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function horaAtualHHMM(): string {
  const d = new Date();
  const horas = String(d.getHours()).padStart(2, '0');
  const minutos = String(d.getMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
}

export function isHorarioPassado(data: string, horario: string): boolean {
  const hoje = hojeISO();
  if (data < hoje) return true;
  if (data === hoje) {
    const agora = horaAtualHHMM();
    return horario <= agora;
  }
  return false;
}

export function normalizarTelefone(raw: string): { e164: string; display: string } {
  const digits = raw.replace(/\D/g, '');
  let e164 = digits;
  if (digits.startsWith('591')) {
    e164 = digits;
  } else if (digits.startsWith('55')) {
    e164 = digits;
  } else if (digits.length === 8) {
    // Número celular padrão da Bolívia (8 dígitos: ex: 78452190)
    e164 = '591' + digits;
  } else if (digits.length <= 11) {
    e164 = '55' + digits;
  }
  return { e164, display: raw };
}

// ─── Dados Iniciais dos Dois Estabelecimentos Demonstrativos ─────────────────

export const DADOS_INICIAIS_EMPRESAS: Empresa[] = [
  {
    id: 1,
    nome: 'Imperio Barbershop & Spa Masculino',
    cnpj: 'NIT 349182024',
    telefone: '+591 3 345-2190',
    whatsapp: '59178452190',
    email: 'contacto@imperiobarbershop.bo',
    endereco: 'Av. San Martín #1550, entre 3er y 4to Anillo',
    bairro: 'Barrio Equipetrol',
    cidade: 'Santa Cruz de la Sierra',
    uf: 'SC',
    cep: 'Zona Norte',
    slug: 'imperio-barbershop',
    bio: 'Cortes clásicos, degradés de alta precisión, ritual de barboterapia con toalla caliente y cuidado integral masculino en Equipetrol.',
    logo_url: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=400&auto=format&fit=crop&q=80',
    banner_url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1400&auto=format&fit=crop&q=80',
    horario_abertura: '09:00',
    horario_fechamento: '20:30',
    intervalo_minutos: 30,
    dias_funcionamento: [1, 2, 3, 4, 5, 6],
    instagram: 'imperiobarbershop.scz',
    google_maps_url: 'https://maps.google.com/?q=Equipetrol+Santa+Cruz+de+la+Sierra+Bolivia',
    chave_pix: 'QR Simple Banco BCP / Fassil',
    tipo_chave_pix: 'QR Simple Pago',
    sobre_titulo: 'Tradición, Navaja y Excelencia en Santa Cruz',
    sobre_texto:
      'En Imperio Barbershop combinamos el arte clásico del afeitado tradicional a navaja libre con las últimas tendencias internacionales en fades y visagismo masculino. Disfruta de un ambiente climatizado de primer nivel en Equipetrol con café espresso de cortesía, sillones reclinables de cuero genuino y profesionales altamente capacitados.',
    sobre_foto_url: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=1000&auto=format&fit=crop&q=80',
    vitrine_titulo: 'Imperio Barbershop • Equipetrol',
    vitrine_subtitulo: 'La experiencia definitiva en barbería masculina y cuidado personal en Santa Cruz',
    vitrine_banner_url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1400&auto=format&fit=crop&q=80',
    vitrine_sobre_nos: 'Desde 2019 siendo el punto de encuentro de los caballeros más exigentes de Santa Cruz de la Sierra.',
    moeda: 'Bs.',
    pais: 'Bolivia',
    tipo_negocio: 'barbearia',
  },
  {
    id: 2,
    nome: 'Luminary Studio & Salón de Belleza',
    cnpj: 'NIT 482195029',
    telefone: '+591 3 358-9482',
    whatsapp: '59176019482',
    email: 'contacto@luminarysalon.bo',
    endereco: 'Calle Las Palmas esq. René Moreno #320',
    bairro: 'Barrio Las Palmas',
    cidade: 'Santa Cruz de la Sierra',
    uf: 'SC',
    cep: 'Zona Oeste',
    slug: 'luminary-salon',
    bio: 'Especialistas en rubios perfectos, balayage iluminado, keratina brasileña, nail art en polygel y tratamientos faciales de vanguardia.',
    logo_url: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&auto=format&fit=crop&q=80',
    banner_url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1400&auto=format&fit=crop&q=80',
    horario_abertura: '08:30',
    horario_fechamento: '20:00',
    intervalo_minutos: 30,
    dias_funcionamento: [1, 2, 3, 4, 5, 6],
    instagram: 'luminarystudio.bo',
    google_maps_url: 'https://maps.google.com/?q=Las+Palmas+Santa+Cruz+de+la+Sierra+Bolivia',
    chave_pix: 'QR Simple Banco Mercantil Santa Cruz',
    tipo_chave_pix: 'QR Simple Pago',
    sobre_titulo: 'El Templo de la Belleza Femenina en Las Palmas',
    sobre_texto:
      'Luminary Studio nació para redefinir el concepto de salón de belleza en Santa Cruz. Nuestro equipo de coloristas master y estilistas internacionales utiliza productos de la más alta gama como Olaplex, Kérastase y Wella Professionals para cuidar la salud de tu fibra capilar mientras logramos resultados deslumbrantes. Vive una experiencia de spa exclusiva con champagne de bienvenida y atención personalizada.',
    sobre_foto_url: 'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=1000&auto=format&fit=crop&q=80',
    vitrine_titulo: 'Luminary Studio • Las Palmas',
    vitrine_subtitulo: 'Balayage, alta colorimetría, spa de uñas y estética facial en un entorno exclusivo',
    vitrine_banner_url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1400&auto=format&fit=crop&q=80',
    vitrine_sobre_nos: 'Un espacio pensado para realzar tu belleza natural con elegancia, confort y los más altos estándares.',
    moeda: 'Bs.',
    pais: 'Bolivia',
    tipo_negocio: 'salao_beleza',
  },
];

export const DADOS_INICIAIS_PROFISSIONAIS: Profissional[] = [
  // ── Barbearia (Empresa 1)
  {
    id: 1,
    id_empresa: 1,
    nome: 'Carlos "El Maestro" Mendoza',
    email: 'carlos@imperiobarbershop.bo',
    telefone: '+591 7845-2191',
    cargo: 'Master Barber & Visagista',
    foto_url: 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=300&auto=format&fit=crop&q=80',
    comissao_percentual: 50,
    cor_agenda: '#7366ff',
    ativo: true,
    dias_atendimento: [1, 2, 3, 4, 5, 6],
    horario_inicio: '09:00',
    horario_fim: '19:30',
  },
  {
    id: 2,
    id_empresa: 1,
    nome: 'Alejandro "Alex" Suárez',
    email: 'alex@imperiobarbershop.bo',
    telefone: '+591 7845-2192',
    cargo: 'Especialista en Fades & Diseños',
    foto_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    comissao_percentual: 45,
    cor_agenda: '#f73164',
    ativo: true,
    dias_atendimento: [2, 3, 4, 5, 6],
    horario_inicio: '10:00',
    horario_fim: '20:30',
  },
  {
    id: 3,
    id_empresa: 1,
    nome: 'Mateo Ribera',
    email: 'mateo@imperiobarbershop.bo',
    telefone: '+591 7845-2193',
    cargo: 'Barbero Clásico & Barboterapia',
    foto_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    comissao_percentual: 45,
    cor_agenda: '#16c7f9',
    ativo: true,
    dias_atendimento: [1, 2, 3, 4, 5],
    horario_inicio: '09:00',
    horario_fim: '18:00',
  },

  // ── Salão de Beleza (Empresa 2)
  {
    id: 4,
    id_empresa: 2,
    nome: 'Sofía Valenzuela',
    email: 'sofia@luminarysalon.bo',
    telefone: '+591 7601-9483',
    cargo: 'Colorista Master & Balayage Specialist',
    foto_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    comissao_percentual: 50,
    cor_agenda: '#7366ff',
    ativo: true,
    dias_atendimento: [1, 2, 3, 4, 5, 6],
    horario_inicio: '08:30',
    horario_fim: '19:00',
  },
  {
    id: 5,
    id_empresa: 2,
    nome: 'Mariana Justiniano',
    email: 'mariana@luminarysalon.bo',
    telefone: '+591 7601-9484',
    cargo: 'Terapeuta Capilar & Peinados de Novia',
    foto_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80',
    comissao_percentual: 45,
    cor_agenda: '#f73164',
    ativo: true,
    dias_atendimento: [2, 3, 4, 5, 6],
    horario_inicio: '09:00',
    horario_fim: '19:30',
  },
  {
    id: 6,
    id_empresa: 2,
    nome: 'Luciana Ortiz',
    email: 'luciana@luminarysalon.bo',
    telefone: '+591 7601-9485',
    cargo: 'Nail Artist & Esteticista Facial',
    foto_url: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=300&auto=format&fit=crop&q=80',
    comissao_percentual: 50,
    cor_agenda: '#54ba4a',
    ativo: true,
    dias_atendimento: [1, 2, 3, 4, 5, 6],
    horario_inicio: '09:00',
    horario_fim: '18:30',
  },
  {
    id: 7,
    id_empresa: 2,
    nome: 'Camila Vaca',
    email: 'camila@luminarysalon.bo',
    telefone: '+591 7601-9486',
    cargo: 'Lash Master & Diseñadora de Miradas',
    foto_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    comissao_percentual: 45,
    cor_agenda: '#16c7f9',
    ativo: true,
    dias_atendimento: [1, 2, 3, 4, 5],
    horario_inicio: '09:30',
    horario_fim: '18:00',
  },
];

export const DADOS_INICIAIS_CLIENTES: Cliente[] = [
  // ── Barbearia (Empresa 1)
  { id: 1, id_empresa: 1, nome: 'Rodrigo Alcantara', telefone: '+591 7102-3456', email: 'rodrigo.alcantara@gmail.com', created_at: '2024-01-10', total_agendamentos: 14, total_gasto: 1120, ultima_visita: hojeISO() },
  { id: 2, id_empresa: 1, nome: 'Felipe Mendonça Gutierrez', telefone: '+591 7219-8765', email: 'felipe.gutierrez@outlook.com', created_at: '2024-02-15', total_agendamentos: 8, total_gasto: 640, ultima_visita: '2024-11-25' },
  { id: 3, id_empresa: 1, nome: 'Carlos Eduardo Lima', telefone: '+591 7501-2398', email: 'carloseduardo.bo@gmail.com', created_at: '2024-03-20', total_agendamentos: 6, total_gasto: 480, ultima_visita: '2024-11-20' },
  { id: 4, id_empresa: 1, nome: 'André Luiz Torres', telefone: '+591 7856-4123', email: 'andre.torres@gmail.com', created_at: '2024-04-05', total_agendamentos: 16, total_gasto: 1450, ultima_visita: hojeISO() },
  { id: 5, id_empresa: 1, nome: 'Marcelo Vieira Roca', telefone: '+591 7734-5612', email: 'marcelo.roca@hotmail.com', created_at: '2024-05-12', total_agendamentos: 4, total_gasto: 320, ultima_visita: '2024-11-15' },

  // ── Salão de Beleza (Empresa 2)
  { id: 6, id_empresa: 2, nome: 'Valeria Antelo Pinto', telefone: '+591 7605-4321', email: 'valeria.antelo@gmail.com', created_at: '2024-01-15', total_agendamentos: 12, total_gasto: 3450, ultima_visita: hojeISO() },
  { id: 7, id_empresa: 2, nome: 'Natalia Aguilera Chávez', telefone: '+591 7709-8123', email: 'natalia.aguilera@hotmail.com', created_at: '2024-02-20', total_agendamentos: 9, total_gasto: 1850, ultima_visita: '2024-11-28' },
  { id: 8, id_empresa: 2, nome: 'Gabriela Saucedo Justiniano', telefone: '+591 7812-3456', email: 'gaby.saucedo@outlook.com', created_at: '2024-03-10', total_agendamentos: 7, total_gasto: 1540, ultima_visita: hojeISO() },
  { id: 9, id_empresa: 2, nome: 'Andrea Cuéllar Banegas', telefone: '+591 7634-5678', email: 'andrea.cuellar@gmail.com', created_at: '2024-04-12', total_agendamentos: 11, total_gasto: 2780, ultima_visita: '2024-11-26' },
  { id: 10, id_empresa: 2, nome: 'Maria René Moreno', telefone: '+591 7556-7890', email: 'maria.rene@gmail.com', created_at: '2024-05-08', total_agendamentos: 5, total_gasto: 950, ultima_visita: '2024-11-22' },
];

export const DADOS_INICIAIS_CATEGORIAS_SERVICO: CategoriaServico[] = [
  // ── Barbearia (Empresa 1)
  { id: 1, id_empresa: 1, nome: 'Corte & Estilo', icone: '✂️' },
  { id: 2, id_empresa: 1, nome: 'Barba & Afeitado', icone: '🪒' },
  { id: 3, id_empresa: 1, nome: 'Combos Especiales', icone: '⚡' },
  { id: 4, id_empresa: 1, nome: 'Estética & Spa Masculino', icone: '✨' },

  // ── Salão de Beleza (Empresa 2)
  { id: 5, id_empresa: 2, nome: 'Cabello & Colorimetría', icone: '💇‍♀️' },
  { id: 6, id_empresa: 2, nome: 'Spa de Uñas & Manicure', icone: '💅' },
  { id: 7, id_empresa: 2, nome: 'Maquillaje & Peinados', icone: '💄' },
  { id: 8, id_empresa: 2, nome: 'Estética Facial & Mirada', icone: '👁️' },
];

export const DADOS_INICIAIS_SERVICOS: Servico[] = [
  // ── Barbearia (Empresa 1)
  {
    id: 1,
    id_empresa: 1,
    id_categoria: 1,
    nome: 'Corte Clásico Caballero',
    categoria: 'Corte & Estilo',
    descricao: 'Corte tradicional de caballero a tijera y máquina con lavado, peinado y styling profesional.',
    preco: 60,
    duracao_minutos: 35,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=500&q=70',
  },
  {
    id: 2,
    id_empresa: 1,
    id_categoria: 1,
    nome: 'Degradé Fade & Texturizado',
    categoria: 'Corte & Estilo',
    descricao: 'Fade de alta precisión (Low, Mid o High Fade) con texturizado superior y navaja en contornos.',
    preco: 70,
    duracao_minutos: 45,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=500&q=70',
  },
  {
    id: 3,
    id_empresa: 1,
    id_categoria: 2,
    nome: 'Ritual de Barba con Toalla Caliente',
    categoria: 'Barba & Afeitado',
    descricao: 'Modelado de barba con aceites esenciales, toallas calientes aromáticas y afeitado a navaja clásica.',
    preco: 50,
    duracao_minutos: 30,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1570158268183-d296b2892211?w=500&q=70',
  },
  {
    id: 4,
    id_empresa: 1,
    id_categoria: 3,
    nome: 'Combo Imperial (Corte + Barba + Exfoliación)',
    categoria: 'Combos Especiales',
    descricao: 'El servicio completo: corte degradé de autor, ritual de barba con toalla caliente y exfoliación facial revitalizante.',
    preco: 110,
    duracao_minutos: 70,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1493256338651-d82f7acb2b38?w=500&q=70',
  },
  {
    id: 5,
    id_empresa: 1,
    id_categoria: 2,
    nome: 'Perfilado de Barba & Navaja Libre',
    categoria: 'Barba & Afeitado',
    descricao: 'Delineado nítido de mejillas y cuello con navaja desinfectada y gel transparente calmante.',
    preco: 35,
    duracao_minutos: 20,
    comissao_percentual: 45,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1517832606589-71578648227b?w=500&q=70',
  },
  {
    id: 6,
    id_empresa: 1,
    id_categoria: 4,
    nome: 'Camuflaje de Canas / Pigmentación',
    categoria: 'Estética & Spa Masculino',
    descricao: 'Cobertura sutil y natural de canas en barba o cabello en solo 15 minutos sin efecto rojizo.',
    preco: 80,
    duracao_minutos: 40,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&q=70',
  },
  {
    id: 7,
    id_empresa: 1,
    id_categoria: 4,
    nome: 'Limpieza Facial Profunda Black Mask',
    categoria: 'Estética & Spa Masculino',
    descricao: 'Extracción de impurezas, vapor de ozono y mascarilla de carbón activado peel-off.',
    preco: 45,
    duracao_minutos: 25,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1512290900672-1f4f03d5500e?w=500&q=70',
  },
  {
    id: 8,
    id_empresa: 1,
    id_categoria: 4,
    nome: 'Alisado de Keratina Masculina Antifrizz',
    categoria: 'Estética & Spa Masculino',
    descricao: 'Tratamiento alisador termoactivo que reduce volumen y elimina el encrespamiento por hasta 3 meses.',
    preco: 120,
    duracao_minutos: 60,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&q=70',
  },
  {
    id: 9,
    id_empresa: 1,
    id_categoria: 1,
    nome: 'Corte Infantil Caballero',
    categoria: 'Corte & Estilo',
    descricao: 'Atención paciente y divertida para niños de hasta 12 años con acabado moderno.',
    preco: 50,
    duracao_minutos: 30,
    comissao_percentual: 45,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&q=70',
  },
  {
    id: 10,
    id_empresa: 1,
    id_categoria: 4,
    nome: 'Perfilado de Cejas con Navaja',
    categoria: 'Estética & Spa Masculino',
    descricao: 'Limpieza y definición anatómica de cejas masculinas respetando la línea natural.',
    preco: 25,
    duracao_minutos: 15,
    comissao_percentual: 45,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=500&q=70',
  },

  // ── Salão de Beleza (Empresa 2)
  {
    id: 11,
    id_empresa: 2,
    id_categoria: 5,
    nome: 'Balayage Iluminado & Matización Personalizada',
    categoria: 'Cabello & Colorimetría',
    descricao: 'Técnica francesa de aclarado a mano alzada para un degradado rubio suave, natural y radiante. Incluye matizador y protector Olaplex.',
    preco: 380,
    duracao_minutos: 180,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=500&q=70',
  },
  {
    id: 12,
    id_empresa: 2,
    id_categoria: 5,
    nome: 'Botóx Capilar Reconstructor con Ácido Hialurónico',
    categoria: 'Cabello & Colorimetría',
    descricao: 'Relleno de fibra capilar dañada por químicos. Aporta brillo espejo, nutrición intensa y elimina el frizz.',
    preco: 220,
    duracao_minutos: 90,
    comissao_percentual: 45,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500&q=70',
  },
  {
    id: 13,
    id_empresa: 2,
    id_categoria: 5,
    nome: 'Keratina Brasileña Orgánica Sin Formol',
    categoria: 'Cabello & Colorimetría',
    descricao: 'Alisado progresivo 100% orgánico con aminoácidos y aceite de argán. Lacio perfecto y sedoso de 3 a 5 meses.',
    preco: 350,
    duracao_minutos: 150,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=500&q=70',
  },
  {
    id: 14,
    id_empresa: 2,
    id_categoria: 5,
    nome: 'Corte y Cepillado Modelado con Ondas Glam',
    categoria: 'Cabello & Colorimetría',
    descricao: 'Diagnóstico visagista, corte de puntas o cambio de look, lavado spa y peinado con ondas estilo Hollywood.',
    preco: 90,
    duracao_minutos: 50,
    comissao_percentual: 45,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=500&q=70',
  },
  {
    id: 15,
    id_empresa: 2,
    id_categoria: 6,
    nome: 'Manicure Rusa & Esmaltado Semipermanente',
    categoria: 'Spa de Uñas & Manicure',
    descricao: 'Limpieza milimétrica de cutículas con torno diamantado y esmaltado en gel de larga duración (hasta 21 días).',
    preco: 95,
    duracao_minutos: 60,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=500&q=70',
  },
  {
    id: 16,
    id_empresa: 2,
    id_categoria: 6,
    nome: 'Uñas Esculpidas en Acrílico / Polygel',
    categoria: 'Spa de Uñas & Manicure',
    descricao: 'Extensión de uñas esculpidas con estructura perfecta, encapsulado o baby boomer según preferencia.',
    preco: 180,
    duracao_minutos: 100,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1632345031435-8727f6897d53?w=500&q=70',
  },
  {
    id: 17,
    id_empresa: 2,
    id_categoria: 6,
    nome: 'Spa de Pedicure Exfoliante con Parafina',
    categoria: 'Spa de Uñas & Manicure',
    descricao: 'Remoción de durezas, exfoliación con sales marinas, mascarilla de parafina caliente hidratante y esmaltado.',
    preco: 85,
    duracao_minutos: 50,
    comissao_percentual: 45,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?w=500&q=70',
  },
  {
    id: 18,
    id_empresa: 2,
    id_categoria: 7,
    nome: 'Maquillaje Social de Alta Definición',
    categoria: 'Maquillaje & Peinados',
    descricao: 'Maquillaje profesional blindado a prueba de lágrimas y calor con pestañas postizas incluidas. Ideal bodas y galas.',
    preco: 220,
    duracao_minutos: 60,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=500&q=70',
  },
  {
    id: 19,
    id_empresa: 2,
    id_categoria: 7,
    nome: 'Peinado para Bodas y Graduaciones',
    categoria: 'Maquillaje & Peinados',
    descricao: 'Recogidos sofisticados, semirrecogidos románticos o trenzas elaboradas con fijación de 24 horas.',
    preco: 160,
    duracao_minutos: 60,
    comissao_percentual: 45,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=500&q=70',
  },
  {
    id: 20,
    id_empresa: 2,
    id_categoria: 8,
    nome: 'Lifting de Pestañas & Laminado de Cejas',
    categoria: 'Estética Facial & Mirada',
    descricao: 'Curvatura natural de pestañas con tinte negro intenso y nutrición de keratina, más laminado y diseño de cejas.',
    preco: 130,
    duracao_minutos: 55,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1583001809873-a128495da465?w=500&q=70',
  },
  {
    id: 21,
    id_empresa: 2,
    id_categoria: 8,
    nome: 'Limpieza Facial Profunda con Hidrodermoabrasión',
    categoria: 'Estética Facial & Mirada',
    descricao: 'Renovación celular profunda no invasiva con succión de impurezas e infusión de sérums antioxidantes con ácido hialurónico.',
    preco: 190,
    duracao_minutos: 75,
    comissao_percentual: 50,
    ativo: true,
    imagem_url: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=500&q=70',
  },
];

export const DADOS_INICIAIS_CATEGORIAS_PRODUTO: CategoriaProduto[] = [
  // Barbearia
  { id: 1, id_empresa: 1, nome: 'Finalizadores & Pomadas' },
  { id: 2, id_empresa: 1, nome: 'Cuidado de Barba' },
  { id: 3, id_empresa: 1, nome: 'Shampoos & Tónicos' },

  // Salão de Beleza
  { id: 4, id_empresa: 2, nome: 'Tratamientos Capilares' },
  { id: 5, id_empresa: 2, nome: 'Shampoos & Máscaras' },
  { id: 6, id_empresa: 2, nome: 'Uñas & Cuidado Facial' },
];

export const DADOS_INICIAIS_PRODUTOS: Produto[] = [
  // ── Barbearia (Empresa 1)
  {
    id: 1,
    id_empresa: 1,
    id_categoria: 1,
    nome: 'Cera Fijadora Efecto Mate 100g',
    categoria_nome: 'Finalizadores & Pomadas',
    preco_custo: 38,
    preco_venda: 85,
    estoque_atual: 24,
    estoque_minimo: 5,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Fijación fuerte y acabado mate seco sin brillo ni residuos. Ideal para texturizados y peinados modernos.',
    foto_url: 'https://images.unsplash.com/photo-1614159102929-2a6f2b5d1e7a?w=400&q=60',
  },
  {
    id: 2,
    id_empresa: 1,
    id_categoria: 1,
    nome: 'Pomada Modeladora Brillo Fuerte 120g',
    categoria_nome: 'Finalizadores & Pomadas',
    preco_custo: 42,
    preco_venda: 90,
    estoque_atual: 18,
    estoque_minimo: 4,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Pomada a base de agua con brillo clásico para peinados pompadour y raya al costado elegante.',
    foto_url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&q=60',
  },
  {
    id: 3,
    id_empresa: 1,
    id_categoria: 2,
    nome: 'Aceite Nutritivo para Barba con Argán & Jojoba 30ml',
    categoria_nome: 'Cuidado de Barba',
    preco_custo: 32,
    preco_venda: 75,
    estoque_atual: 15,
    estoque_minimo: 4,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Hidrata, suaviza el vello áspero y elimina la picazón en la piel debajo de la barba.',
    foto_url: 'https://images.unsplash.com/photo-1612831455548-cf35afd2a4c8?w=400&q=60',
  },
  {
    id: 4,
    id_empresa: 1,
    id_categoria: 3,
    nome: 'Tónico Estimulante Minoxidil 5% Capilar y Barba 60ml',
    categoria_nome: 'Shampoos & Tónicos',
    preco_custo: 65,
    preco_venda: 130,
    estoque_atual: 16,
    estoque_minimo: 5,
    comissao_venda_percentual: 12,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Estimula el crecimiento de folículos en áreas poco pobladas de barba y combate la caída del cabello.',
    foto_url: 'https://images.unsplash.com/photo-1608248597359-0026e6e22f25?w=400&q=60',
  },
  {
    id: 5,
    id_empresa: 1,
    id_categoria: 3,
    nome: 'Shampoo Anticaída & Fortalecedor con Biotina 300ml',
    categoria_nome: 'Shampoos & Tónicos',
    preco_custo: 45,
    preco_venda: 95,
    estoque_atual: 30,
    estoque_minimo: 6,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: false,
    descricao: 'Limpia profundamente el cuero cabelludo, fortalece la raíz capilar y aporta densidad.',
    foto_url: 'https://images.unsplash.com/photo-1626808642875-0aa545482dfb?w=400&q=60',
  },
  {
    id: 6,
    id_empresa: 1,
    id_categoria: 2,
    nome: 'Bálsamo Post-Afeitado Ice Menthol 150ml',
    categoria_nome: 'Cuidado de Barba',
    preco_custo: 28,
    preco_venda: 65,
    estoque_atual: 20,
    estoque_minimo: 4,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: false,
    descricao: 'Sensación refrescante instantánea tras el afeitado, desinflama y previene vellos encarnados.',
    foto_url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400&q=60',
  },
  {
    id: 7,
    id_empresa: 1,
    id_categoria: 1,
    nome: 'Peine de Madera de Sándalo Antiestático',
    categoria_nome: 'Finalizadores & Pomadas',
    preco_custo: 15,
    preco_venda: 40,
    estoque_atual: 25,
    estoque_minimo: 5,
    comissao_venda_percentual: 15,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: false,
    descricao: 'Madera natural que no genera estática, desenreda suavemente y distribuye aceites naturales.',
    foto_url: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&q=60',
  },

  // ── Salão de Beleza (Empresa 2)
  {
    id: 8,
    id_empresa: 2,
    id_categoria: 4,
    nome: 'Mascarilla Reconstructora Olaplex Nº8 Bond Intense 100ml',
    categoria_nome: 'Tratamientos Capilares',
    preco_custo: 150,
    preco_venda: 260,
    estoque_atual: 14,
    estoque_minimo: 4,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Mascarilla capilar altamente concentrada que aporta 2x más brillo, 4x más hidratación y 6x más suavidad.',
    foto_url: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=400&q=60',
  },
  {
    id: 9,
    id_empresa: 2,
    id_categoria: 4,
    nome: 'Sérum Óleo Reparador de Puntas con Argán & Macadamia 50ml',
    categoria_nome: 'Tratamientos Capilares',
    preco_custo: 50,
    preco_venda: 110,
    estoque_atual: 20,
    estoque_minimo: 5,
    comissao_venda_percentual: 12,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Sella puntas abiertas, combate el encrespamiento y deja un tacto aterciopelado con brillo luminoso.',
    foto_url: 'https://images.unsplash.com/photo-1608248597249-c976906e61f3?w=400&q=60',
  },
  {
    id: 10,
    id_empresa: 2,
    id_categoria: 4,
    nome: 'Protector Térmico & Escudo Antifrizz 200ml',
    categoria_nome: 'Tratamientos Capilares',
    preco_custo: 42,
    preco_venda: 95,
    estoque_atual: 25,
    estoque_minimo: 5,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Protege contra planchas y secadores hasta 230°C con filtro UV para cuidar cabellos decolorados.',
    foto_url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400&q=60',
  },
  {
    id: 11,
    id_empresa: 2,
    id_categoria: 5,
    nome: 'Kit Shampoo + Acondicionador Post-Color sin Sulfatos 300ml',
    categoria_nome: 'Shampoos & Máscaras',
    preco_custo: 95,
    preco_venda: 195,
    estoque_atual: 18,
    estoque_minimo: 4,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: true,
    descricao: 'Prolonga el color y los matices del balayage hasta por 8 semanas evitando el deslave.',
    foto_url: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=400&q=60',
  },
  {
    id: 12,
    id_empresa: 2,
    id_categoria: 6,
    nome: 'Aceite Nutritivo Regenerador de Cutículas con Vitamina E',
    categoria_nome: 'Uñas & Cuidado Facial',
    preco_custo: 22,
    preco_venda: 55,
    estoque_atual: 30,
    estoque_minimo: 6,
    comissao_venda_percentual: 15,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: false,
    descricao: 'Nutre la matriz ungueal, revitaliza cutículas secas y prolonga el acabado del esmaltado ruso.',
    foto_url: 'https://images.unsplash.com/photo-1617897903246-719242758050?w=400&q=60',
  },
  {
    id: 13,
    id_empresa: 2,
    id_categoria: 6,
    nome: 'Mascarilla Hidratante Facial con Ácido Hialurónico y Colágeno',
    categoria_nome: 'Uñas & Cuidado Facial',
    preco_custo: 38,
    preco_venda: 85,
    estoque_atual: 22,
    estoque_minimo: 4,
    comissao_venda_percentual: 12,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: false,
    descricao: 'Efecto lifting flash tensor instantáneo que rellena líneas de expresión e hidrata en profundidad.',
    foto_url: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&q=60',
  },
  {
    id: 14,
    id_empresa: 2,
    id_categoria: 4,
    nome: 'Spray Fijador Luminoso Extra Fuerte 300ml',
    categoria_nome: 'Tratamientos Capilares',
    preco_custo: 40,
    preco_venda: 90,
    estoque_atual: 16,
    estoque_minimo: 4,
    comissao_venda_percentual: 10,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: false,
    descricao: 'Fijación de peinados de novia sin dejar sensación pegajosa, fácil de cepillar al final del día.',
    foto_url: 'https://images.unsplash.com/photo-1598452963314-b09f397a5c48?w=400&q=60',
  },
  {
    id: 15,
    id_empresa: 2,
    id_categoria: 6,
    nome: 'Crema Nutritiva de Manos con Manteca de Karité 75ml',
    categoria_nome: 'Uñas & Cuidado Facial',
    preco_custo: 18,
    preco_venda: 45,
    estoque_atual: 28,
    estoque_minimo: 5,
    comissao_venda_percentual: 15,
    disponivel_loja: true,
    ativo: true,
    destaque_vitrine: false,
    descricao: 'Absorción rápida que protege contra resequedad sin dejar sensación grasa.',
    foto_url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=60',
  },
];

export const DADOS_INICIAIS_AGENDAMENTOS: Agendamento[] = [
  // ── Barbearia (Empresa 1)
  {
    id: 101,
    id_empresa: 1,
    id_cliente: 1,
    cliente_nome: 'Rodrigo Alcantara',
    cliente_telefone: '+591 7102-3456',
    id_profissional: 1,
    profissional_nome: 'Carlos "El Maestro" Mendoza',
    servicos_ids: [4],
    servicos_nomes: ['Combo Imperial (Corte + Barba + Exfoliación)'],
    data: hojeISO(),
    horario_inicio: '09:00',
    horario_fim: '10:10',
    valor_total: 110,
    status: 'confirmado',
    canal: 'whatsapp',
  },
  {
    id: 102,
    id_empresa: 1,
    id_cliente: 2,
    cliente_nome: 'Felipe Mendonça Gutierrez',
    cliente_telefone: '+591 7219-8765',
    id_profissional: 2,
    profissional_nome: 'Alejandro "Alex" Suárez',
    servicos_ids: [2],
    servicos_nomes: ['Degradé Fade & Texturizado'],
    data: hojeISO(),
    horario_inicio: '10:30',
    horario_fim: '11:15',
    valor_total: 70,
    status: 'agendado',
    canal: 'online',
  },
  {
    id: 103,
    id_empresa: 1,
    id_cliente: 3,
    cliente_nome: 'Carlos Eduardo Lima',
    cliente_telefone: '+591 7501-2398',
    id_profissional: 3,
    profissional_nome: 'Mateo Ribera',
    servicos_ids: [3],
    servicos_nomes: ['Ritual de Barba con Toalla Caliente'],
    data: hojeISO(),
    horario_inicio: '11:30',
    horario_fim: '12:00',
    valor_total: 50,
    status: 'agendado',
    canal: 'balcao',
  },
  {
    id: 104,
    id_empresa: 1,
    id_cliente: 4,
    cliente_nome: 'André Luiz Torres',
    cliente_telefone: '+591 7856-4123',
    id_profissional: 1,
    profissional_nome: 'Carlos "El Maestro" Mendoza',
    servicos_ids: [1],
    servicos_nomes: ['Corte Clássico Caballero'],
    data: hojeISO(),
    horario_inicio: '14:00',
    horario_fim: '14:35',
    valor_total: 60,
    status: 'concluido',
    canal: 'online',
  },
  {
    id: 105,
    id_empresa: 1,
    id_cliente: 5,
    cliente_nome: 'Marcelo Vieira Roca',
    cliente_telefone: '+591 7734-5612',
    id_profissional: 2,
    profissional_nome: 'Alejandro "Alex" Suárez',
    servicos_ids: [6],
    servicos_nomes: ['Camuflaje de Canas / Pigmentación'],
    data: hojeISO(),
    horario_inicio: '16:00',
    horario_fim: '16:40',
    valor_total: 80,
    status: 'agendado',
    canal: 'whatsapp',
  },

  // ── Salão de Beleza (Empresa 2)
  {
    id: 201,
    id_empresa: 2,
    id_cliente: 6,
    cliente_nome: 'Valeria Antelo Pinto',
    cliente_telefone: '+591 7605-4321',
    id_profissional: 4,
    profissional_nome: 'Sofía Valenzuela',
    servicos_ids: [11],
    servicos_nomes: ['Balayage Iluminado & Matización Personalizada'],
    data: hojeISO(),
    horario_inicio: '09:00',
    horario_fim: '12:00',
    valor_total: 380,
    status: 'confirmado',
    canal: 'whatsapp',
  },
  {
    id: 202,
    id_empresa: 2,
    id_cliente: 7,
    cliente_nome: 'Natalia Aguilera Chávez',
    cliente_telefone: '+591 7709-8123',
    id_profissional: 6,
    profissional_nome: 'Luciana Ortiz',
    servicos_ids: [15],
    servicos_nomes: ['Manicure Rusa & Esmaltado Semipermanente'],
    data: hojeISO(),
    horario_inicio: '10:30',
    horario_fim: '11:30',
    valor_total: 95,
    status: 'agendado',
    canal: 'online',
  },
  {
    id: 203,
    id_empresa: 2,
    id_cliente: 8,
    cliente_nome: 'Gabriela Saucedo Justiniano',
    cliente_telefone: '+591 7812-3456',
    id_profissional: 5,
    profissional_nome: 'Mariana Justiniano',
    servicos_ids: [12],
    servicos_nomes: ['Botóx Capilar Reconstructor con Ácido Hialurónico'],
    data: hojeISO(),
    horario_inicio: '13:30',
    horario_fim: '15:00',
    valor_total: 220,
    status: 'concluido',
    canal: 'online',
  },
  {
    id: 204,
    id_empresa: 2,
    id_cliente: 9,
    cliente_nome: 'Andrea Cuéllar Banegas',
    cliente_telefone: '+591 7634-5678',
    id_profissional: 4,
    profissional_nome: 'Sofía Valenzuela',
    servicos_ids: [18],
    servicos_nomes: ['Maquillaje Social de Alta Definición'],
    data: hojeISO(),
    horario_inicio: '15:30',
    horario_fim: '16:30',
    valor_total: 220,
    status: 'agendado',
    canal: 'balcao',
  },
  {
    id: 205,
    id_empresa: 2,
    id_cliente: 10,
    cliente_nome: 'Maria René Moreno',
    cliente_telefone: '+591 7556-7890',
    id_profissional: 7,
    profissional_nome: 'Camila Vaca',
    servicos_ids: [20],
    servicos_nomes: ['Lifting de Pestañas & Laminado de Cejas'],
    data: hojeISO(),
    horario_inicio: '17:00',
    horario_fim: '17:55',
    valor_total: 130,
    status: 'agendado',
    canal: 'online',
  },
];

export const DADOS_INICIAIS_COMANDAS: Comanda[] = [
  // ── Barbearia (Empresa 1)
  {
    id: 41,
    id_empresa: 1,
    numero: 41,
    id_cliente: 4,
    cliente_nome: 'André Luiz Torres',
    id_agendamento: 104,
    itens: [
      {
        id: 'i1',
        tipo: 'servico',
        item_id: 1,
        nome: 'Corte Clásico Caballero',
        quantidade: 1,
        preco_unitario: 60,
        subtotal: 60,
        id_profissional: 1,
        profissional_nome: 'Carlos "El Maestro" Mendoza',
        comissao_percentual: 50,
      },
      {
        id: 'i2',
        tipo: 'produto',
        item_id: 1,
        nome: 'Cera Fijadora Efecto Mate 100g',
        quantidade: 1,
        preco_unitario: 85,
        subtotal: 85,
        comissao_percentual: 10,
      },
    ],
    subtotal: 145,
    desconto: 0,
    valor_total: 145,
    status: 'paga',
    dt_abertura: hojeISO(),
    dt_fechamento: hojeISO(),
    forma_pagamento: 'pix',
  },
  {
    id: 42,
    id_empresa: 1,
    numero: 42,
    id_cliente: 1,
    cliente_nome: 'Rodrigo Alcantara',
    id_agendamento: 101,
    itens: [
      {
        id: 'i3',
        tipo: 'servico',
        item_id: 4,
        nome: 'Combo Imperial (Corte + Barba + Exfoliación)',
        quantidade: 1,
        preco_unitario: 110,
        subtotal: 110,
        id_profissional: 1,
        profissional_nome: 'Carlos "El Maestro" Mendoza',
        comissao_percentual: 50,
      },
    ],
    subtotal: 110,
    desconto: 0,
    valor_total: 110,
    status: 'aberta',
    dt_abertura: hojeISO(),
  },

  // ── Salão de Beleza (Empresa 2)
  {
    id: 51,
    id_empresa: 2,
    numero: 51,
    id_cliente: 8,
    cliente_nome: 'Gabriela Saucedo Justiniano',
    id_agendamento: 203,
    itens: [
      {
        id: 's1',
        tipo: 'servico',
        item_id: 12,
        nome: 'Botóx Capilar Reconstructor con Ácido Hialurónico',
        quantidade: 1,
        preco_unitario: 220,
        subtotal: 220,
        id_profissional: 5,
        profissional_nome: 'Mariana Justiniano',
        comissao_percentual: 45,
      },
      {
        id: 's2',
        tipo: 'produto',
        item_id: 9,
        nome: 'Sérum Óleo Reparador de Puntas con Argán & Macadamia 50ml',
        quantidade: 1,
        preco_unitario: 110,
        subtotal: 110,
        comissao_percentual: 12,
      },
    ],
    subtotal: 330,
    desconto: 0,
    valor_total: 330,
    status: 'paga',
    dt_abertura: hojeISO(),
    dt_fechamento: hojeISO(),
    forma_pagamento: 'pix',
  },
  {
    id: 52,
    id_empresa: 2,
    numero: 52,
    id_cliente: 6,
    cliente_nome: 'Valeria Antelo Pinto',
    id_agendamento: 201,
    itens: [
      {
        id: 's3',
        tipo: 'servico',
        item_id: 11,
        nome: 'Balayage Iluminado & Matización Personalizada',
        quantidade: 1,
        preco_unitario: 380,
        subtotal: 380,
        id_profissional: 4,
        profissional_nome: 'Sofía Valenzuela',
        comissao_percentual: 50,
      },
    ],
    subtotal: 380,
    desconto: 0,
    valor_total: 380,
    status: 'aberta',
    dt_abertura: hojeISO(),
  },
];

export const DADOS_INICIAIS_COMISSOES: ContaComissao[] = [
  // ── Barbearia (Empresa 1)
  {
    id: 1,
    id_empresa: 1,
    id_profissional: 1,
    profissional_nome: 'Carlos "El Maestro" Mendoza',
    tipo: 'servico',
    descricao: 'Comisión - Servicio - Corte Clásico Caballero',
    valor_base: 60,
    percentual_comissao: 50,
    valor_comissao: 30.0,
    status: 'paga',
    data_criacao: hojeISO(),
    data_pagamento: hojeISO(),
    comanda_id: 41,
    cliente_nome: 'André Luiz Torres',
  },
  {
    id: 2,
    id_empresa: 1,
    id_profissional: 1,
    profissional_nome: 'Carlos "El Maestro" Mendoza',
    tipo: 'produto',
    descricao: 'Comisión - Venta - Cera Fijadora Efecto Mate 100g',
    valor_base: 85,
    percentual_comissao: 10,
    valor_comissao: 8.5,
    status: 'paga',
    data_criacao: hojeISO(),
    data_pagamento: hojeISO(),
    comanda_id: 41,
    cliente_nome: 'André Luiz Torres',
  },
  {
    id: 3,
    id_empresa: 1,
    id_profissional: 2,
    profissional_nome: 'Alejandro "Alex" Suárez',
    tipo: 'servico',
    descricao: 'Comisión - Servicio - Degradé Fade & Texturizado',
    valor_base: 70,
    percentual_comissao: 45,
    valor_comissao: 31.5,
    status: 'pendente',
    data_criacao: hojeISO(),
    cliente_nome: 'Felipe Mendonça Gutierrez',
  },
  {
    id: 4,
    id_empresa: 1,
    id_profissional: 3,
    profissional_nome: 'Mateo Ribera',
    tipo: 'servico',
    descricao: 'Comisión - Servicio - Ritual de Barba con Toalla Caliente',
    valor_base: 50,
    percentual_comissao: 45,
    valor_comissao: 22.5,
    status: 'pendente',
    data_criacao: hojeISO(),
    cliente_nome: 'Carlos Eduardo Lima',
  },

  // ── Salão de Beleza (Empresa 2)
  {
    id: 5,
    id_empresa: 2,
    id_profissional: 5,
    profissional_nome: 'Mariana Justiniano',
    tipo: 'servico',
    descricao: 'Comisión - Servicio - Botóx Capilar Reconstructor',
    valor_base: 220,
    percentual_comissao: 45,
    valor_comissao: 99.0,
    status: 'paga',
    data_criacao: hojeISO(),
    data_pagamento: hojeISO(),
    comanda_id: 51,
    cliente_nome: 'Gabriela Saucedo Justiniano',
  },
  {
    id: 6,
    id_empresa: 2,
    id_profissional: 5,
    profissional_nome: 'Mariana Justiniano',
    tipo: 'produto',
    descricao: 'Comisión - Venta - Sérum Óleo Reparador de Puntas',
    valor_base: 110,
    percentual_comissao: 12,
    valor_comissao: 13.2,
    status: 'paga',
    data_criacao: hojeISO(),
    data_pagamento: hojeISO(),
    comanda_id: 51,
    cliente_nome: 'Gabriela Saucedo Justiniano',
  },
  {
    id: 7,
    id_empresa: 2,
    id_profissional: 4,
    profissional_nome: 'Sofía Valenzuela',
    tipo: 'servico',
    descricao: 'Comisión - Servicio - Balayage Iluminado Premium',
    valor_base: 380,
    percentual_comissao: 50,
    valor_comissao: 190.0,
    status: 'pendente',
    data_criacao: hojeISO(),
    cliente_nome: 'Valeria Antelo Pinto',
  },
  {
    id: 8,
    id_empresa: 2,
    id_profissional: 6,
    profissional_nome: 'Luciana Ortiz',
    tipo: 'servico',
    descricao: 'Comisión - Servicio - Manicure Rusa & Nail Art',
    valor_base: 95,
    percentual_comissao: 50,
    valor_comissao: 47.5,
    status: 'pendente',
    data_criacao: hojeISO(),
    cliente_nome: 'Natalia Aguilera Chávez',
  },
];

export const DADOS_INICIAIS_FINANCEIRO: TransacaoFinanceira[] = [
  // Barbearia (Empresa 1)
  {
    id: 901,
    id_empresa: 1,
    tipo: 'receita',
    categoria: 'Serviços',
    descricao: 'Comanda #0041 - André Torres (Corte + Cera Mate)',
    valor: 145,
    data_vencimento: hojeISO(),
    data_pagamento: hojeISO(),
    status: 'pago',
    forma_pagamento: 'pix',
  },
  {
    id: 902,
    id_empresa: 1,
    tipo: 'despesa',
    categoria: 'Comissão',
    descricao: 'Liquidación de Comisión - Carlos Mendoza (Comanda #0041)',
    valor: 38.5,
    data_vencimento: hojeISO(),
    data_pagamento: hojeISO(),
    status: 'pago',
    forma_pagamento: 'pix',
  },
  {
    id: 903,
    id_empresa: 1,
    tipo: 'despesa',
    categoria: 'Produtos',
    descricao: 'Reposición Stock Ceras & Minoxidil 5%',
    valor: 320,
    data_vencimento: hojeISO(),
    status: 'pendente',
  },

  // Salão de Beleza (Empresa 2)
  {
    id: 904,
    id_empresa: 2,
    tipo: 'receita',
    categoria: 'Serviços',
    descricao: 'Comanda #0051 - Gabriela Saucedo (Botóx + Sérum Olaplex)',
    valor: 330,
    data_vencimento: hojeISO(),
    data_pagamento: hojeISO(),
    status: 'pago',
    forma_pagamento: 'pix',
  },
  {
    id: 905,
    id_empresa: 2,
    tipo: 'despesa',
    categoria: 'Comissão',
    descricao: 'Liquidación de Comisión - Mariana Justiniano (Comanda #0051)',
    valor: 112.2,
    data_vencimento: hojeISO(),
    data_pagamento: hojeISO(),
    status: 'pago',
    forma_pagamento: 'pix',
  },
  {
    id: 906,
    id_empresa: 2,
    tipo: 'despesa',
    categoria: 'Produtos',
    descricao: 'Compra Insumos Olaplex & Esmaltes en Gel',
    valor: 580,
    data_vencimento: hojeISO(),
    status: 'pendente',
  },
];

export const DADOS_INICIAIS_WHATSAPP: Record<number, WhatsAppConfig> = {
  1: {
    id_empresa: 1,
    habilitado: true,
    instancia_nome: 'imperio-barbershop',
    status_conexao: 'conectado',
    servidor_url: 'http://5.222.41.38:3010',
    api_key: '',
    session_name: 'default',
    template_confirmacao:
      'Olá {cliente}! 💈 Seu agendamento na *{empresa}* está confirmado.\n\n📅 Data: *{data}*\n⏰ Horário: *{horario}*\n✂️ Serviço: *{servico}*\n👤 Profissional: *{profissional}*\n\nAguardamos sua presença!',
    template_lembrete:
      'Olá {cliente}! 🔔 Lembramos do seu agendamento hoje em *{empresa}* às *{horario}* com *{profissional}*.\n\nNos vemos em breve!',
    template_pos_atendimento:
      'Obrigado pela visita, {cliente}! 🙏 Foi um prazer atendê-lo em *{empresa}*. Esperamos você novamente em breve!',
  },
  2: {
    id_empresa: 2,
    habilitado: true,
    instancia_nome: 'luminary-salon',
    status_conexao: 'desconectado',
    servidor_url: 'http://5.222.41.38:3010',
    api_key: '',
    session_name: 'empresa_2',
    template_confirmacao:
      'Olá {cliente}! ✨ Seu agendamento na *{empresa}* está confirmado.\n\n📅 Data: *{data}*\n⏰ Horário: *{horario}*\n💆‍♀️ Serviço: *{servico}*\n👤 Profissional: *{profissional}*\n\nEsperamos você!',
    template_lembrete:
      'Olá {cliente}! 🔔 Lembramos do seu horário hoje em *{empresa}* às *{horario}* com *{profissional}*.',
    template_pos_atendimento:
      'Obrigado pela visita, {cliente}! 💖 Foi um prazer cuidar de você em *{empresa}*!',
  },
};

export const DADOS_INICIAIS_LINKTREE: Record<number, LinktreeConfig> = {
  1: {
    id_empresa: 1,
    habilitado: true,
    titulo_bio: 'Imperio Barbershop & Spa Masculino',
    subtitulo_bio: '💈 Cortes • Fades • Barboterapia | Equipetrol - Santa Cruz de la Sierra',
    cor_fundo: '#242934',
    exibir_chave_pix: true,
    exibir_horarios: true,
    exibir_qrcode_mesa: true,
    links: [
      { id: 'l1', titulo: 'Agendar Cita Online', subtitulo: 'Elige tu barbero y tu horario ideal', url: '/agendar?empresa=1', icone: '📅', ativo: true, destaque: true },
      { id: 'l2', titulo: 'Nuestros Servicios & Precios (Bs.)', subtitulo: 'Catálogo completo de barbería y spa', url: '/vitrine?empresa=1', icone: '✂️', ativo: true, destaque: false },
      { id: 'l3', titulo: 'Tienda de Productos Profesionales', subtitulo: 'Ceras mate, aceites y minoxidil', url: '/loja?empresa=1', icone: '🛍️', ativo: true, destaque: false },
      { id: 'l4', titulo: 'Cómo Llegar (Google Maps)', subtitulo: 'Av. San Martín #1550, Equipetrol', url: 'https://maps.google.com/?q=Equipetrol+Santa+Cruz+de+la+Sierra+Bolivia', icone: '📍', ativo: true, destaque: false },
    ],
  },
  2: {
    id_empresa: 2,
    habilitado: true,
    titulo_bio: 'Luminary Studio & Salón de Belleza',
    subtitulo_bio: '✨ Balayage • Keratinas • Nail Art • Spa Facial | Las Palmas - Santa Cruz',
    cor_fundo: '#1d222e',
    exibir_chave_pix: true,
    exibir_horarios: true,
    exibir_qrcode_mesa: true,
    links: [
      { id: 's1', titulo: 'Reserva tu Cita de Belleza', subtitulo: 'Colorimetría, manicure y spa capilar', url: '/agendar?empresa=2', icone: '🌸', ativo: true, destaque: true },
      { id: 's2', titulo: 'Catálogo de Servicios & Procedimientos', subtitulo: 'Conoce todos nuestros tratamientos exclusivos', url: '/vitrine?empresa=2', icone: '💇‍♀️', ativo: true, destaque: false },
      { id: 's3', titulo: 'Boutique Capilar Olaplex & Kérastase', subtitulo: 'Compra productos profesionales en línea', url: '/loja?empresa=2', icone: '✨', ativo: true, destaque: false },
      { id: 's4', titulo: 'Ubicación en Las Palmas', subtitulo: 'Calle Las Palmas esq. René Moreno #320', url: 'https://maps.google.com/?q=Las+Palmas+Santa+Cruz+de+la+Sierra+Bolivia', icone: '📍', ativo: true, destaque: false },
    ],
  },
};

export const DADOS_INICIAIS_CAIXAS: CaixaSessao[] = [
  {
    id: 1,
    id_empresa: 1,
    status: 'aberto',
    data_abertura: hojeISO() + ' 08:30:00',
    saldo_inicial: 200,
    total_dinheiro: 150,
    total_pix: 280,
    total_cartao_debito: 120,
    total_cartao_credito: 190,
    total_sangrias: 40,
    total_suprimentos: 0,
    observacao: 'Fondo de cambio inicial en bolivianos',
  },
  {
    id: 2,
    id_empresa: 2,
    status: 'aberto',
    data_abertura: hojeISO() + ' 09:00:00',
    saldo_inicial: 300,
    total_dinheiro: 220,
    total_pix: 450,
    total_cartao_debito: 180,
    total_cartao_credito: 350,
    total_sangrias: 50,
    total_suprimentos: 0,
    observacao: 'Caja del día salón principal',
  },
];

// ─── Estado Multi-Tenant ─────────────────────────────────────────────────────

interface StoreState {
  empresaAtivaId: number;
  empresas: Empresa[];
  profissionais: Profissional[];
  clientes: Cliente[];
  categoriasServico: CategoriaServico[];
  servicos: Servico[];
  categoriasProduto: CategoriaProduto[];
  produtos: Produto[];
  agendamentos: Agendamento[];
  comandas: Comanda[];
  financeiro: TransacaoFinanceira[];
  comissoes: ContaComissao[];
  caixas: CaixaSessao[];
  movimentacoesCaixa: MovimentacaoCaixa[];
  whatsapp: Record<number, WhatsAppConfig>;
  linktree: Record<number, LinktreeConfig>;
}

const STORAGE_KEY = 'agendgest_state_v3';

// ─── Store Class ─────────────────────────────────────────────────────────────

class AgendgestStore {
  private state: StoreState;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.state = this.hidratar();
  }

  private hidratar(): StoreState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        return {
          empresaAtivaId: parsed.empresaAtivaId || 1,
          empresas: parsed.empresas && parsed.empresas.length > 0 ? parsed.empresas : DADOS_INICIAIS_EMPRESAS,
          profissionais: parsed.profissionais && parsed.profissionais.length > 0 ? parsed.profissionais : DADOS_INICIAIS_PROFISSIONAIS,
          clientes: parsed.clientes && parsed.clientes.length > 0 ? parsed.clientes : DADOS_INICIAIS_CLIENTES,
          categoriasServico: parsed.categoriasServico && parsed.categoriasServico.length > 0 ? parsed.categoriasServico : DADOS_INICIAIS_CATEGORIAS_SERVICO,
          servicos: parsed.servicos && parsed.servicos.length > 0 ? parsed.servicos : DADOS_INICIAIS_SERVICOS,
          categoriasProduto: parsed.categoriasProduto && parsed.categoriasProduto.length > 0 ? parsed.categoriasProduto : DADOS_INICIAIS_CATEGORIAS_PRODUTO,
          produtos: parsed.produtos && parsed.produtos.length > 0 ? parsed.produtos : DADOS_INICIAIS_PRODUTOS,
          agendamentos: parsed.agendamentos && parsed.agendamentos.length > 0 ? parsed.agendamentos : DADOS_INICIAIS_AGENDAMENTOS,
          comandas: parsed.comandas && parsed.comandas.length > 0 ? parsed.comandas : DADOS_INICIAIS_COMANDAS,
          financeiro: parsed.financeiro && parsed.financeiro.length > 0 ? parsed.financeiro : DADOS_INICIAIS_FINANCEIRO,
          comissoes: parsed.comissoes && parsed.comissoes.length > 0 ? parsed.comissoes : DADOS_INICIAIS_COMISSOES,
          caixas: parsed.caixas && parsed.caixas.length > 0 ? parsed.caixas : DADOS_INICIAIS_CAIXAS,
          movimentacoesCaixa: parsed.movimentacoesCaixa || [],
          whatsapp: parsed.whatsapp || DADOS_INICIAIS_WHATSAPP,
          linktree: parsed.linktree || DADOS_INICIAIS_LINKTREE,
        };
      }
    } catch {
      // ignore
    }

    return {
      empresaAtivaId: 1,
      empresas: DADOS_INICIAIS_EMPRESAS,
      profissionais: DADOS_INICIAIS_PROFISSIONAIS,
      clientes: DADOS_INICIAIS_CLIENTES,
      categoriasServico: DADOS_INICIAIS_CATEGORIAS_SERVICO,
      servicos: DADOS_INICIAIS_SERVICOS,
      categoriasProduto: DADOS_INICIAIS_CATEGORIAS_PRODUTO,
      produtos: DADOS_INICIAIS_PRODUTOS,
      agendamentos: DADOS_INICIAIS_AGENDAMENTOS,
      comandas: DADOS_INICIAIS_COMANDAS,
      financeiro: DADOS_INICIAIS_FINANCEIRO,
      comissoes: DADOS_INICIAIS_COMISSOES,
      caixas: DADOS_INICIAIS_CAIXAS,
      movimentacoesCaixa: [],
      whatsapp: DADOS_INICIAIS_WHATSAPP,
      linktree: DADOS_INICIAIS_LINKTREE,
    };
  }

  private salvar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore
    }
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  // ─── Multi-Tenant Getters & Setters ──────────────────────────────────────────

  public getEmpresaIdAtiva = (): number => this.state.empresaAtivaId || 1;

  public setEmpresaAtiva = (id: number) => {
    this.state.empresaAtivaId = id;
    this.salvar();
  };

  public getEmpresas = (): Empresa[] => this.state.empresas;

  public getEmpresa = (id?: number): Empresa => {
    const targetId = id || this.state.empresaAtivaId || 1;
    return this.state.empresas.find((e) => e.id === targetId) || this.state.empresas[0];
  };

  public updateEmpresa(dados: Partial<Empresa>, id?: number) {
    const targetId = id || this.state.empresaAtivaId || 1;
    const idx = this.state.empresas.findIndex((e) => e.id === targetId);
    if (idx !== -1) {
      this.state.empresas[idx] = { ...this.state.empresas[idx], ...dados };
      this.salvar();
    }
  }

  // ─── Entidades Filtradas por Empresa ─────────────────────────────────────────

  public getProfissionais = (empresaId?: number): Profissional[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.profissionais.filter((p) => p.id_empresa === targetId);
  };

  public getClientes = (empresaId?: number): Cliente[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.clientes.filter((c) => c.id_empresa === targetId);
  };

  public getCategoriasServico = (empresaId?: number): CategoriaServico[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.categoriasServico.filter((c) => c.id_empresa === targetId);
  };

  public getServicos = (empresaId?: number): Servico[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.servicos.filter((s) => s.id_empresa === targetId);
  };

  public getCategoriasProduto = (empresaId?: number): CategoriaProduto[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.categoriasProduto.filter((c) => c.id_empresa === targetId);
  };

  public getProdutos = (empresaId?: number): Produto[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.produtos.filter((p) => p.id_empresa === targetId);
  };

  public getAgendamentos = (empresaId?: number): Agendamento[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.agendamentos.filter((a) => a.id_empresa === targetId);
  };

  public getComandas = (empresaId?: number): Comanda[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.comandas.filter((c) => c.id_empresa === targetId);
  };

  public getFinanceiro = (empresaId?: number): TransacaoFinanceira[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.financeiro.filter((f) => f.id_empresa === targetId);
  };

  public getTransacoes = (empresaId?: number): TransacaoFinanceira[] => {
    return this.getFinanceiro(empresaId);
  };

  public getComissoes = (empresaId?: number, idProfissional?: number, status?: 'pendente' | 'paga'): ContaComissao[] => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    let list = this.state.comissoes.filter((c) => c.id_empresa === targetId);
    if (idProfissional) list = list.filter((c) => c.id_profissional === idProfissional);
    if (status) list = list.filter((c) => c.status === status);
    return list;
  };

  public getWhatsAppConfig = (empresaId?: number): WhatsAppConfig => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return (
      this.state.whatsapp[targetId] || {
        id_empresa: targetId,
        habilitado: true,
        instancia_nome: `empresa-${targetId}`,
        status_conexao: 'desconectado',
        servidor_url: 'http://5.222.41.38:3010',
        // A chave da API do WAHA é injetada pelo servidor no proxy /api/waha.
        // O cliente nunca a conhece — por isso fica vazia aqui.
        api_key: '',
        session_name: targetId === 1 ? 'default' : `empresa_${targetId}`,
        template_confirmacao: 'Olá {cliente}! Seu agendamento em {empresa} está confirmado para {data} às {horario}.',
        template_lembrete: 'Olá {cliente}! Lembrete do seu horário hoje em {empresa} às {horario}.',
        template_pos_atendimento: 'Obrigado pela visita, {cliente}! Esperamos você novamente em {empresa}.',
      }
    );
  };

  public getLinktreeConfig = (empresaId?: number): LinktreeConfig => {
    const targetId = empresaId || this.state.empresaAtivaId || 1;
    return (
      this.state.linktree[targetId] || {
        id_empresa: targetId,
        habilitado: true,
        titulo_bio: this.getEmpresa(targetId).nome,
        subtitulo_bio: this.getEmpresa(targetId).bio,
        cor_fundo: '#242934',
        exibir_chave_pix: true,
        exibir_horarios: true,
        exibir_qrcode_mesa: true,
        links: [],
      }
    );
  };

  // ─── Mutações ────────────────────────────────────────────────────────────────

  public addProfissional(dados: Omit<Profissional, 'id' | 'id_empresa'>, empresaId?: number): Profissional {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const novo: Profissional = { ...dados, id: Date.now(), id_empresa: empId };
    this.state.profissionais.push(novo);
    this.salvar();
    return novo;
  }

  public updateProfissional(id: number, dados: Partial<Profissional>) {
    const idx = this.state.profissionais.findIndex((p) => p.id === id);
    if (idx !== -1) {
      this.state.profissionais[idx] = { ...this.state.profissionais[idx], ...dados };
      this.salvar();
    }
  }

  public deleteProfissional(id: number) {
    this.state.profissionais = this.state.profissionais.filter((p) => p.id !== id);
    this.salvar();
  }

  public addCliente(dados: Omit<Cliente, 'id' | 'id_empresa' | 'created_at'>, empresaId?: number): Cliente {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const novo: Cliente = { ...dados, id: Date.now(), id_empresa: empId, created_at: hojeISO() };
    this.state.clientes.push(novo);
    this.salvar();
    return novo;
  }

  public updateCliente(id: number, dados: Partial<Cliente>) {
    const idx = this.state.clientes.findIndex((c) => c.id === id);
    if (idx !== -1) {
      this.state.clientes[idx] = { ...this.state.clientes[idx], ...dados };
      this.salvar();
    }
  }

  public addServico(dados: Omit<Servico, 'id' | 'id_empresa'>, empresaId?: number): Servico {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const novo: Servico = { ...dados, id: Date.now(), id_empresa: empId };
    this.state.servicos.push(novo);
    this.salvar();
    return novo;
  }

  public updateServico(id: number, dados: Partial<Servico>) {
    const idx = this.state.servicos.findIndex((s) => s.id === id);
    if (idx !== -1) {
      this.state.servicos[idx] = { ...this.state.servicos[idx], ...dados };
      this.salvar();
    }
  }

  public deleteServico(id: number) {
    this.state.servicos = this.state.servicos.filter((s) => s.id !== id);
    this.salvar();
  }

  public addProduto(dados: Omit<Produto, 'id' | 'id_empresa'>, empresaId?: number): Produto {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const novo: Produto = { ...dados, id: Date.now(), id_empresa: empId };
    this.state.produtos.push(novo);
    this.salvar();
    return novo;
  }

  public updateProduto(id: number, dados: Partial<Produto>) {
    const idx = this.state.produtos.findIndex((p) => p.id === id);
    if (idx !== -1) {
      this.state.produtos[idx] = { ...this.state.produtos[idx], ...dados };
      this.salvar();
    }
  }

  public deleteProduto(id: number) {
    this.state.produtos = this.state.produtos.filter((p) => p.id !== id);
    this.salvar();
  }

  public verificarDisponibilidadeHorario(
    profissionalId: number,
    data: string,
    horarioInicio: string,
    duracaoMinutos: number = 30,
    excluirAgendamentoId?: number,
    empresaId?: number
  ): { disponivel: boolean; motivo?: string } {
    const empId = empresaId || this.state.empresaAtivaId || 1;

    // 1. Bloqueia agendamento em datas ou horários que já passaram
    if (isHorarioPassado(data, horarioInicio)) {
      return {
        disponivel: false,
        motivo: 'Este horário já passou. Por favor escolha um horário futuro.',
      };
    }

    const horarioFim = this.calcularHorarioFim(horarioInicio, duracaoMinutos);

    // 2. Bloqueia conflito de horários (sobreposição de agenda do profissional)
    const conflito = this.state.agendamentos.find(
      (a) =>
        a.id_empresa === empId &&
        a.id_profissional === profissionalId &&
        a.data === data &&
        a.status !== 'cancelado' &&
        (excluirAgendamentoId ? a.id !== excluirAgendamentoId : true) &&
        horarioInicio < (a.horario_fim || a.horario_inicio) &&
        horarioFim > a.horario_inicio
    );

    if (conflito) {
      return {
        disponivel: false,
        motivo: `Horário indisponível! O profissional já possui atendimento marcado das ${conflito.horario_inicio} às ${conflito.horario_fim || conflito.horario_inicio}.`,
      };
    }

    return { disponivel: true };
  }

  public getHorariosDisponiveisComStatus(
    profissionalId: number,
    data: string,
    duracaoMinutos: number = 30,
    empresaId?: number
  ): { horario: string; disponivel: boolean; motivo?: string }[] {
    const grade = [
      '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
      '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
      '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
      '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00',
    ];

    return grade.map((h) => {
      const status = this.verificarDisponibilidadeHorario(
        profissionalId,
        data,
        h,
        duracaoMinutos,
        undefined,
        empresaId
      );
      return {
        horario: h,
        disponivel: status.disponivel,
        motivo: status.motivo,
      };
    });
  }

  public addAgendamento(
    dados: Omit<Agendamento, 'id' | 'id_empresa' | 'created_at'>,
    empresaId?: number
  ): Agendamento | null {
    const empId = empresaId || this.state.empresaAtivaId || 1;

    // Calcular duração aproximada em minutos
    let duracaoMinutos = 30;
    if (dados.horario_inicio && dados.horario_fim) {
      const [hi, mi] = dados.horario_inicio.split(':').map(Number);
      const [hf, mf] = dados.horario_fim.split(':').map(Number);
      const diff = (hf * 60 + mf) - (hi * 60 + mi);
      if (diff > 0) duracaoMinutos = diff;
    }

    const disp = this.verificarDisponibilidadeHorario(
      dados.id_profissional,
      dados.data,
      dados.horario_inicio,
      duracaoMinutos,
      undefined,
      empId
    );
    if (!disp.disponivel) return null;

    const novo: Agendamento = {
      ...dados,
      id: Date.now(),
      id_empresa: empId,
      created_at: new Date().toISOString(),
    };
    this.state.agendamentos.push(novo);
    this.salvar();
    return novo;
  }

  public updateStatusAgendamento(id: number, status: StatusAgendamento) {
    const idx = this.state.agendamentos.findIndex((a) => a.id === id);
    if (idx !== -1) {
      this.state.agendamentos[idx].status = status;
      this.salvar();
    }
  }

  /**
   * Cancela um agendamento e avisa cliente e profissional pelo WhatsApp.
   * A notificação é obrigatória nos dois lados — o cliente precisa saber que
   * perdeu a vaga e o profissional precisa liberar a agenda.
   */
  public async cancelarAgendamento(
    id: number,
    motivo?: string
  ): Promise<{ ok: boolean; status: string }> {
    const ag = this.state.agendamentos.find((a) => a.id === id);
    if (!ag) return { ok: false, status: 'Agendamento não encontrado' };

    if (ag.status === 'cancelado') {
      return { ok: false, status: 'Este agendamento já está cancelado.' };
    }

    ag.status = 'cancelado';
    this.salvar();

    const emp = this.getEmpresa(ag.id_empresa);
    const cfg = this.getWhatsAppConfig(ag.id_empresa);
    if (!cfg.habilitado) {
      return { ok: true, status: 'Agendamento cancelado. WhatsApp desabilitado neste estabelecimento.' };
    }

    const servicoNome =
      ag.servicos_nomes && ag.servicos_nomes.length > 0 ? ag.servicos_nomes.join(', ') : 'Serviço';
    const dataBr = ag.data.split('-').reverse().join('/');

    const baseCliente = `❌ *Agendamento cancelado — ${emp.nome}*\n\n` +
      `Olá ${ag.cliente_nome}, seu horário foi cancelado.\n\n` +
      `📅 Data: *${dataBr}*\n⏰ Horário: *${ag.horario_inicio}*\n` +
      `✂️ Serviço: *${servicoNome}*\n👤 Profissional: *${ag.profissional_nome}*` +
      (motivo ? `\n\n📝 Motivo: _${motivo}_` : '') +
      `\n\nFale com a gente para remarcar.`;

    const baseProfissional = `🚫 *Agendamento cancelado — ${emp.nome}*\n\n` +
      `O horário das *${ag.horario_inicio}* (${dataBr}) com *${ag.cliente_nome}* foi cancelado.` +
      (motivo ? `\n\n📝 Motivo: _${motivo}_` : '') +
      `\n\n📞 Cliente: ${ag.cliente_telefone || 'não informado'}`;

    const cliente = await this.notificarDuasPartes(ag, cfg, baseCliente, baseProfissional);
    return {
      ok: cliente.ok,
      status: `Agendamento cancelado. ${cliente.status}`,
    };
  }

  /**
   * Remarca um agendamento para nova data/horário e notifica cliente e
   * profissional. O agendamento original é cancelado e um novo é criado, o
   * que preserva o histórico dos dois lados da agenda.
   */
  public async remarcaAgendamento(
    id: number,
    novaData: string,
    novoHorario: string,
    novoHorarioFim?: string
  ): Promise<{ ok: boolean; status: string; agendamento?: Agendamento }> {
    const original = this.state.agendamentos.find((a) => a.id === id);
    if (!original) return { ok: false, status: 'Agendamento não encontrado' };

    if (original.status === 'cancelado') {
      return { ok: false, status: 'Não é possível remarcar um agendamento cancelado.' };
    }

    const duracaoMinutos = original.duracao_total_minutos ?? 30;
    const fim = novoHorarioFim || this.calcularHorarioFim(novoHorario, duracaoMinutos);

    // Valida o novo horário ANTES de mexer no original.
    const disp = this.verificarDisponibilidadeHorario(
      original.id_profissional,
      novaData,
      novoHorario,
      duracaoMinutos,
      undefined,
      original.id_empresa
    );
    if (!disp.disponivel) {
      return { ok: false, status: disp.motivo || 'Horário indisponível para remarcação.' };
    }

    const novo = this.addAgendamento(
      {
        id_cliente: original.id_cliente,
        cliente_nome: original.cliente_nome,
        cliente_telefone: original.cliente_telefone,
        id_profissional: original.id_profissional,
        profissional_nome: original.profissional_nome,
        servicos_ids: original.servicos_ids,
        servicos_nomes: original.servicos_nomes,
        data: novaData,
        horario_inicio: novoHorario,
        horario_fim: fim,
        valor_total: original.valor_total,
        duracao_total_minutos: duracaoMinutos,
        status: 'confirmado',
        canal: original.canal,
        observacao: `Remarcação do agendamento #${original.id}`,
      },
      original.id_empresa
    );

    if (!novo) {
      return { ok: false, status: 'Não foi possível remarcar para o novo horário.' };
    }

    // Original fica cancelado — o registro do horário antigo é preservado.
    original.status = 'cancelado';
    this.salvar();

    const emp = this.getEmpresa(original.id_empresa);
    const cfg = this.getWhatsAppConfig(original.id_empresa);
    const servicoNome =
      original.servicos_nomes && original.servicos_nomes.length > 0
        ? original.servicos_nomes.join(', ')
        : 'Serviço';

    const dataAntiga = original.data.split('-').reverse().join('/');
    const dataNova = novaData.split('-').reverse().join('/');

    const msgCliente = `🔄 *Seu horário foi remarcado — ${emp.nome}*\n\n` +
      `Olá ${original.cliente_nome}, seu agendamento mudou!\n\n` +
      `❌ Antes: *${dataAntiga}* às *${original.horario_inicio}*\n` +
      `✅ Agora: *${dataNova}* às *${novoHorario}*\n\n` +
      `✂️ Serviço: *${servicoNome}*\n👤 Profissional: *${original.profissional_nome}*\n\n` +
      `Obrigado pela compreensão!`;

    const msgProfissional = `🔄 *Agendamento remarcado — ${emp.nome}*\n\n` +
      `O horário com *${original.cliente_nome}* foi remarcado.\n\n` +
      `❌ Antes: *${dataAntiga}* às *${original.horario_inicio}*\n` +
      `✅ Agora: *${dataNova}* às *${novoHorario}*\n\n` +
      `✂️ Serviço: *${servicoNome}*\n📞 Cliente: ${original.cliente_telefone || 'não informado'}`;

    if (!cfg.habilitado) {
      return {
        ok: true,
        status: 'Agendamento remarcado. WhatsApp desabilitado neste estabelecimento.',
        agendamento: novo,
      };
    }

    const res = await this.notificarDuasPartes(original, cfg, msgCliente, msgProfissional);
    return {
      ok: res.ok,
      status: `Agendamento remarcado para ${dataNova} às ${novoHorario}. ${res.status}`,
      agendamento: novo,
    };
  }

  /**
   * Envia uma notificação para o cliente E para o profissional responsável de
   * um agendamento. Usado por confirmação, cancelamento e remarcação.
   */
  private async notificarDuasPartes(
    ag: Agendamento,
    cfg: WhatsAppConfig,
    msgCliente: string,
    msgProfissional: string
  ): Promise<{ ok: boolean; status: string }> {
    const profissional = this.state.profissionais.find(
      (p) => p.id === ag.id_profissional && p.id_empresa === ag.id_empresa
    );

    const { e164: clienteE164 } = normalizarTelefone(ag.cliente_telefone || '');
    let clienteOk = false;
    let clienteStatus = 'Telefone do cliente inválido';
    if (clienteE164) {
      const res = await enviarTextoWaha(cfg, ag.id_empresa, clienteE164, msgCliente);
      clienteOk = res.ok;
      clienteStatus = res.status;
    }

    const { e164: profE164 } = normalizarTelefone(profissional?.telefone || '');
    let profOk = false;
    let profStatus = 'Profissional sem telefone cadastrado';
    if (profE164) {
      const res = await enviarTextoWaha(cfg, ag.id_empresa, profE164, msgProfissional);
      profOk = res.ok;
      profStatus = res.status;
    }

    if (clienteOk && profOk) {
      return { ok: true, status: 'Notificação enviada para cliente e profissional!' };
    }
    if (clienteOk || profOk) {
      const partes = [
        clienteOk ? 'cliente' : `cliente (${clienteStatus})`,
        profOk ? 'profissional' : `profissional (${profStatus})`,
      ];
      return { ok: true, status: `Notificação enviada parcialmente: ${partes.join(' e ')}.` };
    }
    return {
      ok: false,
      status: `Falha no envio. Cliente: ${clienteStatus}. Profissional: ${profStatus}.`,
    };
  }

  public criarComanda(
    idCliente: number,
    clienteNome: string,
    idAgendamento?: number,
    empresaId?: number
  ): Comanda {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const comandasEmp = this.state.comandas.filter((c) => c.id_empresa === empId);
    const numero = comandasEmp.length > 0 ? Math.max(...comandasEmp.map((c) => c.numero)) + 1 : 1;

    const nova: Comanda = {
      id: Date.now(),
      id_empresa: empId,
      numero,
      id_cliente: idCliente,
      cliente_nome: clienteNome,
      id_agendamento: idAgendamento,
      itens: [],
      subtotal: 0,
      desconto: 0,
      valor_total: 0,
      status: 'aberta',
      dt_abertura: hojeISO(),
    };
    this.state.comandas.push(nova);
    this.salvar();
    return nova;
  }

  public adicionarItemComanda(
    comandaId: number,
    item: Omit<ComandaItem, 'id' | 'subtotal'>
  ) {
    const idx = this.state.comandas.findIndex((c) => c.id === comandaId);
    if (idx === -1) return;
    const c = this.state.comandas[idx];
    const subtotal = item.quantidade * item.preco_unitario;
    const novoItem: ComandaItem = { ...item, id: `i_${Date.now()}`, subtotal };
    c.itens.push(novoItem);
    c.subtotal = c.itens.reduce((acc, i) => acc + i.subtotal, 0);
    c.valor_total = Math.max(0, c.subtotal - c.desconto);

    if (item.tipo === 'produto') {
      const prodIdx = this.state.produtos.findIndex((p) => p.id === item.item_id);
      if (prodIdx !== -1) {
        this.state.produtos[prodIdx].estoque_atual = Math.max(
          0,
          this.state.produtos[prodIdx].estoque_atual - item.quantidade
        );
      }
    }
    this.salvar();
  }

  public removerItemComanda(comandaId: number, itemId: string) {
    const idx = this.state.comandas.findIndex((c) => c.id === comandaId);
    if (idx === -1) return;
    const c = this.state.comandas[idx];
    const itemRemovido = c.itens.find((i) => i.id === itemId);
    if (itemRemovido && itemRemovido.tipo === 'produto') {
      const prodIdx = this.state.produtos.findIndex((p) => p.id === itemRemovido.item_id);
      if (prodIdx !== -1) {
        this.state.produtos[prodIdx].estoque_atual += itemRemovido.quantidade;
      }
    }
    c.itens = c.itens.filter((i) => i.id !== itemId);
    c.subtotal = c.itens.reduce((acc, i) => acc + i.subtotal, 0);
    c.valor_total = Math.max(0, c.subtotal - c.desconto);
    this.salvar();
  }

  public fecharComanda(comandaId: number, formaPagamento: string, desconto?: number) {
    const idx = this.state.comandas.findIndex((c) => c.id === comandaId);
    if (idx === -1) return;
    const c = this.state.comandas[idx];
    if (typeof desconto === 'number' && desconto >= 0) {
      c.desconto = desconto;
      c.valor_total = Math.max(0, c.subtotal - desconto);
    }
    c.status = 'paga';
    c.dt_fechamento = hojeISO();
    c.forma_pagamento = formaPagamento;

    if (c.id_agendamento) {
      this.updateStatusAgendamento(c.id_agendamento, 'concluido');
    }

    const empId = c.id_empresa;

    // Gera receita no financeiro
    this.state.financeiro.push({
      id: Date.now(),
      id_empresa: empId,
      tipo: 'receita',
      categoria: 'Serviços & Produtos',
      descricao: `Comanda #${String(c.numero).padStart(4, '0')} - ${c.cliente_nome}`,
      valor: c.valor_total,
      data_vencimento: hojeISO(),
      data_pagamento: hojeISO(),
      status: 'pago',
      forma_pagamento: formaPagamento,
      comanda_id: c.id,
    });

    // Atualiza Caixa PDV ativo
    const caixaAtivo = this.getCaixaAtual(empId);
    if (caixaAtivo) {
      const f = (formaPagamento || '').toLowerCase();
      if (f.includes('dinheiro') || f.includes('efectivo')) {
        caixaAtivo.total_dinheiro += c.valor_total;
      } else if (f.includes('pix') || f.includes('qr')) {
        caixaAtivo.total_pix += c.valor_total;
      } else if (f.includes('debito')) {
        caixaAtivo.total_cartao_debito += c.valor_total;
      } else {
        caixaAtivo.total_cartao_credito += c.valor_total;
      }
    }

    // Atualiza histórico do Cliente (CRM / Retenção)
    const cliIdx = this.state.clientes.findIndex(
      (cl) => cl.id_empresa === empId && (cl.id === c.id_cliente || cl.nome.toLowerCase() === c.cliente_nome.toLowerCase())
    );
    if (cliIdx !== -1) {
      const cl = this.state.clientes[cliIdx];
      cl.ultima_visita = hojeISO();
      cl.total_gasto = (cl.total_gasto || 0) + c.valor_total;
      cl.total_agendamentos = (cl.total_agendamentos || 0) + 1;
    }

    // Gera comissões dos profissionais pelos serviços e produtos
    const profsEmp = this.state.profissionais.filter((p) => p.id_empresa === empId);
    c.itens.forEach((item) => {
      let profId = item.id_profissional;
      let profNome = item.profissional_nome;
      let percentual = item.comissao_percentual;

      if (!profId && profsEmp.length > 0) {
        profId = profsEmp[0].id;
        profNome = profsEmp[0].nome;
      }

      if (profId) {
        const prof = profsEmp.find((p) => p.id === profId);
        if (prof) profNome = prof.nome;

        if (item.tipo === 'servico') {
          if (!percentual) {
            const serv = this.state.servicos.find((s) => s.id === item.item_id);
            percentual = serv?.comissao_percentual ?? prof?.comissao_percentual ?? 50;
          }
          const vlrComissao = Number((item.subtotal * (percentual / 100)).toFixed(2));
          this.state.comissoes.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            id_empresa: empId,
            id_profissional: profId,
            profissional_nome: profNome || 'Profesional',
            tipo: 'servico',
            descricao: `Comisión - Servicio - ${item.nome}`,
            valor_base: item.subtotal,
            percentual_comissao: percentual,
            valor_comissao: vlrComissao,
            status: 'pendente',
            data_criacao: hojeISO(),
            comanda_id: comandaId,
            cliente_nome: c.cliente_nome,
          });
        } else if (item.tipo === 'produto') {
          const prod = this.state.produtos.find((p) => p.id === item.item_id);
          const percProd = prod?.comissao_venda_percentual ?? 10;
          const vlrComissao = Number((item.subtotal * (percProd / 100)).toFixed(2));
          this.state.comissoes.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            id_empresa: empId,
            id_profissional: profId,
            profissional_nome: profNome || 'Profesional',
            tipo: 'produto',
            descricao: `Comisión - Venta - ${item.nome}`,
            valor_base: item.subtotal,
            percentual_comissao: percProd,
            valor_comissao: vlrComissao,
            status: 'pendente',
            data_criacao: hojeISO(),
            comanda_id: comandaId,
            cliente_nome: c.cliente_nome,
          });
        }
      }
    });

    this.salvar();
  }

  public pagarComissao(comissaoId: number) {
    const idx = this.state.comissoes.findIndex((c) => c.id === comissaoId);
    if (idx === -1) return;
    const c = this.state.comissoes[idx];
    c.status = 'paga';
    c.data_pagamento = hojeISO();

    this.state.financeiro.push({
      id: Date.now(),
      id_empresa: c.id_empresa,
      tipo: 'despesa',
      categoria: 'Comissão',
      descricao: `Liquidación ${c.descricao} (${c.profissional_nome})`,
      valor: c.valor_comissao,
      data_vencimento: hojeISO(),
      data_pagamento: hojeISO(),
      status: 'pago',
      forma_pagamento: 'pix',
      comissao_id: c.id,
    });
    this.salvar();
  }

  public pagarTodasComissoesProfissional(idProfissional: number, empresaId?: number): number {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const pendentes = this.state.comissoes.filter(
      (c) => c.id_empresa === empId && c.id_profissional === idProfissional && c.status === 'pendente'
    );
    if (pendentes.length === 0) return 0;

    const total = pendentes.reduce((acc, c) => acc + c.valor_comissao, 0);
    const profNome = pendentes[0]?.profissional_nome || 'Profesional';

    pendentes.forEach((c) => {
      c.status = 'paga';
      c.data_pagamento = hojeISO();
    });

    this.state.financeiro.push({
      id: Date.now(),
      id_empresa: empId,
      tipo: 'despesa',
      categoria: 'Comissão',
      descricao: `Repasse Integral de Comisiones (${pendentes.length} ítems) - ${profNome}`,
      valor: Number(total.toFixed(2)),
      data_vencimento: hojeISO(),
      data_pagamento: hojeISO(),
      status: 'pago',
      forma_pagamento: 'pix',
    });
    this.salvar();
    return Number(total.toFixed(2));
  }

  public pagarComissoesProfissional = (idProfissional: number, empresaId?: number): number =>
    this.pagarTodasComissoesProfissional(idProfissional, empresaId);

  public pagarComanda = (comandaId: number, formaPagamento: string, desconto?: number) =>
    this.fecharComanda(comandaId, formaPagamento, desconto);

  public addTransacaoFinanceira(
    dados: Omit<TransacaoFinanceira, 'id' | 'id_empresa'>,
    empresaId?: number
  ): TransacaoFinanceira {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const novo: TransacaoFinanceira = { ...dados, id: Date.now(), id_empresa: empId };
    this.state.financeiro.push(novo);
    this.salvar();
    return novo;
  }

  public addTransacao = (
    dados: Omit<TransacaoFinanceira, 'id' | 'id_empresa'>,
    empresaId?: number
  ) => this.addTransacaoFinanceira(dados, empresaId);

  public updateWhatsAppConfig(dados: Partial<WhatsAppConfig>, empresaId?: number) {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    this.state.whatsapp[empId] = { ...this.getWhatsAppConfig(empId), ...dados };
    this.salvar();
  }

  public updateLinktreeConfig(dados: Partial<LinktreeConfig>, empresaId?: number) {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    this.state.linktree[empId] = { ...this.getLinktreeConfig(empId), ...dados };
    this.salvar();
  }

  // ─── CAIXA PDV & OPERAÇÕES DIÁRIAS ──────────────────────────────────────────
  public getCaixaAtual(empresaId?: number): CaixaSessao | null {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    return this.state.caixas.find((c) => c.id_empresa === empId && c.status === 'aberto') || null;
  }

  public getHistoricoCaixas(empresaId?: number): CaixaSessao[] {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    return [...this.state.caixas].filter((c) => c.id_empresa === empId).reverse();
  }

  public getMovimentacoesCaixa(caixaId: number): MovimentacaoCaixa[] {
    return this.state.movimentacoesCaixa.filter((m) => m.id_caixa === caixaId);
  }

  public abrirCaixa(saldoInicial: number, observacao?: string, empresaId?: number): CaixaSessao {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const jaAberto = this.getCaixaAtual(empId);
    if (jaAberto) return jaAberto;

    const novoCaixa: CaixaSessao = {
      id: Date.now(),
      id_empresa: empId,
      status: 'aberto',
      data_abertura: `${hojeISO()} ${horaAtualHHMM()}:00`,
      saldo_inicial: Number(saldoInicial) || 0,
      total_dinheiro: 0,
      total_pix: 0,
      total_cartao_debito: 0,
      total_cartao_credito: 0,
      total_sangrias: 0,
      total_suprimentos: 0,
      observacao: observacao || 'Abertura de Caixa Diário',
    };

    this.state.caixas.push(novoCaixa);
    this.salvar();
    return novoCaixa;
  }

  public registrarMovimentacaoCaixa(
    tipo: 'sangria' | 'suprimento',
    valor: number,
    motivo: string,
    empresaId?: number
  ): MovimentacaoCaixa | null {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const caixa = this.getCaixaAtual(empId);
    if (!caixa) return null;

    const vlr = Math.abs(Number(valor) || 0);
    const mov: MovimentacaoCaixa = {
      id: Date.now(),
      id_caixa: caixa.id,
      id_empresa: empId,
      tipo,
      valor: vlr,
      motivo,
      data_hora: `${hojeISO()} ${horaAtualHHMM()}`,
    };

    if (tipo === 'sangria') {
      caixa.total_sangrias += vlr;
      this.state.financeiro.push({
        id: Date.now(),
        id_empresa: empId,
        tipo: 'despesa',
        categoria: 'Sangria / Retirada de Caixa',
        descricao: `Sangria Caixa #${caixa.id}: ${motivo}`,
        valor: vlr,
        data_vencimento: hojeISO(),
        data_pagamento: hojeISO(),
        status: 'pago',
        forma_pagamento: 'dinheiro',
      });
    } else {
      caixa.total_suprimentos += vlr;
      this.state.financeiro.push({
        id: Date.now(),
        id_empresa: empId,
        tipo: 'receita',
        categoria: 'Suprimento / Aporte de Caixa',
        descricao: `Suprimento Caixa #${caixa.id}: ${motivo}`,
        valor: vlr,
        data_vencimento: hojeISO(),
        data_pagamento: hojeISO(),
        status: 'pago',
        forma_pagamento: 'dinheiro',
      });
    }

    this.state.movimentacoesCaixa.push(mov);
    this.salvar();
    return mov;
  }

  public fecharCaixa(
    saldoDinheiroInformado: number,
    observacao?: string,
    empresaId?: number
  ): CaixaSessao | null {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const caixa = this.getCaixaAtual(empId);
    if (!caixa) return null;

    const saldoEsperado =
      caixa.saldo_inicial +
      caixa.total_dinheiro +
      caixa.total_suprimentos -
      caixa.total_sangrias;

    const informado = Number(saldoDinheiroInformado) || 0;
    const diferenca = informado - saldoEsperado;

    caixa.status = 'fechado';
    caixa.data_fechamento = `${hojeISO()} ${horaAtualHHMM()}:00`;
    caixa.saldo_dinheiro_informado = informado;
    caixa.saldo_esperado = saldoEsperado;
    caixa.diferenca = diferenca;
    if (observacao) caixa.observacao = observacao;

    this.salvar();
    return caixa;
  }

  // ─── CRM & RETENÇÃO INTELIGENTE (WHATSAPP) ──────────────────────────────────
  public getClientesRetencao(diasMinimosSemVisita = 21, empresaId?: number) {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const clis = this.state.clientes.filter((c) => c.id_empresa === empId);
    const hoje = new Date(hojeISO());

    return clis
      .map((cli) => {
        const ult = cli.ultima_visita ? new Date(cli.ultima_visita) : new Date(cli.created_at || '2026-10-01');
        const diffMs = hoje.getTime() - ult.getTime();
        const diasSemVisita = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
        return { ...cli, dias_sem_visita: diasSemVisita };
      })
      .filter((c) => c.dias_sem_visita >= diasMinimosSemVisita)
      .sort((a, b) => b.dias_sem_visita - a.dias_sem_visita);
  }

  public async dispararConviteRetornoWhatsApp(
    clienteId: number,
    empresaId?: number
  ): Promise<{ ok: boolean; status: string }> {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const cli = this.state.clientes.find((c) => c.id === clienteId);
    if (!cli) return { ok: false, status: 'Cliente não encontrado' };

    const emp = this.getEmpresa(empId);
    const cfg = this.getWhatsAppConfig(empId);
    const template =
      cfg.template_retorno ||
      '¡Hola {cliente}! 💈 Ya hace unos días de tu última visita en *{empresa}*. Es momento de renovar tu corte para lucir impecable. Reserva aquí tu horario: {link} ✂️';

    const link = `http://localhost:8080/agendar?empresa=${empId}`;
    const msg = template
      .replace(/{cliente}/g, cli.nome)
      .replace(/{empresa}/g, emp.nome)
      .replace(/{link}/g, link);

    const { e164 } = normalizarTelefone(cli.telefone);
    if (!e164) return { ok: false, status: 'Telefone inválido' };

    let vpsUrl = (cfg.servidor_url || 'http://localhost:3001').trim().replace(/\/$/, '');
    if (vpsUrl === 'http://localhost:3000' || vpsUrl === 'http://127.0.0.1:3000') {
      vpsUrl = 'http://localhost:3001';
    }

    try {
      const resp = await fetch(`${vpsUrl}/api/sendText`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(cfg.api_key ? { 'X-Api-Key': cfg.api_key } : {})
        },
        body: JSON.stringify({ 
          chatId: e164.includes('@c.us') ? e164 : `${e164}@c.us`, 
          text: msg,
          session: cfg.session_name || 'default'
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (resp.ok) {
        return { ok: true, status: 'Mensagem de fidelização enviada com sucesso!' };
      }
      return { ok: false, status: `Motor retornou status ${resp.status}` };
    } catch (err: any) {
      return { ok: false, status: err.message };
    }
  }

  // ─── Helpers da Agenda, Comandas, Dashboard e Vitrine ─────────────────────────

  public calcularHorarioFim(horarioInicio: string, duracaoMinutos: number): string {
    const [h, m] = (horarioInicio || '09:00').split(':').map(Number);
    const totalMinutos = (h || 0) * 60 + (m || 0) + (duracaoMinutos || 30);
    const fimH = Math.floor(totalMinutos / 60) % 24;
    const fimM = totalMinutos % 60;
    return `${String(fimH).padStart(2, '0')}:${String(fimM).padStart(2, '0')}`;
  }

  public getDashboardMetrics = (empresaId?: number) => {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const hoje = hojeISO();
    const agsHoje = this.getAgendamentos(empId).filter((a) => a.data === hoje);
    const concluidosHoje = agsHoje.filter((a) => a.status === 'concluido').length;
    const faturamentoHoje = this.getFinanceiro(empId)
      .filter((t) => t.tipo === 'receita' && (t.data_pagamento || t.data_vencimento || t.data) === hoje)
      .reduce((acc, t) => acc + t.valor, 0);

    const ticketMedio =
      concluidosHoje > 0
        ? faturamentoHoje / concluidosHoje
        : agsHoje.length > 0 && faturamentoHoje > 0
          ? faturamentoHoje / agsHoje.length
          : (empId === 1 ? 65 : 180);

    const produtosBaixoEstoque = this.getProdutos(empId).filter(
      (p) => p.estoque_atual <= p.estoque_minimo
    ).length;

    return {
      faturamentoHoje: faturamentoHoje > 0 ? faturamentoHoje : (empId === 1 ? 420 : 790),
      totalHoje: agsHoje.length,
      concluidosHoje,
      ticketMedio: Number(ticketMedio.toFixed(2)),
      produtosBaixoEstoque,
      agendamentosHojeList: agsHoje,
    };
  };

  public gerarLinkWhatsApp(idAgendamento: number, tipo: 'confirmacao' | 'lembrete'): string {
    const ag = this.state.agendamentos.find((a) => a.id === idAgendamento);
    if (!ag) return '';
    const emp = this.getEmpresa(ag.id_empresa);
    const cfg = this.getWhatsAppConfig(ag.id_empresa);
    const template =
      tipo === 'confirmacao' ? cfg.template_confirmacao : cfg.template_lembrete;

    const servicoNome =
      ag.servicos_nomes && ag.servicos_nomes.length > 0
        ? ag.servicos_nomes.join(', ')
        : 'Serviço';

    const msg = (template || '')
      .replace(/{cliente}/g, ag.cliente_nome)
      .replace(/{servico}/g, servicoNome)
      .replace(/{barbeiro}/g, ag.profissional_nome)
      .replace(/{profissional}/g, ag.profissional_nome)
      .replace(/{data}/g, ag.data.split('-').reverse().join('/'))
      .replace(/{horario}/g, ag.horario_inicio)
      .replace(/{empresa}/g, emp.nome);

    const { e164 } = normalizarTelefone(ag.cliente_telefone || emp.whatsapp);
    return `https://wa.me/${e164}?text=${encodeURIComponent(msg)}`;
  }

  public async verificarStatusWhatsApp(empresaId?: number): Promise<{
    conectado: boolean;
    status: string;
    numero?: string;
    session?: string;
    tier?: string;
  }> {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const cfg = this.getWhatsAppConfig(empId);

    const { sessao, nomeEfetivo, status } = await resolverSessaoWaha(cfg, empId);

    if (!sessao) {
      this.updateWhatsAppConfig({ status_conexao: 'desconectado' }, empId);
      return { conectado: false, status, session: nomeEfetivo };
    }

    const conectado = sessao.status === 'WORKING';
    const statusConexao = conectado
      ? 'conectado'
      : sessao.status === 'SCAN_QR_CODE'
        ? 'qrcode'
        : 'desconectado';
    this.updateWhatsAppConfig(
      { status_conexao: statusConexao, session_name: nomeEfetivo },
      empId
    );

    const numero = extrairNumeroDaSessao(sessao);
    return {
      conectado,
      status: conectado
        ? `Conectado (${sessao.me?.pushName || numero || nomeEfetivo})`
        : `Status WAHA da sessão "${nomeEfetivo}": ${sessao.status}`,
      numero,
      session: nomeEfetivo,
    };
  }

  public async obterQrCodeWhatsApp(empresaId?: number): Promise<{
    ok: boolean;
    qrDataUrl?: string;
    status: string;
  }> {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const cfg = this.getWhatsAppConfig(empId);

    const res = await obterQrCodeWaha(cfg, empId);
    if (res.ok) this.updateWhatsAppConfig({ status_conexao: 'qrcode' }, empId);
    return res;
  }

  public async desconectarWhatsApp(empresaId?: number): Promise<{ ok: boolean; status: string }> {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const cfg = this.getWhatsAppConfig(empId);

    const res = await desconectarWaha(cfg, empId);
    if (res.ok) this.updateWhatsAppConfig({ status_conexao: 'desconectado' }, empId);
    return res;
  }

  public async enviarMensagemTesteWhatsApp(
    telefone: string,
    empresaId?: number
  ): Promise<{ ok: boolean; status: string }> {
    const empId = empresaId || this.state.empresaAtivaId || 1;
    const emp = this.getEmpresa(empId);
    const cfg = this.getWhatsAppConfig(empId);
    const { e164 } = normalizarTelefone(telefone);
    if (!e164) return { ok: false, status: 'Número de telefone inválido' };

    const { nomeEfetivo } = await resolverSessaoWaha(cfg, empId);

    return enviarTextoWaha(
      cfg,
      empId,
      e164,
      `✅ Teste de conexão WAHA concluído com sucesso!\nEstabelecimento: *${emp.nome}*\nInstância: *${nomeEfetivo}*`
    );
  }

  /**
   * Dispara um evento de agendamento para o cliente E para o profissional
   * responsável. Ambos são avisados — o cliente confirma presença e o
   * profissional sabe que tem atendimento na agenda.
   */
  public async dispararNotificacaoWhatsApp(
    idAgendamento: number,
    tipo: 'confirmacao' | 'lembrete' = 'confirmacao'
  ): Promise<{ ok: boolean; status: string }> {
    const ag = this.state.agendamentos.find((a) => a.id === idAgendamento);
    if (!ag) return { ok: false, status: 'Agendamento não encontrado' };

    const emp = this.getEmpresa(ag.id_empresa);
    const cfg = this.getWhatsAppConfig(ag.id_empresa);
    if (!cfg.habilitado) return { ok: false, status: 'WhatsApp desabilitado para este estabelecimento' };

    const template =
      tipo === 'confirmacao' ? cfg.template_confirmacao : cfg.template_lembrete;

    const servicoNome =
      ag.servicos_nomes && ag.servicos_nomes.length > 0
        ? ag.servicos_nomes.join(', ')
        : 'Serviço';

    const base = (template || '')
      .replace(/{cliente}/g, ag.cliente_nome)
      .replace(/{servico}/g, servicoNome)
      .replace(/{barbeiro}/g, ag.profissional_nome)
      .replace(/{profissional}/g, ag.profissional_nome)
      .replace(/{data}/g, ag.data.split('-').reverse().join('/'))
      .replace(/{horario}/g, ag.horario_inicio)
      .replace(/{empresa}/g, emp.nome);

    const profissional = this.state.profissionais.find(
      (p) => p.id === ag.id_profissional && p.id_empresa === ag.id_empresa
    );

    // ── Destinatário 1: cliente ───────────────────────────────────────────────
    const { e164: clienteE164 } = normalizarTelefone(ag.cliente_telefone || emp.whatsapp);
    let clienteOk = false;
    let clienteStatus = 'Telefone do cliente inválido';

    if (clienteE164) {
      const res = await enviarTextoWaha(cfg, ag.id_empresa, clienteE164, base);
      clienteOk = res.ok;
      clienteStatus = res.status;
    }

    // ── Destinatário 2: profissional responsável ──────────────────────────────
    let profissionalOk = false;
    let profissionalStatus = 'Profissional sem telefone cadastrado';

    const telProf = profissional?.telefone || '';
    const { e164: profE164 } = normalizarTelefone(telProf);
    if (profE164) {
      const msgProf =
        tipo === 'confirmacao'
          ? `🔔 *Novo agendamento — ${emp.nome}*\n\n` +
            `👤 Cliente: *${ag.cliente_nome}*\n` +
            `📞 ${ag.cliente_telefone}\n` +
            `✂️ Serviço: *${servicoNome}*\n` +
            `📅 Data: *${ag.data.split('-').reverse().join('/')}*\n` +
            `⏰ Horário: *${ag.horario_inicio}*`
          : `🔔 *Lembrete de agenda — ${emp.nome}*\n\n` +
            `Você tem atendimento às *${ag.horario_inicio}* com *${ag.cliente_nome}*.\n` +
            `✂️ ${servicoNome}`;
      const res = await enviarTextoWaha(cfg, ag.id_empresa, profE164, msgProf);
      profissionalOk = res.ok;
      profissionalStatus = res.status;
    }

    if (clienteOk && profissionalOk) {
      return { ok: true, status: 'Notificação enviada para cliente e profissional!' };
    }
    if (clienteOk || profissionalOk) {
      const partes = [
        clienteOk ? 'cliente' : `cliente (${clienteStatus})`,
        profissionalOk ? 'profissional' : `profissional (${profissionalStatus})`,
      ];
      return {
        ok: true,
        status: `Notificação enviada parcialmente: ${partes.join(' e ')}.`,
      };
    }
    return {
      ok: false,
      status: `Falha no envio. Cliente: ${clienteStatus}. Profissional: ${profissionalStatus}.`,
    };
  }

  /**
   * Notifica cliente e profissional sobre o cancelamento de um agendamento.
   * Mesma mecânica da confirmação, com o texto de cancelamento.
   */
  public async notificarCancelamentoWhatsApp(
    idAgendamento: number,
    motivo?: string
  ): Promise<{ ok: boolean; status: string }> {
    const ag = this.state.agendamentos.find((a) => a.id === idAgendamento);
    if (!ag) return { ok: false, status: 'Agendamento não encontrado' };

    const emp = this.getEmpresa(ag.id_empresa);
    const cfg = this.getWhatsAppConfig(ag.id_empresa);
    if (!cfg.habilitado) {
      return { ok: false, status: 'WhatsApp desabilitado para este estabelecimento' };
    }

    const servicoNome =
      ag.servicos_nomes && ag.servicos_nomes.length > 0 ? ag.servicos_nomes.join(', ') : 'Serviço';
    const dataBr = ag.data.split('-').reverse().join('/');

    const msgCliente = `❌ *Agendamento cancelado — ${emp.nome}*\n\n` +
      `Olá ${ag.cliente_nome}, seu horário foi cancelado.\n\n` +
      `📅 Data: *${dataBr}*\n⏰ Horário: *${ag.horario_inicio}*\n` +
      `✂️ Serviço: *${servicoNome}*\n👤 Profissional: *${ag.profissional_nome}*` +
      (motivo ? `\n\n📝 Motivo: _${motivo}_` : '') +
      `\n\nFale com a gente para remarcar.`;

    const msgProfissional = `🚫 *Agendamento cancelado — ${emp.nome}*\n\n` +
      `O horário das *${ag.horario_inicio}* (${dataBr}) com *${ag.cliente_nome}* foi cancelado.` +
      (motivo ? `\n\n📝 Motivo: _${motivo}_` : '') +
      `\n\n📞 Cliente: ${ag.cliente_telefone || 'não informado'}`;

    return this.notificarDuasPartes(ag, cfg, msgCliente, msgProfissional);
  }

  public abrirComanda(clienteNome: string, idAgendamento?: number, idCliente?: number): Comanda {
    const empId = this.state.empresaAtivaId || 1;
    const nova = this.criarComanda(
      idCliente || 0,
      clienteNome,
      idAgendamento,
      empId
    );

    if (idAgendamento) {
      const ag = this.state.agendamentos.find((a) => a.id === idAgendamento);
      if (ag) {
        const servicoNome =
          ag.servicos_nomes && ag.servicos_nomes.length > 0
            ? ag.servicos_nomes.join(' + ')
            : 'Atendimento';
        this.adicionarItemComanda(nova.id, {
          tipo: 'servico',
          item_id: ag.servicos_ids?.[0] || 0,
          nome: servicoNome,
          quantidade: 1,
          preco_unitario: ag.valor_total || 0,
          id_profissional: ag.id_profissional,
          profissional_nome: ag.profissional_nome,
        });
        this.updateStatusAgendamento(ag.id, 'em_atendimento');
      }
    }

    return nova;
  }

  public addItemComanda(idComanda: number, item: Omit<ComandaItem, 'id' | 'subtotal'>) {
    this.adicionarItemComanda(idComanda, item);
  }

  public removeItemComanda(idComanda: number, itemId: string) {
    this.removerItemComanda(idComanda, itemId);
  }

  public realizarPedidoVitrine(
    itens: { produtoId: number; quantidade: number }[],
    clienteNome: string,
    formaPagto: string
  ): { sucesso: boolean; mensagem: string } {
    const empId = this.state.empresaAtivaId || 1;
    let total = 0;

    for (const item of itens) {
      const prod = this.state.produtos.find((p) => p.id === item.produtoId);
      if (prod) {
        if (prod.estoque_atual < item.quantidade) {
          return { sucesso: false, mensagem: `Estoque insuficiente para o produto ${prod.nome}.` };
        }
        prod.estoque_atual -= item.quantidade;
        total += prod.preco_venda * item.quantidade;
      }
    }

    this.addTransacaoFinanceira(
      {
        tipo: 'receita',
        categoria: 'Venda de Produtos (Loja Online)',
        descricao: `Pedido online - ${clienteNome}`,
        valor: total,
        data_vencimento: hojeISO(),
        data_pagamento: hojeISO(),
        status: 'pago',
        forma_pagamento: formaPagto as any,
      },
      empId
    );

    this.salvar();
    return { sucesso: true, mensagem: 'Pedido registrado com sucesso!' };
  }
}

export const agendgestStore = new AgendgestStore();
