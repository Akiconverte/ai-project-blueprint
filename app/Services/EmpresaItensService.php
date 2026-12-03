<?php

namespace App\Services;

use App\Interfaces\EmpresaItensServiceInterface;
use App\Repositories\EmpresaItensRepository;

class EmpresaItensService extends BaseService implements EmpresaItensServiceInterface
{
    protected $empresaItens;

    public function __construct(EmpresaItensRepository $empresaItens)
    {
        parent::__construct($empresaItens);
        $this->empresaItens = $empresaItens;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function searchAPagar(array $attributes)
    {
        return $this->repository->searchAPagar($attributes);
    }

    public function searchAReceber(array $attributes)
    {
        return $this->repository->searchAReceber($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }

    public function getById($id)
    {
        return $this->repository->getById($id);
    }
}
