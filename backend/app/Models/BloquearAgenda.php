<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_bloquear_agenda
 * @property int $id_usuario
 * @property int $id_empresa
 * @property string $horario_inicio
 * @property string $horario_fim
 * @property string $dt_servico
 * @property string $dt_criacao
 */
class BloquearAgenda extends Model
{

    public $timestamps = false;
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'bloquear_agenda';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_bloquear_agenda';

    /**
     * @var array
     */
    protected $fillable = [
        'id_usuario', 'id_empresa', 'horario_inicio', 'horario_fim', 'dt_servico', 'dt_criacao'
    ];
}
