<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_session
 * @property int $id_empresa
 * @property string $telefone
 * @property string $estado_atual
 * @property array|null $dados_temporarios
 */
class WhatsappSession extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'whatsapp_sessions';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_session';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa',
        'telefone',
        'estado_atual',
        'dados_temporarios',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'dados_temporarios' => 'array',
    ];

    /**
     * Retorna a empresa dona desta sessão.
     */
    public function empresa()
    {
        return $this->belongsTo(Empresa::class, 'id_empresa', 'id_empresa');
    }
}
