<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_comanda
 * @property int $id_empresa
 * @property int $id_venda
 * @property int $id_agenda
 * @property int $id_usuario
 * @property int $id_cliente
 * @property int $id_forma_pagamento
 * @property string $vlr_total
 * @property string $funcionario_responsavel
 * @property string $dt_pagamento
 * @property string $dt_fechamento
 * @property string $dt_criacao
 * @property string $obs_comanda
 * @property string $status
 * @property string $status_pagamento
 */
class Comandas extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'comandas';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_comanda';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa',
        'id_venda',
        'id_agenda',
        'id_usuario',
        'id_cliente',
        'id_forma_pagamento',
        'vlr_total',
        'dt_pagamento',
        'dt_fechamento',
        'in_fechamento',
        'dt_criacao',
        'obs_comanda',
        'status',
        'status_pagamento'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'in_fechamento' => 'boolean',
    ];
}
