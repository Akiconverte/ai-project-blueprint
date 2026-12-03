<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_forma_pagamento
 * @property int $no_forma_pagamento
 * @property int $id_empresa
 * @property string $dt_criacao
 */
class FormaPagamento extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'forma_pagamento';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_forma_pagamento';

    /**
     * @var array
     */
    protected $fillable = [
        'no_forma_pagamento', 'dt_criacao', 'id_empresa'
    ];
}
