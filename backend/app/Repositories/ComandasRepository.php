<?php

namespace App\Repositories;

use App\Interfaces\ComandasServiceInterface;
use App\Models\Comandas;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class ComandasRepository extends BaseRepository implements ComandasServiceInterface
{
    protected $comandas;

    public function __construct(comandas $comandas)
    {
        parent::__construct($comandas);
        $this->comandas = $comandas;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->comandas->query()
            ->select('comandas.*', 'forma_pagamento.no_forma_pagamento', 'cliente.no_cliente', 'usuario.no_usuario')
            ->from('comandas')
            ->leftJoin('agenda', 'comandas.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('cliente', 'comandas.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('vendas', 'comandas.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('forma_pagamento', 'comandas.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->leftJoin('usuario', 'comandas.id_usuario', '=', 'usuario.id_usuario')
            ->where('comandas.id_empresa', $companyId)
            ->orderBy('comandas.id_comanda', 'desc');

        if (isset($attributes['filtroSelecionado']) && isset($attributes['filtroPesquisa'])) {
            $filtroSelecionado = $attributes['filtroSelecionado'];
            $filtroPesquisa = $attributes['filtroPesquisa'];
            $query = $this->applyFilter($query, $filtroSelecionado, $filtroPesquisa);
        }

        return $query;
    }

    public function searchById(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->comandas->query()
            ->select('comandas.*', 'forma_pagamento.no_forma_pagamento', 'cliente.no_cliente', 'usuario.no_usuario')
            ->from('comandas')
            ->leftJoin('agenda', 'comandas.id_agenda', '=', 'agenda.id_agenda')
            ->leftJoin('cliente', 'comandas.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('vendas', 'comandas.id_venda', '=', 'vendas.id_venda')
            ->leftJoin('forma_pagamento', 'comandas.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->leftJoin('usuario', 'comandas.id_usuario', '=', 'usuario.id_usuario')
            ->where('comandas.id_empresa', $companyId)
            ->where('comandas.id_usuario', $idUsuario)
            ->orderBy('comandas.id_comanda', 'desc');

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
            case 'usuario':
                return $query->where('usuario.no_usuario', 'ilike', '%' . $filtroPesquisa . '%');
            case 'cliente':
                return $query->where('cliente.no_cliente', 'ilike', '%' . $filtroPesquisa . '%');
            case 'status':
                return $query->where('comandas.status_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'comanda':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('comandas.id_comanda', $filtroPesquisa);
                });
            case 'dtPagamento':
                return $query->where('comandas.dt_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtCriacao':
                return $query->where('comandas.dt_criacao', 'ilike', '%' . $filtroPesquisa . '%');
            default:
                return $query;
        }
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->comandas->query()
            ->select('comandas.*')
            ->from('comandas')
            ->where('id_empresa', $companyId)
            ->orderBy('id_comanda', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->comandas->query()
            ->select('comandas.*')
            ->from('comandas')
            ->where('id_empresa', $companyId)
            ->where('id_comanda', $id)
            ->first();
        return $query->get();
    }


    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->comandas->query()
            ->select('comandas.*')
            ->from('comandas')
            ->where('id_empresa', $companyId)
            ->orderBy('id_comanda', 'desc');
        return $query->get();
    }
}
