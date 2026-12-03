<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_fornecedor
 * @property int $id_empresa
 * @property string $no_fornecedor
 * @property string $nu_cnpj_cpf
 * @property string $end_fornecedor
 * @property string $cid_fornecedor
 * @property string $tel_fornecedor
 * @property string $tel_fornecedor2
 * @property string $site_fornecedor
 * @property string $obs_fornecedor
 * @property string $ds_email
 * @property string $dt_criacao
 * @property string $in_ativo
 */
class Fornecedor extends Model
{

    public $timestamps = false;
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'fornecedor';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_fornecedor';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa',
        'no_fornecedor',
        'nu_cnpj_cpf',
        'end_fornecedor',
        'cid_fornecedor',
        'tel_fornecedor',
        'tel_fornecedor2',
        'site_fornecedor',
        'obs_fornecedor',
        'ds_email',
        'dt_criacao',
        'in_ativo'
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
