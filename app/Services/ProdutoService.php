<?php

namespace App\Services;

use App\Interfaces\ProdutoServiceInterface;
use App\Repositories\ProdutoRepository;

class ProdutoService extends BaseService implements ProdutoServiceInterface
{
    protected $produto;

    public function __construct(ProdutoRepository $produto)
    {
        parent::__construct($produto);
        $this->produto = $produto;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function searchRetorno(array $attributes)
    {
        return $this->repository->searchRetorno($attributes);
    }

    public function searchEmp(array $attributes)
    {
        return $this->repository->searchEmp($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }

    public function getById($id)
    {
        return $this->repository->getById($id);
    }

    public function getSelect()
    {
        return $this->repository->getSelect();
    }
}
