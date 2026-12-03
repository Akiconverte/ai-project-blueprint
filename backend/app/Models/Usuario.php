<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\HasApiTokens;
use Tymon\JWTAuth\Contracts\JWTSubject;

/**
 * @property int $id_usuario
 * @property int $id_empresa
 * @property string $no_usuario
 * @property string $ds_email
 * @property string $ds_senha
 * @property string $ds_foto
 * @property boolean $in_ativo
 * @property boolean $in_atendimento
 * @property string $dt_criacao
 * @property string $end_usuario
 * @property string $cid_usuario
 * @property string $nu_cpf
 * @property string $pix_usuario
 * @property string $tipo_pix
 * @property string $tel_usuario
 * @property string $comissao
 * @property string $cargo
 * @property string $salario
 * @property string $usuario_criador
 */
class Usuario extends Authenticatable implements JWTSubject
{

    public $timestamps = false;

    use HasApiTokens, HasFactory, Notifiable;
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'usuario';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_usuario';

    /**
     * @var array
     */
    protected $fillable = [
        'no_usuario',
        'ds_foto',
        'ds_email',
        'ds_senha',
        'in_ativo',
        'in_atendimento',
        'in_superadmin',
        'dt_criacao',
        'id_empresa',
        'end_usuario',
        'cid_usuario',
        'nu_cpf',
        'pix_usuario',
        'tipo_pix',
        'tel_usuario',
        'comissao',
        'cargo',
        'salario',
        'usuario_criador'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'in_ativo' => 'boolean',
        'in_atendimento' => 'boolean',
        'in_superadmin' => 'boolean',
        'usuario_criador' => 'boolean',
    ];


    public function getCredenciaisLogin($credenciais)
    {
        $usuario =  DB::table('usuario')
            ->select(
                'id_usuario',
                'no_usuario',
                'ds_foto',
                'ds_email',
                'ds_senha',
                'in_ativo',
                'in_atendimento',
                'in_superadmin',
                'dt_criacao',
                'id_empresa',
                'end_usuario',
                'cid_usuario',
                'nu_cpf',
                'pix_usuario',
                'tipo_pix',
                'tel_usuario',
                'comissao',
                'cargo',
                'salario',
                'usuario_criador'
            )
            ->where('id_usuario', $this->id_usuario)
            ->first();

        return $usuario;
    }

    /**
     * Get the identifier that will be stored in the subject claim of the JWT.
     *
     * @return mixed
     */
    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    /**
     * Return a key value array, containing any custom claims to be added to the JWT.
     *
     * @return array
     */
    public function getJWTCustomClaims()
    {
        return [];
    }
}
