<?php

namespace App\Services;

use App\Interfaces\SaidaProServiceInterface;
use App\Repositories\SaidaProRepository;

class SaidaProService extends BaseService implements SaidaProServiceInterface
{
    protected $saidaPro;

    public function __construct(SaidaProRepository $saidaPro)
    {
        parent::__construct($saidaPro);
        $this->saidaPro = $saidaPro;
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
