<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_saida
 * @property int $id_empresa
 * @property int $id_pro
 * @property string $qtd_saida
 * @property string $ds_saida
 * @property string $dt_criacao
 */
class SaidaPro extends Model
{

    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'saida_pro';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_saida';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa', 'id_pro', 'qtd_saida', 'ds_saida', 'dt_criacao'
    ];
}
