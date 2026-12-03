<?php

namespace App\Services;

use App\Interfaces\ContasAPagarServiceInterface;
use App\Repositories\ContasAPagarRepository;

class ContasAPagarService extends BaseService implements ContasAPagarServiceInterface
{
    protected $contasAPagar;

    public function __construct(ContasAPagarRepository $contasAPagar)
    {
        parent::__construct($contasAPagar);
        $this->contasAPagar = $contasAPagar;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function generateReport(array $attributes)
    {
        return $this->repository->generateReport($attributes);
    }

    public function searchComissao(array $attributes)
    {
        return $this->repository->searchComissao($attributes);
    }

    public function searchById(array $attributes)
    {
        return $this->repository->searchById($attributes);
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

    public function getSelect()
    {
        return $this->repository->getSelect();
    }
}
