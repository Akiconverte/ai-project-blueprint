<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_empresa
 * @property string $no_empresa
 * @property string $dt_criacao
 * @property string $dt_expiracao
 * @property string $dt_pagamento
 * @property string $nu_cnpj_cpf
 * @property string $end_empresa
 * @property string $tel_empresa
 * @property string $cid_empresa
 * @property string $cep_empresa
 * @property string $plano
 * @property int $nu_end
 * @property string $ds_bairro
 * @property string $customerAsaasId
 * @property string $subscriptionAsaasId
 * @property string $ref_braip
 */
class Empresa extends Model
{

    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'empresa';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_empresa';

    /**
     * @var array
     */
    protected $fillable = [
        'no_empresa',
        'nu_cnpj_cpf',
        'end_empresa',
        'tel_empresa',
        'plano',
        'dt_criacao',
        'dt_expiracao',
        'dt_pagamento',
        'cid_empresa',
        'cep_empresa',
        'nu_end',
        'ds_bairro',
        'customerAsaasId',
        'subscriptionAsaasId',
        'ref_braip',
        'whatsapp_instance',
        'whatsapp_evogo_id',
        'whatsapp_token',
        'whatsapp_status',
        'aceita_pix_loja',
        'aceita_cartao_loja'
    ];
}
