<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_esqueleto
 * @property int $id_usuario_criacao
 * @property int $id_usuario_alteracao
 * @property string $no_esqueleto
 * @property string $dt_criacao
 * @property string $dt_alteracao
 * @property CorpSeguranca.usuario $corpSeguranca.usuario
 * @property CorpSeguranca.usuario $corpSeguranca.usuario
 */
class Esqueleto extends Model
{
    const CREATED_AT = 'dt_criacao';
    const UPDATED_AT = 'dt_alteracao';
    // public $timestamps = true;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'esqueleto';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_esqueleto';

    /**
     * @var array
     */
    protected $fillable = [
        'id_usuario_criacao',
        'id_usuario_alteracao',
        'no_esqueleto',
        'dt_criacao',
        'dt_alteracao'
    ];

    /**
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo
     */
    public function idUsuarioAlteracao()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario_alteracao', 'id_usuario');
    }

    /**
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo
     */
    public function idUsuarioCriacao()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario_criacao', 'id_usuario');
    }
}
