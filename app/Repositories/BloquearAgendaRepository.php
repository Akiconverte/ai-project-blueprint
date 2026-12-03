<?php

namespace App\Repositories;

use App\Interfaces\BloquearAgendaServiceInterface;
use App\Models\BloquearAgenda;
use App\Models\Usuario;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class BloquearAgendaRepository extends BaseRepository implements BloquearAgendaServiceInterface
{
    protected $bloquearAgenda;

    public function __construct(BloquearAgenda $bloquearAgenda)
    {
        parent::__construct($bloquearAgenda);
        $this->bloquearAgenda = $bloquearAgenda;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->bloquearAgenda->query()
            ->select('bloquear_agenda.*', 'usuario.no_usuario')
            ->from('bloquear_agenda')
            ->leftJoin('usuario', 'bloquear_agenda.id_usuario', '=', 'usuario.id_usuario')
            ->where('bloquear_agenda.id_empresa', $companyId)
            ->orderBy('bloquear_agenda.id_bloquear_agenda', 'desc');

        if (isset($attributes['filtroNoUsuario'])) {
            $filtroNoUsuario = $attributes['filtroNoUsuario'];
            $query = $this->filterNoUsuario($query, $filtroNoUsuario);
        }

        return $query;
    }

    public function searchById(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->bloquearAgenda->query()
            ->select('bloquear_agenda.*', 'usuario.no_usuario')
            ->from('bloquear_agenda')
            ->leftJoin('usuario', 'bloquear_agenda.id_usuario', '=', 'usuario.id_usuario')
            ->where('bloquear_agenda.id_empresa', $companyId)
            ->where('bloquear_agenda.id_usuario', $idUsuario)
            ->orderBy('bloquear_agenda.id_bloquear_agenda', 'desc');

        if (isset($attributes['filtroNoUsuario'])) {
            $filtroNoUsuario = $attributes['filtroNoUsuario'];
            $query = $this->filterNoUsuario($query, $filtroNoUsuario);
        }

        return $query;
    }

    private function filterNoUsuario($query, string $Usuario)
    {
        return $query->where('no_usuario', 'ilike', '%' . $Usuario . '%');
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->bloquearAgenda->query()
            ->select('bloquear_agenda.*')
            ->from('bloquear_agenda')
            ->where('id_empresa', $companyId)
            ->orderBy('id_bloquear_agenda', 'desc');
        return $query;
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->bloquearAgenda->query()
            ->select('usuario.*')
            ->from('usuario')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $idUsuario)
            ->orderBy('id_usuario', 'desc');
        return $query->get();
    }


    public function getAllId($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->bloquearAgenda->query()
            ->select('bloquear_agenda.*')
            ->from('bloquear_agenda')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $id)
            ->get();
        return $query;
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->bloquearAgenda->query()
            ->select('bloquear_agenda.*')
            ->from('bloquear_agenda')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $id)
            ->first();
        return $query;
    }
}
