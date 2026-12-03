<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_agenda
 * @property int $id_servico
 * @property int $id_usuario
 * @property int $id_empresa
 * @property int $id_cliente
 * @property int $id_comanda
 * @property string $dt_servico
 * @property string $dt_criacao
 * @property string $dt_pagamento
 * @property string $id_forma_pagamento
 * @property string $status_servico
 * @property string $hr_servico
 * @property string $ds_servico
 * @property string $in_lembrete
 * @property string $in_lembrete24
 * @property string $in_confirmacao
 * @property string $referencia_pagamento
 *
 */
class Agenda extends Model
{

    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'agenda';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_agenda';

    /**
     * @var array
     */
    protected $fillable = [
        'id_servico',
        'id_usuario',
        'id_empresa',
        'id_cliente',
        'id_comanda',
        'dt_servico',
        'dt_criacao',
        'dt_pagamento',
        'id_forma_pagamento',
        'status_servico',
        'hr_servico',
        'ds_servico',
        'in_lembrete',
        'in_lembrete1h',
        'in_lembrete24',
        'in_confirmacao',
        'referencia_pagamento',
        'hr_fim'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'in_lembrete' => 'boolean',
        'in_lembrete1h' => 'boolean',
        'in_lembrete24' => 'boolean',
        'in_confirmacao' => 'boolean',
    ];
}
