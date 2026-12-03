<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_notificacao_usuario
 * @property int $id_notificacao
 * @property int $id_empresa
 * @property int $id_usuario
 * @property string $in_visualizado
 * @property string $dt_criacao
 */
class NotificacaoUsuario extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'notificacoes_usuarios';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_notificacao_usuario';

    /**
     * @var array
     */
    protected $fillable = [
        'id_notificacao', 'id_empresa', 'id_usuario', 'in_visualizado', 'dt_criacao'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'in_visualizado' => 'boolean',
    ];
}
