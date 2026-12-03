<?php

namespace App\Services;

use App\Interfaces\FornecedorServiceInterface;
use App\Repositories\FornecedorRepository;

class FornecedorService extends BaseService implements FornecedorServiceInterface
{
    protected $fornecedor;

    public function __construct(FornecedorRepository $fornecedor)
    {
        parent::__construct($fornecedor);
        $this->fornecedor = $fornecedor;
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
