<?php

namespace App\Services;

use App\Interfaces\CargoServiceInterface;
use App\Repositories\CargoRepository;

class CargoService extends BaseService implements CargoServiceInterface
{
    protected $cargo;

    public function __construct(CargoRepository $cargo)
    {
        parent::__construct($cargo);
        $this->cargo = $cargo;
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
}
