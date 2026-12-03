<?php

namespace App\Services;

use App\Interfaces\ComandasServiceInterface;
use App\Repositories\ComandasRepository;

class ComandasService extends BaseService implements ComandasServiceInterface
{
    protected $comandas;

    public function __construct(ComandasRepository $comandas)
    {
        parent::__construct($comandas);
        $this->comandas = $comandas;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function searchById(array $attributes)
    {
        return $this->repository->searchById($attributes);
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
