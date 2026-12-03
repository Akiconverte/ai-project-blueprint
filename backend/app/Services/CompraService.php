<?php

namespace App\Services;

use App\Interfaces\CompraServiceInterface;
use App\Repositories\CompraRepository;

class CompraService extends BaseService implements CompraServiceInterface
{
    protected $compra;

    public function __construct(CompraRepository $compra)
    {
        parent::__construct($compra);
        $this->compra = $compra;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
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

    public function getSelect()
    {
        return $this->repository->getSelect();
    }
}
