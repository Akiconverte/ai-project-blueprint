<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_servico
 * @property int $id_categoria
 * @property int $id_empresa
 * @property string $no_servico
 * @property string $ds_foto
 * @property string $ds_servico
 * @property string $valor
 * @property string $ds_tempo
 * @property boolean $in_ativo
 * @property string $dt_criacao
 */
class Servico extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'servicos';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_servico';

    /**
     * @var array
     */
    protected $fillable = [
        'no_servico', 'ds_foto', 'ds_servico', 'valor', 'ds_tempo', 'id_empresa', 'in_ativo', 'dt_criacao', 'id_categoria'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'in_ativo' => 'boolean',
    ];
}
