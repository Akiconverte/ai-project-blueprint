<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_cliente
 * @property int $id_empresa
 * @property string $no_cliente
 * @property string $tel_cliente
 * @property string $nu_cnpj_cpf
 * @property string $cep_cliente
 * @property string $end_cliente
 * @property string $cid_cliente
 * @property string $dt_criacao
 * @property string $chave
 */
class Cliente extends Model
{

    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'cliente';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_cliente';

    /**
     * @var array
     */
    protected $fillable = [
        'no_cliente', 'tel_cliente', 'nu_cnpj_cpf', 'cep_cliente', 'end_cliente', 'cid_cliente', 'dt_criacao',
        'id_empresa', 'chave', 'senha'
    ];
}
