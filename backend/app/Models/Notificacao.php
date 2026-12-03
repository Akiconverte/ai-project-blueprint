<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_notificacao
 * @property int $id_empresa
 * @property string $ds_tipo_evento
 * @property string $ds_mensagem
 * @property string $dt_criacao
 */
class Notificacao extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'notificacoes';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_notificacao';

    /**
     * @var array
     */
    protected $fillable = [
        'id_notificacao',
        'id_empresa',
        'ds_tipo_evento',
        'ds_mensagem',
        'dt_criacao'
    ];
}
