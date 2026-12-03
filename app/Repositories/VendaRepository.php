<?php

namespace App\Repositories;

use App\Interfaces\VendaServiceInterface;
use App\Models\Venda;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class VendaRepository extends BaseRepository implements VendaServiceInterface
{
    protected $venda;

    public function __construct(Venda $venda)
    {
        parent::__construct($venda);
        $this->venda = $venda;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->venda->query()
            ->select('vendas.*', 'produto.no_pro', 'produto.preco_compra', 'produto.ds_foto', 'cliente.no_cliente', 'usuario.no_usuario', 'forma_pagamento.no_forma_pagamento')
            ->from('vendas')
            ->leftJoin('produto', 'vendas.id_pro', '=', 'produto.id_pro')
            ->leftJoin('cliente', 'vendas.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'vendas.id_usuario', '=', 'usuario.id_usuario')
            ->leftJoin('forma_pagamento', 'vendas.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->where('vendas.id_empresa', $companyId)
            ->orderBy('vendas.id_venda', 'desc');

        if (isset($attributes['filtroSelecionado']) && isset($attributes['filtroPesquisa'])) {
            $filtroSelecionado = $attributes['filtroSelecionado'];
            $filtroPesquisa = $attributes['filtroPesquisa'];
            $query = $this->applyFilter($query, $filtroSelecionado, $filtroPesquisa);
        }

        return $query;
    }




    public function generateReport(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->venda->query()
            ->select('vendas.*', 'produto.no_pro', 'produto.preco_compra', 'produto.ds_foto', 'cliente.no_cliente', 'usuario.no_usuario', 'forma_pagamento.no_forma_pagamento')
            ->from('vendas')
            ->leftJoin('produto', 'vendas.id_pro', '=', 'produto.id_pro')
            ->leftJoin('cliente', 'vendas.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'vendas.id_usuario', '=', 'usuario.id_usuario')
            ->leftJoin('forma_pagamento', 'vendas.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->where('vendas.id_empresa', $companyId);

        // Aplicar filtros
        if (isset($attributes['produto'])) {
            $query->where('produto.no_pro', 'ilike', '%' . $attributes['produto'] . '%');
        }
        if (isset($attributes['cliente'])) {
            $query->where('cliente.no_cliente', $attributes['cliente']);
        }
        if (isset($attributes['usuario'])) {
            $query->where('usuario.no_usuario', $attributes['usuario']);
        }
        if (isset($attributes['status'])) {
            $query->where('vendas.status', $attributes['status']);
        }
        if (isset($attributes['dataInicio'])) {
            $query->whereDate('vendas.dt_criacao', '>=', $attributes['dataInicio']);
        }
        if (isset($attributes['dataFim'])) {
            $query->whereDate('vendas.dt_criacao', '<=', $attributes['dataFim']);
        }

        return $query->orderBy('vendas.id_venda', 'desc')->get();
    }


    private function applyFilter($query, $filtroSelecionado, $filtroPesquisa)
    {
        switch ($filtroSelecionado) {
            case 'cliente':
                return $query->where('cliente.no_cliente', 'ilike', '%' . $filtroPesquisa . '%');
            case 'produto':
                return $query->where('produto.no_pro', 'ilike', '%' . $filtroPesquisa . '%');
            case 'usuario':
                return $query->where('usuario.no_usuario', 'ilike', '%' . $filtroPesquisa . '%');
            case 'status':
                return $query->where('vendas.status', 'ilike', '%' . $filtroPesquisa . '%');
            case 'formaPagamento':
                return $query->where('forma_pagamento.no_forma_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'id_transacao':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('vendas.id_venda', $filtroPesquisa);
                });
            case 'dtPagamento':
                return $query->where('vendas.dt_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtCriacao':
                return $query->where('vendas.dt_criacao', 'ilike', '%' . $filtroPesquisa . '%');
            case 'comanda':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('vendas.id_comanda', $filtroPesquisa);
                });
            default:
                return $query;
        }
    }


    public function searchVendaComanda(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idComanda = $attributes['id_comanda'];
        $query = $this->venda->query()
            ->select('vendas.*', 'produto.no_pro', 'produto.preco_compra', 'produto.ds_foto', 'cliente.no_cliente', 'usuario.no_usuario', 'forma_pagamento.no_forma_pagamento')
            ->from('vendas')
            ->leftJoin('produto', 'vendas.id_pro', '=', 'produto.id_pro')
            ->leftJoin('cliente', 'vendas.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'vendas.id_usuario', '=', 'usuario.id_usuario')
            ->leftJoin('forma_pagamento', 'vendas.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->where('vendas.id_empresa', $companyId)
            ->where('vendas.id_comanda', $idComanda)
            ->where('vendas.status', '!=', 'Cancelada')
            ->orderBy('vendas.id_venda', 'desc');

        return $query;
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->venda->query()
            ->select('vendas.*')
            ->from('vendas')
            ->where('id_empresa', $companyId)
            ->orderBy('id_venda', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->venda->query()
            ->select('vendas.*')
            ->from('vendas')
            ->where('id_empresa', $companyId)
            ->where('id_venda', $id)
            ->first();
        return $query->get();
    }
}
