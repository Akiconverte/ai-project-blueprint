<?php

namespace App\Repositories;

use App\Interfaces\EmpresaItensServiceInterface;
use App\Models\EmpresaItens;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Class EmpresaItensRepository.
 */
class EmpresaItensRepository extends BaseRepository implements EmpresaItensServiceInterface
{
    protected $empresaItens;

    public function __construct(EmpresaItens $empresaItens)
    {
        parent::__construct($empresaItens);
        $this->empresaItens = $empresaItens;
    }


    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->empresaItens->query()
            ->select('empresa_itens.*')
            ->from('empresa_itens')
            ->where('id_empresa', $companyId)
            ->get();
        return $query;
    }


    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->empresaItens->query()
            ->select('empresa_itens.*')
            ->from('empresa_itens')
            ->where('id_empresa', $companyId)
            ->first();
        return $query;
    }

    public function getById($id)
    {
        $query = $this->empresaItens->query()
            ->select('empresa.no_empresa', 'empresa.tel_empresa', 'empresa.cep_empresa', 'empresa.tel_empresa', 'empresa.cid_empresa', 'empresa.end_empresa', 'empresa_itens.*')
            ->from('empresa_itens')
            ->leftJoin('empresa', 'empresa_itens.id_empresa', '=', 'empresa.id_empresa')
            ->where('empresa_itens.id_empresa', $id)
            ->first();
        return $query;
    }
}
