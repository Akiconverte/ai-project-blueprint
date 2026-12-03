<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // Add Pedidos da Loja item. Type: 'link'
        $idMenu = DB::table('menu_items')->insertGetId([
            'path' => '/produtos/pedidos-loja',
            'title' => 'Pedidos da Loja',
            'icon' => 'shopping-cart',
            'type' => 'link',
            'active' => true,
            'parent_menu_item_id' => 3
        ], 'id_menu_item');
        
        DB::table('menu_items')->where('id_menu_item', $idMenu)->update(['parent_menu_item_id' => null]);

        $usuarios = DB::table('usuario')->get();
        $menuUsuarioData = [];
        
        foreach ($usuarios as $usuario) {
            $menuUsuarioData[] = [
                'id_usuario' => $usuario->id_usuario,
                'id_empresa' => $usuario->id_empresa,
                'id_menu_item' => $idMenu,
                'in_ativo' => true
            ];
        }

        if (!empty($menuUsuarioData)) {
            DB::table('menu_usuario')->insert($menuUsuarioData);
        }
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        $idMenu = DB::table('menu_items')->where('title', 'Pedidos da Loja')->value('id_menu_item');
        if ($idMenu) {
            DB::table('menu_usuario')->where('id_menu_item', $idMenu)->delete();
            DB::table('menu_items')->where('id_menu_item', $idMenu)->delete();
        }
    }
};
