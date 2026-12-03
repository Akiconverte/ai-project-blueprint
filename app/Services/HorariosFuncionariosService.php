<?php

namespace App\Services;

use App\Interfaces\HorariosFuncionariosServiceInterface;
use App\Repositories\HorariosFuncionariosRepository;

class HorariosFuncionariosService extends BaseService implements HorariosFuncionariosServiceInterface
{
    protected $horariosFuncionario;

    public function __construct(HorariosFuncionariosRepository $horariosFuncionario)
    {
        parent::__construct($horariosFuncionario);
        $this->horariosFuncionario = $horariosFuncionario;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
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
