<?php

namespace App\Services;

use App\Interfaces\CategoriaServicoServiceInterface;
use App\Repositories\CategoriaServicoRepository;

class CategoriaServicoService extends BaseService implements CategoriaServicoServiceInterface
{
    protected $categoriaServico;

    public function __construct(CategoriaServicoRepository $categoriaServico)
    {
        parent::__construct($categoriaServico);
        $this->categoriaServico = $categoriaServico;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }

    public function getSelect()
    {
        return $this->repository->getSelect();
    }


    public function getById($id)
    {
        return $this->repository->getById($id);
    }
}
