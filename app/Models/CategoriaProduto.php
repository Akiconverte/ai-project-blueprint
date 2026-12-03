<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_categoria
 * @property int $id_empresa
 * @property string $no_categoria
 * @property string $dt_criacao
 */
class CategoriaProduto extends Model
{
    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'categoria_produto';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_categoria';

    /**
     * @var array
     */
    protected $fillable = [
        'no_categoria', 'dt_criacao', 'id_empresa'
    ];
}
