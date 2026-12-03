<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_compra
 * @property int $id_pro
 * @property int $id_empresa
 * @property int $id_fornecedor
 * @property string $qt_compra
 * @property string $dt_compra
 * @property string $dt_criacao
 * @property string $vlr_total_compra
 * @property string $status_pagamento
 *
 */
class Compra extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'compra';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_compra';

    /**
     * @var array
     */
    protected $fillable = [
        'id_pro', 'id_empresa', 'qt_compra', 'dt_compra', 'dt_criacao', 'vlr_total_compra', 'status_pagamento', 'id_fornecedor'
    ];
}
