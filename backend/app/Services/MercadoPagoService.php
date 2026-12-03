<?php

namespace App\Services;

use App\Interfaces\MercadoPagoServiceInterface;
use App\Repositories\MercadoPagoRepository;
use Exception;
use Illuminate\Support\Facades\Http;
use MercadoPago\SDK;
use MercadoPago\Payment;

class MercadoPagoService extends BaseService implements MercadoPagoServiceInterface
{
    protected $mercadoPago;

    public function __construct(MercadoPagoRepository $mercadoPago)
    {
        parent::__construct($mercadoPago);
        $this->mercadoPago = $mercadoPago;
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
