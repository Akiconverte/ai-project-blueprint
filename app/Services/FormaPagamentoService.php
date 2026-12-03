<?php

namespace App\Services;

use App\Interfaces\FormaPagamentoServiceInterface;
use App\Repositories\FormaPagamentoRepository;

class FormaPagamentoService extends BaseService implements FormaPagamentoServiceInterface
{
    protected $formaPagamento;

    public function __construct(FormaPagamentoRepository $formaPagamento)
    {
        parent::__construct($formaPagamento);
        $this->formaPagamento = $formaPagamento;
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
