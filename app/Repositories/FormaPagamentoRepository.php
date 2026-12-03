<?php

namespace App\Repositories;

use App\Interfaces\FormaPagamentoServiceInterface;
use App\Models\FormaPagamento;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class FormaPagamentoRepository extends BaseRepository implements FormaPagamentoServiceInterface
{
    protected $formaPagamento;

    public function __construct(FormaPagamento $formaPagamento)
    {
        parent::__construct($formaPagamento);
        $this->formaPagamento = $formaPagamento;
    }

    public function search(array $attributes)
    {  $companyId = Auth::user()->id_empresa;
        $query = $this->formaPagamento->query()
            ->select('forma_pagamento.*')
            ->from('forma_pagamento')
            ->where('id_empresa', $companyId)
            ->orderBy('id_forma_pagamento', 'desc');

        if (isset($attributes['filtroNoFormaPagamento'])) {
            $filtroNoFormaPagamento = $attributes['filtroNoFormaPagamento'];
            $query = $this->filterNoFormaPagamento($query, $filtroNoFormaPagamento);
        }

        return $query;
    }


    private function filterNoFormaPagamento($query, string $formaPagamento)
    {
        return $query->where('no_forma_pagamento', 'ilike', '%' . $formaPagamento . '%');
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->formaPagamento->query()
            ->select('forma_pagamento.*')
            ->from('forma_pagamento')
            ->where('id_empresa', $companyId)
            ->orderBy('id_forma_pagamento', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->formaPagamento->query()
            ->select('forma_pagamento.*')
            ->from('forma_fagamento')
            ->where('id_empresa', $companyId)
            ->where('id_forma_pagamento', $id)
            ->first();
        return $query->get();
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->formaPagamento->query()
            ->select('forma_pagamento.*')
            ->from('forma_pagamento')
            ->where('id_empresa', $companyId)
            ->orderBy('id_forma_pagamento', 'desc');
        return $query->get();
    }
}
