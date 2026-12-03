<?php

namespace App\Services;

use App\Interfaces\EsqueletoServiceInterface;
use App\Repositories\EsqueletoRepository;

class EsqueletoService extends BaseService implements EsqueletoServiceInterface
{
    protected $esqueleto;

    public function __construct(EsqueletoRepository $esqueleto)
    {
        parent::__construct($esqueleto);
        $this->esqueleto = $esqueleto;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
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
