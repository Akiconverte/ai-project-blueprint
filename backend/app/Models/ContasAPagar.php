<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_conta_a_receber
 * @property int $id_empresa
 * @property int $id_agenda
 * @property int $id_venda
 * @property string $no_conta_a_pagar
 * @property string $vlr_total
 * @property string $dt_pagamento
 * @property string $dt_vencimento
 * @property string $dt_criacao
 * @property string $descricao
 * @property string $status_recorrencia_ativa
 * @property string $frequencia_recorrencia
 * @property string $dt_inicio_recorrencia
 * @property string $dt_termino_recorrencia
 * @property string $ultima_dt_pagamento
 * @property string $proxima_dt_vencimento
 * @property string $status_pagamento
 *
 */

class ContasAPagar extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'contas_a_pagar';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_conta_a_pagar';

    /**
     * @var array
     */
    protected $fillable = [
        'no_conta_a_pagar',
        'id_compra',
        'id_empresa',
        'id_agenda',
        'id_venda',
        'vlr_total',
        'dt_pagamento',
        'dt_vencimento',
        'dt_criacao',
        'descricao',
        'status_recorrencia_ativa',
        'frequencia_recorrencia',
        'dt_inicio_recorrencia',
        'dt_termino_recorrencia',
        'ultima_dt_pagamento',
        'proxima_dt_vencimento',
        'status_pagamento'
    ];
}
