<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_servico_usuario
 * @property int $id_servico
 * @property int $id_usuario
 * @property int $id_empresa
 *
 */
class ServicoUsuario extends Model
{
    public $timestamps = false;
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'servico_usuario';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_servico_usuario';

    /**
     * @var array
     */
    protected $fillable = [
        'id_servico', 'id_usuario', 'id_empresa'
    ];

}
