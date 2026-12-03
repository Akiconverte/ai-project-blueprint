<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

/**
 * @property int $id_menu_usuario
 * @property int $id_usuario
 * @property int $id_menu_item
 * @property boolean $in_ativo
 * @property int $id_empresa
 */
class Menu extends Model
{
    public $timestamps = false;
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'menu_usuario';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_menu_usuario';

    /**
     * @var array
     */
    protected $fillable = [
        'id_menu_usuario',
        'id_usuario',
        'id_menu_item',
        'in_ativo',
        'id_empresa'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'in_ativo' => 'boolean',
    ];


    public function getMenuItems()
    {
        $userId = Auth::user()->id_usuario;
        $companyId = Auth::user()->id_empresa;
        return $this->select([
            'menu_items.id_menu_item',
            'menu_items.icon',
            'menu_items.path',
            'menu_items.title',
            'menu_items.type',
            'menu_items.active',
            'menu_items.parent_menu_item_id',
            'menu_usuario.in_ativo',
        ])
            ->join('menu_items', 'menu_usuario.id_menu_item', '=', 'menu_items.id_menu_item')
            ->where('menu_usuario.id_usuario', $userId)
            ->where('menu_usuario.id_empresa', $companyId)
            ->where('menu_usuario.in_ativo', true)
            ->orderBy('menu_items.id_menu_item')  // Adiciona esta linha para ordenar pelos IDs
            ->get();
    }
}
