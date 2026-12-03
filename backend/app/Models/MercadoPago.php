<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_integracao
 * @property int $id_empresa
 * @property int $id_usuario
 * @property string $access_token
 * @property string $dt_criacao
 * @property int $user_id
 * @property string $refresh_token
 * @property string $token_type
 * @property int $expires_in
 * @property string $scope
 * @property string $public_key
 * @property string $email
 * @property string $first_name
 * @property string $last_name
 * @property string $updated_at
 * @property bool $live_mode
 */

class MercadoPago extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'mercado_pago_integration';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_integracao';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa',
        'id_usuario',
        'access_token',
        'dt_criacao',
        'user_id',
        'refresh_token',
        'token_type',
        'expires_in',
        'scope',
        'public_key',
        'email',
        'first_name',
        'last_name',
        'updated_at',
        'live_mode'
    ];
}
