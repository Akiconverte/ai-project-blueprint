<?php

namespace App\Services;

use App\Interfaces\BaseServiceInterface;

class BaseService implements BaseServiceInterface
{
    protected $repository;

    public function __construct($repository)
    {
        $this->repository = $repository;
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }

    public function getAllById()
    {
        return $this->repository->getAllById();
    }

    public function getUser()
    {
        return $this->repository->getUser();
    }

    public function getSelect()
    {
        return $this->repository->getSelect();
    }

    public function getAllId($id)
    {
        return $this->repository->getAllId($id);
    }

    public function search(array $attributes)
    {
        return $this->repository->search();
    }

    public function getStatusPagamento(array $attributes)
    {
        return $this->repository->getStatusPagamento();
    }

    public function getCli(array $attributes)
    {
        return $this->repository->getCli();
    }

    public function searchEmp(array $attributes)
    {
        return $this->repository->searchEmp();
    }

    public function searchAReceber(array $attributes)
    {
        return $this->repository->searchAReceber();
    }

    public function searchAPagar(array $attributes)
    {
        return $this->repository->searchAPagar();
    }


    public function searchById(array $attributes)
    {
        return $this->repository->searchById();
    }


    public function searchCalendario(array $attributes)
    {
        return $this->repository->searchCalendario();
    }

    public function searchCalendarioById(array $attributes)
    {
        return $this->repository->searchCalendarioById();
    }

    public function searchVendaComanda(array $attributes)
    {
        return $this->repository->searchVendaComanda();
    }

    public function searchAgendaComanda(array $attributes)
    {
        return $this->repository->searchAgendaComanda();
    }

    public function searchComissao(array $attributes)
    {
        return $this->repository->searchComissao();
    }

    public function searchRetorno(array $attributes)
    {
        return $this->repository->searchRetorno();
    }


    public function generateReport(array $attributes)
    {
        return $this->repository->generateReport();
    }

    public function getData(array $attributes)
    {
        return $this->repository->getData();
    }

    public function getById($id)
    {
        return $this->repository->getById($id);
    }

    public function create(array $attributes)
    {
        return $this->repository->create($attributes);
    }

    public function create2(array $attributes)
    {
        return $this->repository->create2($attributes);
    }

    public function processUserData(array $attributes)
    {
        return $this->repository->processUserData($attributes);
    }

    public function update($model, array $attributes)
    {
        return $this->repository->update($model, $attributes);
    }

    public function delete($model)
    {
        return $this->repository->delete($model);
    }
}
