<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_horario_funcionario
 * @property int $id_usuario
 * @property int $id_empresa
 * @property string $horario_inicio
 * @property string $horario_fim
 * @property string $horario_almoco_inicio
 * @property string $horario_almoco_fim
 * @property string $dt_criacao
 * @property string $dia_semana
 */
class HorariosFuncionarios extends Model
{

     public $timestamps = false;
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'horarios_funcionarios';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_horario_funcionario';

    /**
     * @var array
     */
    protected $fillable = [
        'id_usuario', 'id_empresa', 'horario_inicio', 'horario_fim', 'horario_almoco_inicio', 'horario_almoco_fim', 'dt_criacao', 'dia_semana'
    ];
}
