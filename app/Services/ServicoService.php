<?php

namespace App\Services;

use App\Interfaces\ServicoServiceInterface;
use App\Repositories\ServicoRepository;

class ServicoService extends BaseService implements ServicoServiceInterface
{
    protected $servico;

    public function __construct(ServicoRepository $servico)
    {
        parent::__construct($servico);
        $this->servico = $servico;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function searchEmp(array $attributes)
    {
        return $this->repository->searchEmp($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }

    public function getSelect()
    {
        return $this->repository->getSelect();
    }

    public function getAllId($id)
    {
        return $this->repository->getAllId($id);
    }

    public function getById($id)
    {
        return $this->repository->getById($id);
    }
}
