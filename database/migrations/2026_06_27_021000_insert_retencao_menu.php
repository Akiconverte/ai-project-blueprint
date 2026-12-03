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
        // Encontra o menu pai "Clientes" (se existir, para colocar como submenu).
        $parentMenu = DB::table('menu_items')->where('title', 'Clientes')->first();
        $parentId = $parentMenu ? $parentMenu->id_menu_item : null;

        // Adiciona "Clientes Sumidos"
        $idMenu = DB::table('menu_items')->insertGetId([
            'path' => '/retencao/sumidos',
            'title' => 'Clientes Sumidos',
            'icon' => 'user-minus',
            'type' => 'link',
            'active' => true,
            'parent_menu_item_id' => $parentId
        ], 'id_menu_item');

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
        $idMenu = DB::table('menu_items')->where('title', 'Clientes Sumidos')->value('id_menu_item');
        if ($idMenu) {
            DB::table('menu_usuario')->where('id_menu_item', $idMenu)->delete();
            DB::table('menu_items')->where('id_menu_item', $idMenu)->delete();
        }
    }
};
