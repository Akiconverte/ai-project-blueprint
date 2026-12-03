<?php

namespace App\Services;

use App\Interfaces\ServicoUsuarioServiceInterface;
use App\Repositories\ServicoUsuarioRepository;

class ServicoUsuarioService extends BaseService implements ServicoUsuarioServiceInterface
{
    protected $servicoUsuario;

    public function __construct(ServicoUsuarioRepository $servicoUsuario)
    {
        parent::__construct($servicoUsuario);
        $this->servicoUsuario = $servicoUsuario;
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
