<?php

namespace App\Repositories;

use App\Interfaces\ProdutoServiceInterface;
use App\Models\Produto;
use Illuminate\Support\Facades\Auth;

/**
 * Class ProdutoRepository.
 */
class ProdutoRepository extends BaseRepository implements ProdutoServiceInterface
{
    protected $produto;

    public function __construct(Produto $produto)
    {
        parent::__construct($produto);
        $this->produto = $produto;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->produto->query()
            ->select('produto.*', 'categoria_produto.no_categoria')
            ->from('produto')
            ->leftJoin('categoria_produto', 'produto.id_categoria', '=', 'categoria_produto.id_categoria')
            ->where('produto.id_empresa', $companyId)
            ->orderBy('produto.id_pro', 'desc');

        if (isset($attributes['filtroNoProduto'])) {
            $filtroNoProduto = $attributes['filtroNoProduto'];
            $query = $this->filterNoProduto($query, $filtroNoProduto);
        }

        return $query;
    }


    private function filterNoProduto($query, string $produto)
    {
        return $query->where('no_pro', 'ilike', '%' . $produto . '%');
    }

    public function searchRetorno(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $tipoConsumo = "Consumo";
        $query = $this->produto->query()
            ->select('produto.*', 'categoria_produto.no_categoria')
            ->from('produto')
            ->leftJoin('categoria_produto', 'produto.id_categoria', '=', 'categoria_produto.id_categoria')
            ->where('produto.id_empresa', $companyId)
            ->where('produto.tipo_pro', $tipoConsumo)
            ->orderBy('produto.id_pro', 'desc');

        return $query;
    }


    public function searchEmp(array $attributes)
    {
        $companyId = $attributes['empresa'];
        $query = $this->produto->query()
            ->select('produto.*', 'categoria_produto.no_categoria')
            ->from('produto')
            ->leftJoin('categoria_produto', 'produto.id_categoria', '=', 'categoria_produto.id_categoria')
            ->where('produto.id_empresa', $companyId)
            ->where('produto.in_ativo', true)
            ->orderBy('produto.id_pro', 'desc');

        return $query;
    }


    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->produto->query()
            ->select('produto.*')
            ->from('produto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_pro', 'desc');
        return $query->get();
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->produto->query()
            ->select('produto.*')
            ->from('produto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_pro', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->produto->query()
            ->select('produto.*')
            ->from('produto')
            ->where('id_empresa', $companyId)
            ->where('id_pro', $id)
            ->first();
        return $query->get();
    }
}
