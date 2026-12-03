<?php

namespace App\Services;

use App\Interfaces\ContasAReceberServiceInterface;
use App\Repositories\ContasAReceberRepository;

class ContasAReceberService extends BaseService implements ContasAReceberServiceInterface
{
    protected $contasAReceber;

    public function __construct(ContasAReceberRepository $contasAReceber)
    {
        parent::__construct($contasAReceber);
        $this->contasAReceber = $contasAReceber;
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
