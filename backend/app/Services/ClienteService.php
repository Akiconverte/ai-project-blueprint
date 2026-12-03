<?php

namespace App\Services;

use App\Interfaces\ClienteServiceInterface;
use App\Repositories\ClienteRepository;

class ClienteService extends BaseService implements ClienteServiceInterface
{
    protected $cliente;

    public function __construct(ClienteRepository $cliente)
    {
        parent::__construct($cliente);
        $this->cliente = $cliente;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function getCli(array $attributes)
    {
        return $this->repository->getCli($attributes);
    }

    public function searchEmp(array $attributes)
    {
        return $this->repository->searchEmp($attributes);
    }

    public function searchRetorno(array $attributes)
    {
        return $this->repository->searchRetorno($attributes);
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
