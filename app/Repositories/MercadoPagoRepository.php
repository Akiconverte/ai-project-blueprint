<?php

namespace App\Repositories;

use App\Interfaces\MercadoPagoServiceInterface;
use App\Models\MercadoPago;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class MercadoPagoRepository extends BaseRepository implements MercadoPagoServiceInterface
{
    protected $mercadoPago;

    public function __construct(MercadoPago $mercadoPago)
    {
        parent::__construct($mercadoPago);
        $this->mercadoPago = $mercadoPago;
    }
    public function search(array $attributes)
    {
        $companyId = $attributes['idEmpresa'];
        $query = $this->mercadoPago->query()
            ->select('mercado_pago_integration.id_empresa', 'mercado_pago_integration.public_key')
            ->from('mercado_pago_integration')
            ->where('id_empresa', $companyId);
        return $query->first();
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->mercadoPago->query()
            ->select('mercado_pago_integration.id_empresa')
            ->from('mercado_pago_integration')
            ->where('id_empresa', $companyId);
        return $query->first();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->mercadoPago->query()
            ->select('mercadoPago.*')
            ->from('mercadoPago')
            ->where('id_empresa', $companyId)
            ->where('id_mercadoPago', $id)
            ->first();
        return $query->get();
    }
}
