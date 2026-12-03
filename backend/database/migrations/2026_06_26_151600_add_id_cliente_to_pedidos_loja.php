<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddIdClienteToPedidosLoja extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('pedidos_loja', function (Blueprint $table) {
            if (!Schema::hasColumn('pedidos_loja', 'id_cliente')) {
                $table->unsignedBigInteger('id_cliente')->nullable()->after('id_empresa');
                $table->foreign('id_cliente')->references('id_cliente')->on('cliente')->onDelete('set null');
            }
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('pedidos_loja', function (Blueprint $table) {
            if (Schema::hasColumn('pedidos_loja', 'id_cliente')) {
                $table->dropForeign(['id_cliente']);
                $table->dropColumn('id_cliente');
            }
        });
    }
}
