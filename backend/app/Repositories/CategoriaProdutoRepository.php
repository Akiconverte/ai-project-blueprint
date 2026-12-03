<?php

namespace App\Repositories;

use App\Interfaces\CategoriaProdutoServiceInterface;
use App\Models\CategoriaProduto;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

/**
 * Class UsuarioRepository.
 */
class CategoriaProdutoRepository extends BaseRepository implements CategoriaProdutoServiceInterface
{
    protected $categoriaProduto;

    public function __construct(CategoriaProduto $categoriaProduto)
    {
        parent::__construct($categoriaProduto);
        $this->categoriaProduto = $categoriaProduto;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaProduto->query()
            ->select('categoria_produto.*')
            ->from('categoria_produto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_categoria', 'desc');

        if (isset($attributes['filtroNoCategoriaProduto'])) {
            $filtroNoCategoriaProduto = $attributes['filtroNoCategoriaProduto'];
            $query = $this->filterNoCategoriaProduto($query, $filtroNoCategoriaProduto);
        }

        return $query;
    }


    private function filterNoCategoriaProduto($query, string $categoriaProduto)
    {
        return $query->where('no_categoria', 'ilike', '%' . $categoriaProduto . '%');
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaProduto->query()
            ->select('categoria_produto.*')
            ->from('categoria_produto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_categoria', 'desc');
        return $query->get();
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaProduto->query()
            ->select('categoria_produto.*')
            ->from('categoria_produto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_categoria', 'desc');
        return $query->get();
    }


    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaProduto->query()
            ->select('categoria_produto.*')
            ->from('categoria_produto')
            ->where('id_empresa', $companyId)
            ->where('id_categoria', $id)
            ->first();
        return $query->get();
    }
}
