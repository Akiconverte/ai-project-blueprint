<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_pro
 * @property int $id_rmpresa
 * @property int $id_categoria
 * @property string $no_pro
 * @property string $ds_pro
 * @property string $estoque
 * @property string $estoque_alerta
 * @property string $unidade_medida
 * @property string $preco_compra
 * @property string $preco_venda
 * @property string $qt_medida
 * @property string $ds_foto
 * @property string $dt_criacao
 * @property string $dt_vencimento
 * @property string $ds_comissao
 * @property string $tipo_pro
 */
class Produto extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'produto';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_pro';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa', 'id_categoria', 'no_pro', 'ds_pro', 'preco_compra', 'preco_venda', 'estoque', 'estoque_alerta', 'unidade_medida', 'qt_medida', 'ds_foto', 'dt_vencimento', 'dt_criacao', 'in_ativo',
        'ds_comissao', 'tipo_pro'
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
