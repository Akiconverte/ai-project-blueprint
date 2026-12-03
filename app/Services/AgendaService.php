<?php

namespace App\Services;

use App\Interfaces\AgendaServiceInterface;
use App\Repositories\AgendaRepository;

class AgendaService extends BaseService implements AgendaServiceInterface
{
    protected $agenda;

    public function __construct(AgendaRepository $agenda)
    {
        parent::__construct($agenda);
        $this->agenda = $agenda;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function searchEmp(array $attributes)
    {
        return $this->repository->searchEmp($attributes);
    }

    public function getStatusPagamento(array $attributes)
    {
        return $this->repository->getStatusPagamento($attributes);
    }

    public function searchRetorno(array $attributes)
    {
        return $this->repository->searchRetorno($attributes);
    }

    public function searchById(array $attributes)
    {
        return $this->repository->searchById($attributes);
    }

    public function searchAgendaComanda(array $attributes)
    {
        return $this->repository->searchAgendaComanda($attributes);
    }

    public function searchCalendario(array $attributes)
    {
        return $this->repository->searchCalendario($attributes);
    }

    public function searchCalendarioById(array $attributes)
    {
        return $this->repository->searchCalendarioById($attributes);
    }

    public function getData(array $attributes)
    {
        return $this->repository->getData($attributes);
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
