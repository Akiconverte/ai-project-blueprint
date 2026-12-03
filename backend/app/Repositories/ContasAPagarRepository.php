<?php

namespace App\Repositories;

use App\Interfaces\ContasAPagarServiceInterface;
use App\Models\ContasAPagar;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class ContasAPagarRepository extends BaseRepository implements ContasAPagarServiceInterface
{
    protected $contasAPagar;

    public function __construct(ContasAPagar $contasAPagar)
    {
        parent::__construct($contasAPagar);
        $this->contasAPagar = $contasAPagar;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*', 'usuario.no_usuario', 'fornecedor.no_fornecedor')
            ->from('contas_a_pagar')
            ->leftJoin('vendas', 'contas_a_pagar.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('agenda', 'contas_a_pagar.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('compra', 'contas_a_pagar.id_compra', '=', 'compra.id_compra')
            ->leftJoin('fornecedor', 'compra.id_fornecedor', '=', 'fornecedor.id_fornecedor')
            ->leftJoin('usuario', function ($join) {
                $join->on('usuario.id_usuario', '=', 'vendas.id_usuario')
                    ->orOn('usuario.id_usuario', '=', 'agenda.id_usuario');
            })
            ->where('contas_a_pagar.id_empresa', $companyId)
            ->orderBy('contas_a_pagar.id_conta_a_pagar', 'desc');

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
                return $query->where('contas_a_pagar.no_conta_a_pagar', 'ilike', '%' . $filtroPesquisa . '%');
            case 'usuario':
                return $query->where('usuario.no_usuario', 'ilike', '%' . $filtroPesquisa . '%');
            case 'status':
                return $query->where('contas_a_pagar.status_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'id_transacao':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('contas_a_pagar.id_venda', $filtroPesquisa)
                        ->orWhere('contas_a_pagar.id_compra', $filtroPesquisa)
                        ->orWhere('contas_a_pagar.id_conta_a_pagar', $filtroPesquisa)
                        ->orWhere('contas_a_pagar.id_agenda', $filtroPesquisa);
                });
            case 'dtPagamento':
                return $query->where('contas_a_pagar.dt_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtVencimento':
                return $query->where('contas_a_pagar.dt_vencimento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtCriacao':
                return $query->where('contas_a_pagar.dt_criacao', 'ilike', '%' . $filtroPesquisa . '%');
            default:
                return $query;
        }
    }


    public function searchComissao(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*', 'usuario.no_usuario')
            ->from('contas_a_pagar')
            ->leftJoin('vendas', 'contas_a_pagar.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('agenda', 'contas_a_pagar.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('usuario', function ($join) {
                $join->on('usuario.id_usuario', '=', 'vendas.id_usuario')
                    ->orOn('usuario.id_usuario', '=', 'agenda.id_usuario');
            })
            ->where('contas_a_pagar.id_empresa', $companyId)
            ->where('contas_a_pagar.no_conta_a_pagar', 'LIKE', 'Comissão%')
            ->orderBy('contas_a_pagar.id_conta_a_pagar', 'desc');

        if (isset($attributes['filtroSelecionado']) && isset($attributes['filtroPesquisa'])) {
            $filtroSelecionado = $attributes['filtroSelecionado'];
            $filtroPesquisa = $attributes['filtroPesquisa'];
            $query = $this->applyFilterComissao($query, $filtroSelecionado, $filtroPesquisa);
        }

        return $query;
    }



    public function searchById(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*', 'usuario.no_usuario')
            ->from('contas_a_pagar')
            ->leftJoin('vendas', 'contas_a_pagar.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('agenda', 'contas_a_pagar.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('usuario', function ($join) {
                $join->on('usuario.id_usuario', '=', 'vendas.id_usuario')
                    ->orOn('usuario.id_usuario', '=', 'agenda.id_usuario');
            })
            ->where('contas_a_pagar.id_empresa', $companyId)
            ->where(function ($query) use ($idUsuario) {
                $query->where('vendas.id_usuario', $idUsuario)
                    ->orWhere('agenda.id_usuario', $idUsuario);
            })
            ->where('contas_a_pagar.no_conta_a_pagar', 'LIKE', 'Comissão%')
            ->orderBy('contas_a_pagar.id_conta_a_pagar', 'desc');

        if (isset($attributes['filtroSelecionado']) && isset($attributes['filtroPesquisa'])) {
            $filtroSelecionado = $attributes['filtroSelecionado'];
            $filtroPesquisa = $attributes['filtroPesquisa'];
            $query = $this->applyFilterComissao($query, $filtroSelecionado, $filtroPesquisa);
        }

        return $query;
    }


    private function applyFilterComissao($query, $filtroSelecionado, $filtroPesquisa)
    {
        switch ($filtroSelecionado) {
            case 'contas':
                return $query->where('contas_a_pagar.no_conta_a_pagar', 'ilike', '%' . $filtroPesquisa . '%');
            case 'usuario':
                return $query->where('usuario.no_usuario', 'ilike', '%' . $filtroPesquisa . '%');
            case 'status':
                return $query->where('contas_a_pagar.status_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'id_transacao':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('contas_a_pagar.id_venda', $filtroPesquisa)
                        ->orWhere('contas_a_pagar.id_conta_a_pagar', $filtroPesquisa)
                        ->orWhere('contas_a_pagar.id_agenda', $filtroPesquisa);
                });
            case 'dtPagamento':
                return $query->where('contas_a_pagar.dt_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtVencimento':
                return $query->where('contas_a_pagar.dt_vencimento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtCriacao':
                return $query->where('contas_a_pagar.dt_criacao', 'ilike', '%' . $filtroPesquisa . '%');
            default:
                return $query;
        }
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*')
            ->from('contas_a_pagar')
            ->where('id_empresa', $companyId)
            ->orderBy('id_conta_a_pagar', 'desc');
        return $query->get();
    }

    public function getAllById()
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;

        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*')
            ->from('contas_a_pagar')
            ->leftJoin('vendas', 'contas_a_pagar.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('agenda', 'contas_a_pagar.id_agenda', '=', 'agenda.id_agenda')
            ->where('contas_a_pagar.id_empresa', $companyId)
            ->where(function ($query) use ($idUsuario) {
                $query->where('vendas.id_usuario', $idUsuario)
                    ->orWhere('agenda.id_usuario', $idUsuario);
            })
            ->orderBy('contas_a_pagar.id_conta_a_pagar', 'desc');

        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*')
            ->from('contas_a_pagar')
            ->where('id_empresa', $companyId)
            ->where('id_conta_a_pagar', $id)
            ->first();
        return $query->get();
    }


    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*')
            ->from('contas_a_pagar')
            ->where('id_empresa', $companyId)
            ->orderBy('id_conta_a_pagar', 'desc');
        return $query->get();
    }


    public function generateReport(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->contasAPagar->query()
            ->select('contas_a_pagar.*', 'usuario.no_usuario', 'fornecedor.no_fornecedor')
            ->from('contas_a_pagar')
            ->leftJoin('vendas', 'contas_a_pagar.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('agenda', 'contas_a_pagar.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('compra', 'contas_a_pagar.id_compra', '=', 'compra.id_compra')
            ->leftJoin('fornecedor', 'compra.id_fornecedor', '=', 'fornecedor.id_fornecedor')
            ->leftJoin('usuario', function ($join) {
                $join->on('usuario.id_usuario', '=', 'vendas.id_usuario')
                    ->orOn('usuario.id_usuario', '=', 'agenda.id_usuario');
            })
            ->where('contas_a_pagar.id_empresa', $companyId);

        if (isset($attributes['fornecedor'])) {
            $query->where('fornecedor.no_fornecedor', $attributes['fornecedor']);
        }
        if (isset($attributes['usuario'])) {
            $query->where('usuario.no_usuario', $attributes['usuario']);
        }
        if (isset($attributes['status'])) {
            $query->where('contas_a_pagar.status_pagamento', $attributes['status']);
        }
        if (isset($attributes['dataInicio'])) {
            $query->whereDate('contas_a_pagar.dt_criacao', '>=', $attributes['dataInicio']);
        }
        if (isset($attributes['dataFim'])) {
            $query->whereDate('contas_a_pagar.dt_criacao', '<=', $attributes['dataFim']);
        }

        return $query->orderBy('contas_a_pagar.id_conta_a_pagar', 'desc')->get();
    }
}
