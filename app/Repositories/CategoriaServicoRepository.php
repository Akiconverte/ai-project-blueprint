<?php

namespace App\Repositories;

use App\Interfaces\CategoriaServicoServiceInterface;
use App\Models\CategoriaServico;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

/**
 * Class UsuarioRepository.
 */
class CategoriaServicoRepository extends BaseRepository implements CategoriaServicoServiceInterface
{
    protected $categoriaServico;

    public function __construct(CategoriaServico $categoriaServico)
    {
        parent::__construct($categoriaServico);
        $this->categoriaServico = $categoriaServico;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaServico->query()
            ->select('categoria_servico.*')
            ->from('categoria_servico')
            ->where('id_empresa', $companyId)
            ->orderBy('id_categoria', 'desc');

        if (isset($attributes['filtroNoCategoriaServico'])) {
            $filtroNoCategoriaServico = $attributes['filtroNoCategoriaServico'];
            $query = $this->filterNoCategoriaServico($query, $filtroNoCategoriaServico);
        }

        return $query;
    }


    private function filterNoCategoriaServico($query, string $categoriaServico)
    {
        return $query->where('no_categoria', 'ilike', '%' . $categoriaServico . '%');
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaServico->query()
            ->select('categoria_servico.*')
            ->from('categoria_servico')
            ->where('id_empresa', $companyId)
            ->orderBy('id_categoria', 'desc');
        return $query->get();
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaServico->query()
            ->select('categoria_servico.*')
            ->from('categoria_servico')
            ->where('id_empresa', $companyId)
            ->orderBy('id_categoria', 'desc');
        return $query->get();
    }


    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->categoriaServico->query()
            ->select('categoria_servico.*')
            ->from('categoria_servico')
            ->where('id_empresa', $companyId)
            ->where('id_categoria', $id)
            ->first();
        return $query->get();
    }
}
