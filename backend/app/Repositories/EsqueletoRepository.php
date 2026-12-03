<?php

namespace App\Repositories;

use App\Interfaces\EsqueletoServiceInterface;
use App\Models\Esqueleto;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class EsqueletoRepository extends BaseRepository implements EsqueletoServiceInterface
{
    protected $esqueleto;

    public function __construct(Esqueleto $esqueleto)
    {
        parent::__construct($esqueleto);
        $this->esqueleto = $esqueleto;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->esqueleto->query()
            ->select('esqueleto.*')
            ->from('esqueleto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_esqueleto', 'desc');

        return $query->get();
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->esqueleto->query()
            ->select('esqueleto.*')
            ->from('esqueleto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_esqueleto', 'desc');
        return $query->get();
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->esqueleto->query()
            ->select('esqueleto.*')
            ->from('esqueleto')
            ->where('id_empresa', $companyId)
            ->where('id_esqueleto', $id)
            ->first();
        return $query->get();
    }


    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->esqueleto->query()
            ->select('esqueleto.*')
            ->from('esqueleto')
            ->where('id_empresa', $companyId)
            ->orderBy('id_esqueleto', 'desc');
        return $query->get();
    }

    // public function getById($id)
    // {
    //     return $this->esqueleto->with(['idUsuarioAlteracao', 'idUsuarioCriacao'])->findOrFail($id['id_esqueleto']);
    // }

    private function filterNoEsqueleto($query, string $esqueleto)
    {
        return $query->where('no_esqueleto', 'like', '%' . $esqueleto . '%');
    }

    private function filterIdUsuarioCriacao($query, string $esqueleto)
    {
        // dd($esqueleto);
        return $query->where('no_usuario', '=', $esqueleto);
        // return $query->join('corp_seguranca.usuario as u', 'id_esqueleto', '=', 'id_usuario')->where('no_usuario', '=', $esqueleto);
    }

    private function filterIdUsuarioAlteracao($query, int $esqueleto)
    {
        return $query->where('id_usuario_alteracao', '=', $esqueleto);
    }

    private function filterDtCriacao($query, array $datas)
    {
        return $query->whereBetween('dt_criacao',  $datas);
    }

    private function filterDtalteracao($query, array $datas)
    {
        return $query->whereBetween('dt_alteracao',  $datas);
    }
}
