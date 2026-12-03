<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddWhatsappColumnsToEmpresaTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('empresa', function (Blueprint $table) {
            $table->string('whatsapp_instance')->nullable()->after('plano');
            $table->string('whatsapp_token')->nullable()->after('whatsapp_instance');
            $table->string('whatsapp_status')->nullable()->after('whatsapp_token'); // e.g. "disconnected", "connected", "qrcode"
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('empresa', function (Blueprint $table) {
            $table->dropColumn(['whatsapp_instance', 'whatsapp_token', 'whatsapp_status']);
        });
    }
}
