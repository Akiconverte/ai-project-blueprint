<?php

namespace App\Services;

use App\Interfaces\VendaServiceInterface;
use App\Repositories\VendaRepository;

class VendaService extends BaseService implements VendaServiceInterface
{
    protected $venda;

    public function __construct(VendaRepository $venda)
    {
        parent::__construct($venda);
        $this->venda = $venda;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function searchVendaComanda(array $attributes)
    {
        return $this->repository->searchVendaComanda($attributes);
    }


    public function generateReport(array $attributes)
    {
        return $this->repository->generateReport($attributes);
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
