<?php

namespace App\Interfaces;

interface BaseServiceInterface
{
    public function getAll();

    public function getAllById();

    public function getUser();

    public function getSelect();

    public function search(array $attributes);

    public function getStatusPagamento(array $attributes);

    public function getCli(array $attributes);

    public function searchAReceber(array $attributes);

    public function searchAPagar(array $attributes);

    public function searchById(array $attributes);

    public function generateReport(array $attributes);

    public function searchVendaComanda(array $attributes);

    public function searchCalendario(array $attributes);

    public function searchCalendarioById(array $attributes);

    public function searchAgendaComanda(array $attributes);

    public function searchComissao(array $attributes);

    public function searchRetorno(array $attributes);

    public function getData(array $attributes);

    public function getById($id);

    public function getAllId($id);

    public function create(array $attributes);

    public function create2(array $attributes);

    public function processUserData(array $attributes);

    public function update($id, array $attributes);

    public function delete($id);
}
