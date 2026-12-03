<?php

namespace App\Services;

use App\Interfaces\UsuarioServiceInterface;
use App\Repositories\UsuarioRepository;

class UsuarioService extends BaseService implements UsuarioServiceInterface
{
    protected $usuario;

    public function __construct(UsuarioRepository $usuario)
    {
        parent::__construct($usuario);
        $this->usuario = $usuario;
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

    public function getUser()
    {
        return $this->repository->getUser();
    }

    public function getById($id)
    {
        return $this->repository->getById($id);
    }
}
