<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_pagamento
 * @property int $id_empresa
 * @property int $id_mercado_pago
 * @property string $status
 * @property string $created_at
 * @property string $updated_at
 */
class Pagamento extends Model
{

    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'pagamentos';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_pagamento';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa',
        'id_mercado_pago',
        'status',
        'created_at',
        'updated_at',
        'valor',
        'descricao',
        'referencia',
        'no_cliente',
        'tel_cliente',
        'dt_criacao'
    ];
}
