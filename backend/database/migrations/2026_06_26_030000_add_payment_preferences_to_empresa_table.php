<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddPaymentPreferencesToEmpresaTable extends Migration
{
    public function up()
    {
        Schema::table('empresa', function (Blueprint $table) {
            $table->boolean('aceita_pix_loja')->default(true);
            $table->boolean('aceita_cartao_loja')->default(false);
        });
    }

    public function down()
    {
        Schema::table('empresa', function (Blueprint $table) {
            $table->dropColumn(['aceita_pix_loja', 'aceita_cartao_loja']);
        });
    }
}
