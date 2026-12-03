<?php

namespace App\Repositories;

use App\Interfaces\ServicoServiceInterface;
use App\Models\Servico;
use Illuminate\Support\Facades\Auth;


class ServicoRepository extends BaseRepository implements ServicoServiceInterface
{
    protected $servico;

    public function __construct(Servico $servico)
    {
        parent::__construct($servico);
        $this->servico = $servico;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servico->query()
            ->select('servicos.*',  'categoria_servico.no_categoria')
            ->from('servicos')
            ->leftJoin('categoria_servico', 'servicos.id_categoria', '=', 'categoria_servico.id_categoria')
            ->where('servicos.id_empresa', $companyId)
            ->orderBy('servicos.id_servico', 'desc');

        if (isset($attributes['filtroNoServico'])) {
            $filtroNoServico = $attributes['filtroNoServico'];
            $query = $this->filterNoServico($query, $filtroNoServico);
        }

        return $query;
    }


    private function filterNoServico($query, string $servico)
    {
        return $query->where('no_servico', 'ilike', '%' . $servico . '%');
    }


    public function searchEmp(array $attributes)
    {
        $companyId = $attributes['empresa'];
        $query = $this->servico->query()
            ->select('servicos.*',  'categoria_servico.no_categoria')
            ->from('servicos')
            ->leftJoin('categoria_servico', 'servicos.id_categoria', '=', 'categoria_servico.id_categoria')
            ->where('servicos.id_empresa', $companyId)
            ->where('servicos.in_ativo', true)
            ->orderBy('servicos.id_servico', 'desc');

        return $query;
    }




    public function getAllId($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servico->query()
            ->select('servicos.*')
            ->from('servicos')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $id)
            ->get();
        return $query;
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servico->query()
            ->select('servicos.*')
            ->from('servicos')
            ->where('id_empresa', $companyId)
            ->orderBy('id_servico', 'desc');
        return $query->get();
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servico->query()
            ->select('servicos.*')
            ->from('servicos')
            ->where('id_empresa', $companyId)
            ->where('servicos.in_ativo', true)
            ->orderBy('id_servico', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servico->query()
            ->select('servicos.*')
            ->from('servicos')
            ->where('id_empresa', $companyId)
            ->where('id_servico', $id)
            ->first();
        return $query->get();
    }
}
