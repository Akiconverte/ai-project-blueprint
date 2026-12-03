<?php

namespace App\Repositories;

use App\Interfaces\MenuServiceInterface;
use App\Models\Menu;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class MenuRepository extends BaseRepository implements MenuServiceInterface
{
    protected $menu;

    public function __construct(Menu $menu)
    {
        parent::__construct($menu);
        $this->menu = $menu;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = $attributes['idUsuario'];
        $query = $this->menu->query()
            ->select('menu_usuario.*', 'menu_items.*')
            ->from('menu_usuario')
            ->leftjoin('menu_items', 'menu_usuario.id_menu_item', '=', 'menu_items.id_menu_item')
            ->where('menu_usuario.id_empresa', $companyId)
            ->where('menu_usuario.id_usuario', $idUsuario)
            ->orderBy('menu_usuario.id_menu_usuario', 'asc');

        return $query->get();
    }
}
