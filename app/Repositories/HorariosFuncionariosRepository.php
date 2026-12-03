<?php

namespace App\Repositories;

use App\Interfaces\HorariosFuncionariosServiceInterface;
use App\Models\HorariosFuncionarios;
use Illuminate\Support\Facades\Auth;

/**
 * Class HorarioRepository.
 */
class HorariosFuncionariosRepository extends BaseRepository implements HorariosFuncionariosServiceInterface
{
    protected $horariosFuncionario;

    public function __construct(HorariosFuncionarios $horariosFuncionario)
    {
        parent::__construct($horariosFuncionario);
        $this->horariosFuncionario = $horariosFuncionario;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->horariosFuncionario->query()
            ->select('horarios_funcionarios.*')
            ->from('horarios_funcionarios')
            ->where('id_empresa', $companyId)
            ->orderBy('id_horario_funcionario', 'desc');

        return $query;
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->horariosFuncionario->query()
            ->select('horarios_funcionarios.*')
            ->from('horarios_funcionarios')
            ->where('id_empresa', $companyId)
            ->orderBy('id_horario_funcionario', 'desc');
        return $query;
    }

    public function getAllId($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->horariosFuncionario->query()
            ->select('horarios_funcionarios.*')
            ->from('horarios_funcionarios')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $id)
            ->get();
        return $query;
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->horariosFuncionario->query()
            ->select('horarios_funcionarios.*')
            ->from('horarios_funcionarios')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $id)
            ->first();
        return $query;
    }
}
