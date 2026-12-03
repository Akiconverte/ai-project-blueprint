<?php

namespace App\Services;

use App\Interfaces\EmpresaServiceInterface;
use App\Repositories\EmpresaRepository;

class EmpresaService extends BaseService implements EmpresaServiceInterface
{
    protected $empresa;

    public function __construct(EmpresaRepository $empresa)
    {
        parent::__construct($empresa);
        $this->empresa = $empresa;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function searchAPagar(array $attributes)
    {
        return $this->repository->searchAPagar($attributes);
    }

    public function searchEmp(array $attributes)
    {
        return $this->repository->searchEmp($attributes);
    }

    public function searchRetorno(array $attributes)
    {
        return $this->repository->searchRetorno($attributes);
    }

    public function searchAReceber(array $attributes)
    {
        return $this->repository->searchAReceber($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }

    public function getAllById()
    {
        return $this->repository->getAllById();
    }

    public function getById($id)
    {
        return $this->repository->getById($id);
    }
}
