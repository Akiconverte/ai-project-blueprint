<?php

namespace App\Services;

use App\Interfaces\BloquearAgendaServiceInterface;
use App\Repositories\BloquearAgendaRepository;

class BloquearAgendaService extends BaseService implements BloquearAgendaServiceInterface
{
    protected $bloquearAgenda;

    public function __construct(BloquearAgendaRepository $bloquearAgenda)
    {
        parent::__construct($bloquearAgenda);
        $this->bloquearAgenda = $bloquearAgenda;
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
