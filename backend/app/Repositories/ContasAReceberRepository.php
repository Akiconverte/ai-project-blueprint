<?php

namespace App\Repositories;

use App\Interfaces\ContasAReceberServiceInterface;
use App\Models\ContasAReceber;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class ContasAReceberRepository extends BaseRepository implements ContasAReceberServiceInterface
{
    protected $contasAReceber;

    public function __construct(ContasAReceber $contasAReceber)
    {
        parent::__construct($contasAReceber);
        $this->contasAReceber = $contasAReceber;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAReceber->query()
            ->select('contas_a_receber.*', 'cliente.no_cliente')
            ->from('contas_a_receber')
            ->leftJoin('vendas', 'contas_a_receber.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('agenda', 'contas_a_receber.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('cliente', function ($join) {
                $join->on('cliente.id_cliente', '=', 'vendas.id_cliente')
                    ->orOn('cliente.id_cliente', '=', 'agenda.id_cliente');
            })
            ->where('contas_a_receber.id_empresa', $companyId)
            ->orderBy('contas_a_receber.id_conta_a_receber', 'desc');

        if (isset($attributes['filtroSelecionado']) && isset($attributes['filtroPesquisa'])) {
            $filtroSelecionado = $attributes['filtroSelecionado'];
            $filtroPesquisa = $attributes['filtroPesquisa'];
            $query = $this->applyFilter($query, $filtroSelecionado, $filtroPesquisa);
        }

        return $query;
    }


    private function applyFilter($query, $filtroSelecionado, $filtroPesquisa)
    {
        switch ($filtroSelecionado) {
            case 'contas':
                return $query->where('contas_a_receber.no_conta_a_receber', 'ilike', '%' . $filtroPesquisa . '%');
            case 'cliente':
                return $query->where('cliente.no_cliente', 'ilike', '%' . $filtroPesquisa . '%');
            case 'status':
                return $query->where('contas_a_receber.status_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'id_transacao':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('contas_a_receber.id_venda', $filtroPesquisa)
                        ->orWhere('contas_a_receber.id_conta_a_receber', $filtroPesquisa)
                        ->orWhere('contas_a_receber.id_agenda', $filtroPesquisa);
                });
            case 'dtPagamento':
                return $query->where('contas_a_receber.dt_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtVencimento':
                return $query->where('contas_a_receber.dt_vencimento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtCriacao':
                return $query->where('contas_a_receber.dt_criacao', 'ilike', '%' . $filtroPesquisa . '%');
            default:
                return $query;
        }
    }


    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAReceber->query()
            ->select('contas_a_receber.*')
            ->from('contas_a_receber')
            ->where('id_empresa', $companyId)
            ->orderBy('id_conta_a_receber', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAReceber->query()
            ->select('contas_a_receber.*')
            ->from('contas_a_receber')
            ->where('id_empresa', $companyId)
            ->where('id_conta_a_receber', $id)
            ->first();
        return $query->get();
    }


    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAReceber->query()
            ->select('contas_a_receber.*')
            ->from('contas_a_receber')
            ->where('id_empresa', $companyId)
            ->orderBy('id_conta_a_receber', 'desc');
        return $query->get();
    }


    public function generateReport(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAReceber->query()
            ->select('contas_a_receber.*', 'cliente.no_cliente')
            ->from('contas_a_receber')
            ->leftJoin('vendas', 'contas_a_receber.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('agenda', 'contas_a_receber.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('cliente', function ($join) {
                $join->on('cliente.id_cliente', '=', 'vendas.id_cliente')
                    ->orOn('cliente.id_cliente', '=', 'agenda.id_cliente');
            })
            ->where('contas_a_receber.id_empresa', $companyId)
            ->orderBy('contas_a_receber.id_conta_a_receber', 'desc');

        if (isset($attributes['cliente'])) {
            $query->where('cliente.no_cliente', $attributes['cliente']);
        }
        if (isset($attributes['status'])) {
            $query->where('contas_a_receber.status_pagamento', $attributes['status']);
        }
        if (isset($attributes['dataInicio'])) {
            $query->whereDate('contas_a_receber.dt_criacao', '>=', $attributes['dataInicio']);
        }
        if (isset($attributes['dataFim'])) {
            $query->whereDate('contas_a_receber.dt_criacao', '<=', $attributes['dataFim']);
        }

        return $query->orderBy('contas_a_receber.id_conta_a_receber', 'desc')->get();
    }
}
