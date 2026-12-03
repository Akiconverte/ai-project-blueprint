<?php

namespace App\Repositories;

use App\Interfaces\EmpresaServiceInterface;
use App\Models\Empresa;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Class EmpresaRepository.
 */
class EmpresaRepository extends BaseRepository implements EmpresaServiceInterface
{
    protected $empresa;

    public function __construct(Empresa $empresa)
    {
        parent::__construct($empresa);
        $this->empresa = $empresa;
    }


    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $fifteenDaysAgo = Carbon::now()->subDays(15)->toDateString();

        $totalAgendamentosPendentes = DB::table('agenda')
            ->where('id_empresa', $companyId)
            ->where('status_servico', 'Pendente')
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo)
            ->count();

        $totalComissoes = DB::table('contas_a_pagar')
            ->where('id_empresa', $companyId)
            ->where('no_conta_a_pagar', 'like', 'Comissão%')
            ->where('status_pagamento', 'Pendente')
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo)
            ->sum('vlr_total');

        $comandasAbertas = DB::table('comandas')
            ->where('id_empresa', $companyId)
            ->where(function ($query) {
                $query->where('in_fechamento', false)
                    ->orWhereNull('in_fechamento');
            })
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo)
            ->count();

        $totalContasAPagarPendentes = DB::table('contas_a_pagar')
            ->where('id_empresa', $companyId)
            ->where('status_pagamento', 'Pendente')
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo)
            ->count();

        $totalContasAReceberPendentes = DB::table('contas_a_receber')
            ->where('id_empresa', $companyId)
            ->where('status_pagamento', 'Pendente')
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo)
            ->count();

        $totalProdutosEstoqueBaixo = DB::table('produto')
            ->where('id_empresa', $companyId)
            ->whereColumn('estoque', '<=', 'estoque_alerta')
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo)
            ->count();

        return [
            'total_agendamentos_pendentes' => $totalAgendamentosPendentes,
            'total_comissoes' => $totalComissoes,
            'comandas_abertas' => $comandasAbertas,
            'total_contas_a_pagar_pendentes' => $totalContasAPagarPendentes,
            'total_contas_a_receber_pendentes' => $totalContasAReceberPendentes,
            'total_produtos_estoque_baixo' => $totalProdutosEstoqueBaixo
        ];
    }


    public function searchAPagar(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $fifteenDaysAgo = Carbon::now()->subDays(15)->toDateString();

        $query = $this->empresa->query()
            ->select('contas_a_pagar.id_conta_a_pagar', 'contas_a_pagar.vlr_total', 'contas_a_pagar.dt_criacao')
            ->from('contas_a_pagar')
            ->where('id_empresa', $companyId)
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo);

        return $query->get();
    }

    public function searchAReceber(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $fifteenDaysAgo = Carbon::now()->subDays(15)->toDateString();

        $query = $this->empresa->query()
            ->select('contas_a_receber.id_conta_a_receber', 'contas_a_receber.vlr_total', 'contas_a_receber.dt_criacao')
            ->from('contas_a_receber')
            ->where('id_empresa', $companyId)
            ->whereDate('dt_criacao', '>=', $fifteenDaysAgo);

        return $query->get();
    }


    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->empresa->query()
            ->select('empresa.*')
            ->from('empresa')
            ->where('id_empresa', $companyId)
            ->get();
        return $query;
    }

    public function getAllById()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->empresa->query()
            ->select(
                'empresa.plano',
                'empresa.dt_expiracao',
            )
            ->from('empresa')
            ->where('id_empresa', $companyId)
            ->get();
        return $query;
    }

    public function getById($id)
    {
        $query = $this->empresa->query()
            ->select('empresa.no_empresa', 'empresa.cep_empresa', 'empresa.tel_empresa', 'empresa.cid_empresa', 'empresa.end_empresa', 'empresa_itens.*')
            ->from('empresa')
            ->leftJoin('empresa_itens', 'empresa.id_empresa', '=', 'empresa_itens.id_empresa')
            ->where('id_empresa', $id)
            ->first();
        return $query;
    }


    public function searchEmp(array $attributes)
    {
        $companyId = $attributes['idEmpresa'];
        $idUsuario = $attributes['idUsuario'];
        $query = $this->empresa->query()
            ->select('usuario.no_usuario', 'usuario.tel_usuario', 'usuario.ds_email',  'empresa.cep_empresa', 'empresa.nu_cnpj_cpf', 'empresa.cid_empresa', 'empresa.end_empresa', 'empresa.nu_end')
            ->from('empresa')
            ->leftJoin('usuario', 'empresa.id_empresa', '=', 'usuario.id_empresa')
            ->where('empresa.id_empresa', $companyId)
            ->where('usuario.id_usuario', $idUsuario)
            ->first();
        return $query;
    }

    public function searchRetorno(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        
        $empresa = $this->empresa->query()
            ->select(
                'usuario.id_usuario', 
                'usuario.no_usuario', 
                'usuario.tel_usuario', 
                'usuario.ds_email', 
                'empresa.cep_empresa', 
                'empresa.no_empresa',
                'empresa.plano', 
                'empresa.ref_braip', 
                'empresa.id_empresa', 
                'empresa.nu_cnpj_cpf', 
                'empresa.cid_empresa', 
                'empresa.end_empresa', 
                'empresa.nu_end', 
                'empresa.customerAsaasId', 
                'empresa.subscriptionAsaasId',
                'empresa.dt_criacao',
                'empresa.dt_expiracao',
                'empresa.dt_pagamento'
            )
            ->from('empresa')
            ->leftJoin('usuario', 'empresa.id_empresa', '=', 'usuario.id_empresa')
            ->where('empresa.id_empresa', $companyId)
            ->where('usuario.id_usuario', $idUsuario)
            ->first();

        if ($empresa) {
            // Conta total de profissionais ativos
            $totalFuncionarios = DB::table('usuario')
                ->where('id_empresa', $companyId)
                ->where('in_ativo', true)
                ->count();

            // Conta total de mensagens enviadas/agendadas no mês vigente
            $firstDayOfMonth = Carbon::now()->startOfMonth()->toDateString();
            $totalWhatsappMensagens = DB::table('agenda')
                ->where('id_empresa', $companyId)
                ->whereDate('dt_criacao', '>=', $firstDayOfMonth)
                ->where(function($q) {
                    $q->where('in_lembrete', true)
                      ->orWhere('in_lembrete24', true)
                      ->orWhere('in_confirmacao', true);
                })
                ->count();

            $empresa->total_funcionarios = $totalFuncionarios;
            $empresa->total_whatsapp = $totalWhatsappMensagens;
        }

        return $empresa;
    }
}
