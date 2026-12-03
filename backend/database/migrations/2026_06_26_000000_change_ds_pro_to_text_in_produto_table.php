<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

class ChangeDsProToTextInProdutoTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // Precisamos verificar o driver porque PostgreSQL requer uma syntax diferente 
        // ou o Doctrine DBAL para alterar tipos textuais se existirem dados.
        // A forma mais direta e segura para ambos é via raw query para PostgreSQL, 
        // ou usar o change() se o doctrine/dbal estiver instalado.
        
        $driver = DB::connection()->getDriverName();
        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE oficial.produto ALTER COLUMN ds_pro TYPE TEXT;');
        } else {
            Schema::table('produto', function (Blueprint $table) {
                $table->text('ds_pro')->nullable()->change();
            });
        }
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        $driver = DB::connection()->getDriverName();
        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE oficial.produto ALTER COLUMN ds_pro TYPE VARCHAR(255);');
        } else {
            Schema::table('produto', function (Blueprint $table) {
                $table->string('ds_pro', 255)->nullable()->change();
            });
        }
    }
}
