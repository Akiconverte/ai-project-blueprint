<?php

namespace App\Repositories;

use App\Interfaces\FornecedorServiceInterface;
use App\Models\Fornecedor;
use Illuminate\Support\Facades\Auth;

/**
 * Class FornecedorRepository.
 */
class FornecedorRepository extends BaseRepository implements FornecedorServiceInterface
{
    protected $fornecedor;

    public function __construct(Fornecedor $fornecedor)
    {
        parent::__construct($fornecedor);
        $this->fornecedor = $fornecedor;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->fornecedor->query()
            ->select('fornecedor.*')
            ->from('fornecedor')
            ->where('id_empresa', $companyId)
            ->orderBy('id_fornecedor', 'desc');

        return $query->get();
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->fornecedor->query()
            ->select('fornecedor.*')
            ->from('fornecedor')
            ->where('id_empresa', $companyId)
            ->orderBy('id_fornecedor', 'desc');
        return $query;
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->fornecedor->query()
            ->select('fornecedor.*')
            ->from('fornecedor')
            ->where('id_empresa', $companyId)
            ->where('in_ativo', '=', true)
            ->orderBy('id_fornecedor', 'desc');
        return $query->get();
    }


    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->fornecedor->query()
            ->select('fornecedor.*')
            ->from('fornecedor')
            ->where('id_empresa', $companyId)
            ->where('id_fornecedor', $id)
            ->first();
        return $query->get();
    }
}
