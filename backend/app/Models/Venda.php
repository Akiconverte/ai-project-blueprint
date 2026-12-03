<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_venda
 * @property int $id_usuario
 * @property int $id_empresa
 * @property int $id_pro
 * @property int $id_cliente
 * @property int $id_comanda
 * @property int $id_forma_pagamento
 * @property string $valor_total_venda
 * @property string $quantidade
 * @property string $dt_criacao
 * @property string $dt_pagamento
 * @property string $status
 */
class Venda extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'vendas';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_venda';

    /**
     * @var array
     */
    protected $fillable = [
        'id_usuario', 'id_empresa', 'id_pro', 'id_cliente', 'id_comanda', 'valor_total_venda', 'quantidade', 'dt_criacao', 'dt_pagamento', 'id_forma_pagamento', 'status'
    ];
}
