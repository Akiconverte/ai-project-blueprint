<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('empresa', function (Blueprint $table) {
            $table->string('whatsapp_evogo_id')->nullable()->after('whatsapp_instance');
        });
    }

    public function down()
    {
        Schema::table('empresa', function (Blueprint $table) {
            $table->dropColumn('whatsapp_evogo_id');
        });
    }
};
