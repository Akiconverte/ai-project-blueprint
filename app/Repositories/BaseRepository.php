<?php

namespace App\Repositories;

use App\Interfaces\BaseServiceInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;

/**
 * Class BaseRepository.
 */
class BaseRepository implements BaseServiceInterface
{
    protected $model;

    public function __construct(Model $model)
    {
        $this->model = $model;
    }

    public function getAll()
    {
        return $this->model->all();
    }

    public function getAllById()
    {
        return $this->model->all();
    }

    public function getUser()
    {
        return $this->model->all();
    }

    public function getSelect()
    {
        return $this->model->all();
    }

    public function getAllId($id)
    {
        return $this->model->all($id);
    }

    public function search(array $attributes)
    {
        return true;
    }

    public function getStatusPagamento(array $attributes)
    {
        return true;
    }

    public function getCli(array $attributes)
    {
        return true;
    }

    public function searchEmp(array $attributes)
    {
        return true;
    }

    public function searchAReceber(array $attributes)
    {
        return true;
    }

    public function searchAPagar(array $attributes)
    {
        return true;
    }

    public function searchById(array $attributes)
    {
        return true;
    }

    public function generateReport(array $attributes)
    {
        return true;
    }

    public function searchVendaComanda(array $attributes)
    {
        return true;
    }

    public function searchAgendaComanda(array $attributes)
    {
        return true;
    }

    public function searchComissao(array $attributes)
    {
        return true;
    }

    public function searchCalendario(array $attributes)
    {
        return true;
    }

    public function searchCalendarioById(array $attributes)
    {
        return true;
    }

    public function searchRetorno(array $attributes)
    {
        return true;
    }

    public function getData(array $attributes)
    {
        return true;
    }

    public function getById($id)
    {
        return $this->model->findOrFail($id);
    }

    public function create(array $attributes)
    {

        return $this->model->create($attributes);
    }

    public function create2(array $attributes)
    {

        return $this->model->create2($attributes);
    }

    public function processUserData(array $attributes)
    {

        return $this->model->processUserData($attributes);
    }

    public function update($model, array $attributes)
    {

        return $model->update($attributes);
    }

    public function delete($model)
    {

        return $model->delete($model);
    }
}
