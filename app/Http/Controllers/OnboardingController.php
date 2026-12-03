<?php

namespace App\Http\Controllers;

use App\Models\Empresa;
use App\Models\Usuario;
use App\Models\HorariosFuncionarios;
use App\Models\Servico;
use App\Models\Menu;
use App\Models\Notificacao;
use App\Models\NotificacaoUsuario;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tymon\JWTAuth\Facades\JWTAuth;

class OnboardingController extends Controller
{
    /**
     * Recebe todo o payload do Onboarding Wizard e cria a infraestrutura da empresa
     */
    public function provision(Request $request)
    {
        // Validação básica do payload
        $request->validate([
            'admin.nome' => 'required|string',
            'admin.telefone' => 'required|string',
            'admin.email' => 'required|email|unique:usuario,ds_email',
            'admin.senha' => 'required|string|min:6',
            'empresa.nome' => 'required|string',
            'empresa.segmento' => 'nullable|string',
            'empresa.tamanho' => 'nullable|string',
            'endereco.cep' => 'nullable|string',
            'endereco.rua' => 'nullable|string',
            'endereco.numero' => 'nullable|string',
            'endereco.bairro' => 'nullable|string',
            'endereco.cidade' => 'nullable|string',
            'endereco.estado' => 'nullable|string',
            'expediente' => 'nullable|array', // { "1": { "ativo": true, "inicio": "09:00", "fim": "19:00" }, ... }
            'servicos' => 'nullable|array' // IDs ou nomes dos serviços pré-selecionados
        ]);

        try {
            DB::beginTransaction();

            // 1. Criar Empresa
            $empresa = new Empresa();
            $empresa->no_empresa = $request->input('empresa.nome');
            $empresa->nu_cnpj_cpf = ''; // Evita restrição NOT NULL do PostgreSQL
            $empresa->tel_empresa = $request->input('admin.telefone');
            $empresa->plano = 'Teste Grátis'; // Plano inicial
            $empresa->dt_criacao = now();
            $empresa->dt_expiracao = now()->addDays(7); // Expira em 7 dias
            
            // Endereço
            $empresa->cep_empresa = $request->input('endereco.cep');
            $empresa->end_empresa = $request->input('endereco.rua');
            $empresa->nu_end = $request->input('endereco.numero');
            $empresa->ds_bairro = $request->input('endereco.bairro') ?? '';
            $empresa->cid_empresa = $request->input('endereco.cidade');
            $empresa->save();

            // 2. Criar Usuário (Admin)
            $user = new Usuario();
            $user->id_empresa = $empresa->id_empresa;
            $user->no_usuario = $request->input('admin.nome');
            $user->ds_email = $request->input('admin.email');
            $user->tel_usuario = $request->input('admin.telefone');
            $user->ds_senha = Hash::make($request->input('admin.senha'));
            $user->cargo = 'Administrador';
            $user->in_superadmin = false;
            $user->in_ativo = true;
            $user->in_atendimento = true;
            $user->dt_criacao = now();
            $user->save();

            // 3. Criar Expediente (HorariosFuncionarios)
            $expedientes = $request->input('expediente');
            if ($expedientes) {
                foreach ($expedientes as $dia => $dados) {
                    if (isset($dados['ativo']) && $dados['ativo']) {
                        $hf = new HorariosFuncionarios();
                        $hf->id_usuario = $user->id_usuario;
                        $hf->id_empresa = $empresa->id_empresa;
                        $hf->dia_semana = (string) $dia;
                        $hf->horario_inicio = $dados['inicio'] ?? '09:00';
                        $hf->horario_fim = $dados['fim'] ?? '19:00';
                        $hf->dt_criacao = now();
                        $hf->save();
                    }
                }
            } else {
                for ($i = 1; $i <= 6; $i++) {
                    $hf = new HorariosFuncionarios();
                    $hf->id_usuario = $user->id_usuario;
                    $hf->id_empresa = $empresa->id_empresa;
                    $hf->dia_semana = (string) $i;
                    $hf->horario_inicio = '09:00';
                    $hf->horario_fim = '19:00';
                    $hf->dt_criacao = now();
                    $hf->save();
                }
            }

            // 4. Criar Serviços Base (Servico)
            $servicos = $request->input('servicos'); // Array de nomes de serviços, ex: ['Corte de Cabelo', 'Barba']
            if ($servicos && is_array($servicos)) {
                foreach ($servicos as $nomeServico) {
                    $svc = new Servico();
                    $svc->id_empresa = $empresa->id_empresa;
                    $svc->no_servico = $nomeServico['nome'] ?? $nomeServico;
                    $svc->ds_servico = ''; // Evita restrição NOT NULL do PostgreSQL
                    $svc->valor = $nomeServico['valor'] ?? 50.00;
                    $duracaoMinutos = $nomeServico['duracao'] ?? $nomeServico['ds_tempo'] ?? 30;
                    $svc->ds_tempo = sprintf('%02d:%02d:00', floor($duracaoMinutos / 60), $duracaoMinutos % 60);
                    $svc->in_ativo = true;
                    $svc->save();
                    
                    // Vincula ao usuário admin recém-criado
                    DB::table('servico_usuario')->insert([
                        'id_usuario' => $user->id_usuario,
                        'id_servico' => $svc->id_servico,
                        'id_empresa' => $empresa->id_empresa,
                    ]);
                }
            }

            // 5. Criar Menu de Acesso do Administrador (igual ao UsuarioController)
            $menuItems = [
                ['id' => 1, 'ativo' => true],   // Dashboard
                ['id' => 2, 'ativo' => true],   // Novo Agendamento
                ['id' => 7, 'ativo' => true],   // Gestão de Parceiros (sub)
                ['id' => 8, 'ativo' => true],   // Usuários
                ['id' => 9, 'ativo' => true],   // Funcionários
                ['id' => 10, 'ativo' => true],  // Fornecedores
                ['id' => 11, 'ativo' => true],  // Clientes
                ['id' => 12, 'ativo' => true],  // Cargos
                ['id' => 13, 'ativo' => true],  // Produtos (sub)
                ['id' => 18, 'ativo' => true],  // Listagem Produtos
                ['id' => 20, 'ativo' => true],  // Categorias Produtos
                ['id' => 23, 'ativo' => true],  // Serviços (sub)
                ['id' => 24, 'ativo' => true],  // Listagem Serviços
                ['id' => 25, 'ativo' => true],  // Categorias Serviços
                ['id' => 26, 'ativo' => true],  // Agenda (sub)
                ['id' => 27, 'ativo' => true],  // Calendário
                ['id' => 28, 'ativo' => true],  // Listagem Agenda
                ['id' => 29, 'ativo' => true],  // Financeiro (sub)
                ['id' => 30, 'ativo' => true],  // Comandas
                ['id' => 31, 'ativo' => true],  // Vendas
                ['id' => 32, 'ativo' => true],  // Compras
                ['id' => 33, 'ativo' => true],  // Contas a Pagar
                ['id' => 34, 'ativo' => true],  // Contas a Receber
                ['id' => 35, 'ativo' => true],  // Comissões
                ['id' => 36, 'ativo' => true],  // Formas de Pagamento
                ['id' => 37, 'ativo' => true],  // Relatórios (sub)
                ['id' => 38, 'ativo' => false],  // Minha Agenda (profissional)
                ['id' => 39, 'ativo' => false],  // Minhas Comandas (profissional)
                ['id' => 40, 'ativo' => false],  // Minhas Comissões (profissional)
                ['id' => 41, 'ativo' => true],  // Configurações
                ['id' => 42, 'ativo' => true],  // Relatório Vendas
                ['id' => 43, 'ativo' => true],  // Relatório Compras
                ['id' => 44, 'ativo' => true],  // Relatório Contas a Pagar
                ['id' => 45, 'ativo' => true],  // Relatório Contas a Receber
                ['id' => 46, 'ativo' => true],  // Bloquear Agenda
                ['id' => 47, 'ativo' => false],  // Calendário (profissional)
                ['id' => 48, 'ativo' => false],  // Listagem (profissional)
                ['id' => 49, 'ativo' => false],  // Bloquear Agenda (profissional)
                ['id' => 50, 'ativo' => true],  // Notificações
                ['id' => 51, 'ativo' => true],  // Saídas
                ['id' => 52, 'ativo' => true],  // Pedidos da Loja
                ['id' => 53, 'ativo' => true],  // Clientes Sumidos
            ];

            foreach ($menuItems as $menuItem) {
                Menu::create([
                    'id_empresa' => $empresa->id_empresa,
                    'id_usuario' => $user->id_usuario,
                    'id_menu_item' => $menuItem['id'],
                    'in_ativo' => $menuItem['ativo'],
                ]);
            }

            // 6. Criar Notificação de Boas-Vindas
            $mensagem = "Seja bem-vindo(a), {$user->no_usuario}! Sua conta foi criada com sucesso. Explore o sistema, cadastre seus serviços, horários e comece a receber agendamentos dos seus clientes!";
            $notificacao = Notificacao::create([
                'id_empresa' => $empresa->id_empresa,
                'ds_tipo_evento' => "Seja bem-vindo(a), {$user->no_usuario}!",
                'ds_mensagem' => $mensagem,
                'dt_criacao' => now()
            ]);
            NotificacaoUsuario::create([
                'id_notificacao' => $notificacao->id_notificacao,
                'id_empresa' => $empresa->id_empresa,
                'id_usuario' => $user->id_usuario,
                'in_visualizado' => false,
                'dt_criacao' => now()
            ]);

            DB::commit();

            // 7. Gera JWT Token para Autologin
            $customClaims = ['email' => $user->ds_email, 'password' => $user->ds_senha];
            $token = JWTAuth::claims($customClaims)->fromUser($user);

            // Fetch the user format expected by the frontend
            $userResponse = $user->getCredenciaisLogin([
                'username' => $user->ds_email,
                'password' => $request->input('admin.senha')
            ]);

            return response()->json([
                'message' => 'Empresa provisionada com sucesso.',
                'usuario' => $userResponse,
                'token' => $token
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'error' => 'Falha ao provisionar empresa',
                'details' => $e->getMessage()
            ], 500);
        }
    }
}
