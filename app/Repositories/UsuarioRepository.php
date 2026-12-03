<?php

namespace App\Repositories;

use App\Interfaces\UsuarioServiceInterface;
use App\Models\BloquearAgenda;
use App\Models\Usuario;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Class UsuarioRepository.
 */
class UsuarioRepository extends BaseRepository implements UsuarioServiceInterface
{
    protected $usuario;

    public function __construct(Usuario $usuario)
    {
        parent::__construct($usuario);
        $this->usuario = $usuario;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->usuario->query()
            ->select('usuario.*')
            ->from('usuario')
            ->where('id_empresa', $companyId)
            ->orderBy('id_usuario', 'desc');

        return $query;
    }


    public function searchEmp(array $attributes)
    {
        $companyId = $attributes['idEmpresa'];

        if (empty($attributes['dataSelecionada']) || filter_var($attributes['ignorar_escala'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
            return Usuario::query()
                ->select('id_usuario', 'no_usuario', 'ds_foto')
                ->where('id_empresa', $companyId)
                ->where('in_atendimento', true)
                ->where('in_ativo', true)
                ->get();
        }

        $selectedDate = $attributes['dataSelecionada'];
        $formattedDate = Carbon::parse($selectedDate)->format('Y-m-d');

        Carbon::setLocale('pt');
        $diaSemana = strtolower(Carbon::parse($formattedDate)->translatedFormat('l'));

        // Subconsulta para selecionar os IDs dos usuários bloqueados completamente nesse dia
        $subquery = BloquearAgenda::query()
            ->select('id_usuario')
            ->where('id_empresa', $companyId)
            ->whereDate('dt_servico', $formattedDate)
            ->where(function ($query) use ($diaSemana) {
                $query->whereRaw('LOWER(dia_semana) = ?', [$diaSemana])
                    ->orWhereNotNull('horario_inicio');
            })
            ->groupBy('id_usuario')
            ->havingRaw('SUM(EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60) >= (
            SELECT SUM(EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60)
            FROM horarios_funcionarios
            WHERE horarios_funcionarios.id_usuario = bloquear_agenda.id_usuario
            AND LOWER(horarios_funcionarios.dia_semana) = ?
        )', [$diaSemana]);

        // Consulta principal para selecionar os usuários disponíveis nesse dia
        $query = Usuario::query()
            ->select('usuario.id_usuario', 'usuario.no_usuario', 'usuario.ds_foto')
            ->from('usuario')
            ->join('horarios_funcionarios', function ($join) use ($companyId, $diaSemana) {
                $join->on('usuario.id_usuario', '=', 'horarios_funcionarios.id_usuario')
                    ->where('usuario.id_empresa', '=', $companyId)
                    ->where('usuario.in_atendimento', '=', true)
                    ->where('usuario.in_ativo', '=', true)
                    ->whereRaw('LOWER(horarios_funcionarios.dia_semana) = ?', [$diaSemana]);
            })
            ->whereNotNull('horarios_funcionarios.id_usuario') // Incluir apenas usuários com horário nesse dia
            ->whereNotIn('usuario.id_usuario', $subquery); // Excluir usuários completamente bloqueados

        return $query->get();
    }




    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->usuario->query()
            ->select('usuario.*')
            ->from('usuario')
            ->where('id_empresa', $companyId)
            ->orderBy('id_usuario', 'desc');
        return $query;
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->usuario->query()
            ->select('usuario.no_usuario', 'usuario.id_usuario', 'usuario.tel_usuario', 'usuario.id_empresa', 'usuario.cargo')
            ->from('usuario')
            ->where('id_empresa', $companyId)
            ->where('usuario.in_atendimento', '=', true)
            ->where('usuario.in_ativo', '=', true)
            ->orderBy('id_usuario', 'desc');
        return $query->get();
    }

    public function getUser()
    {
        $companyId = Auth::user()->id_empresa;
        $userId = Auth::user()->id_usuario;
        $query = $this->usuario->query()
            ->select('usuario.no_usuario', 'usuario.id_usuario', 'usuario.tel_usuario', 'usuario.id_empresa', 'usuario.cargo', 'usuario.ds_foto')
            ->from('usuario')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $userId)
            ->get();
        return $query;
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->usuario->query()
            ->select('usuario.*')
            ->from('usuario')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $id)
            ->first();
        return $query;
    }
}
