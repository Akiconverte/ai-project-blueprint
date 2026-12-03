<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_cargo
 * @property int $no_cargo
 * @property int $id_empresa
 */
class Cargo extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'cargo';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_cargo';

    /**
     * @var array
     */
    protected $fillable = [
        'no_cargo',
        'dt_criacao',
        'id_empresa'
    ];
}
