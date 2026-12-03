<?php

namespace App\Repositories;

use App\Interfaces\CompraServiceInterface;
use App\Models\Compra;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class CompraRepository extends BaseRepository implements CompraServiceInterface
{
    protected $compra;

    public function __construct(Compra $compra)
    {
        parent::__construct($compra);
        $this->compra = $compra;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->compra->query()
            ->select('compra.*', 'produto.no_pro', 'produto.preco_compra', 'produto.ds_foto', 'fornecedor.no_fornecedor')
            ->from('compra')
            ->leftJoin('produto', 'compra.id_pro', '=', 'produto.id_pro')
            ->leftJoin('fornecedor', 'compra.id_fornecedor', '=', 'fornecedor.id_fornecedor')
            ->where('compra.id_empresa', $companyId)
            ->orderBy('compra.id_compra', 'desc');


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
            case 'produto':
                return $query->where('produto.no_pro', 'ilike', '%' . $filtroPesquisa . '%');
            case 'status':
                return $query->where('compra.status_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'id_transacao':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('compra.id_compra', $filtroPesquisa);
                });
            case 'dtPagamento':
                return $query->where('compra.dt_compra', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtCriacao':
                return $query->where('compra.dt_criacao', 'ilike', '%' . $filtroPesquisa . '%');
            default:
                return $query;
        }
    }


    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->compra->query()
            ->select('compra.*')
            ->from('compra')
            ->where('id_empresa', $companyId)
            ->orderBy('id_compra', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->compra->query()
            ->select('compra.*')
            ->from('compra')
            ->where('id_empresa', $companyId)
            ->where('id_compra', $id)
            ->first();
        return $query->get();
    }


    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->compra->query()
            ->select('compra.*')
            ->from('compra')
            ->where('id_empresa', $companyId)
            ->orderBy('id_compra', 'desc');
        return $query->get();
    }


    public function generateReport(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->compra->query()
            ->select('compra.*', 'produto.no_pro', 'produto.preco_compra', 'produto.ds_foto', 'fornecedor.no_fornecedor')
            ->from('compra')
            ->leftJoin('produto', 'compra.id_pro', '=', 'produto.id_pro')
            ->leftJoin('fornecedor', 'compra.id_fornecedor', '=', 'fornecedor.id_fornecedor')
            ->where('compra.id_empresa', $companyId);

        // Aplicar filtros
        if (isset($attributes['produto'])) {
            $query->where('produto.no_pro', 'ilike', '%' . $attributes['produto'] . '%');
        }
        if (isset($attributes['fornecedor'])) {
            $query->where('fornecedor.no_fornecedor', $attributes['fornecedor']);
        }
        if (isset($attributes['status'])) {
            $query->where('compra.status_pagamento', $attributes['status']);
        }
        if (isset($attributes['dataInicio'])) {
            $query->whereDate('compra.dt_criacao', '>=', $attributes['dataInicio']);
        }
        if (isset($attributes['dataFim'])) {
            $query->whereDate('compra.dt_criacao', '<=', $attributes['dataFim']);
        }

        return $query->orderBy('compra.id_compra', 'desc')->get();
    }
}
