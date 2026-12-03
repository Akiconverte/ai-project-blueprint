<?php

namespace App\Services;

use App\Interfaces\CategoriaProdutoServiceInterface;
use App\Repositories\CategoriaProdutoRepository;

class CategoriaProdutoService extends BaseService implements CategoriaProdutoServiceInterface
{
    protected $categoriaProduto;

    public function __construct(CategoriaProdutoRepository $categoriaProduto)
    {
        parent::__construct($categoriaProduto);
        $this->categoriaProduto = $categoriaProduto;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }

    public function getSelect()
    {
        return $this->repository->getSelect();
    }


    public function getById($id)
    {
        return $this->repository->getById($id);
    }
}
