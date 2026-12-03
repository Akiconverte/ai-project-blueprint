<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

class AddPerformanceIndexes extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        // Add indexes to 'agenda'
        DB::statement('CREATE INDEX IF NOT EXISTS agenda_id_empresa_index ON agenda (id_empresa);');
        DB::statement('CREATE INDEX IF NOT EXISTS agenda_id_cliente_index ON agenda (id_cliente);');
        DB::statement('CREATE INDEX IF NOT EXISTS agenda_id_usuario_index ON agenda (id_usuario);');
        DB::statement('CREATE INDEX IF NOT EXISTS agenda_status_servico_index ON agenda (status_servico);');

        // Add indexes to 'vendas'
        DB::statement('CREATE INDEX IF NOT EXISTS vendas_id_empresa_index ON vendas (id_empresa);');
        DB::statement('CREATE INDEX IF NOT EXISTS vendas_id_cliente_index ON vendas (id_cliente);');
        DB::statement('CREATE INDEX IF NOT EXISTS vendas_id_usuario_index ON vendas (id_usuario);');
        DB::statement('CREATE INDEX IF NOT EXISTS vendas_id_pro_index ON vendas (id_pro);');

        // Add indexes to 'comandas'
        DB::statement('CREATE INDEX IF NOT EXISTS comandas_id_empresa_index ON comandas (id_empresa);');
        DB::statement('CREATE INDEX IF NOT EXISTS comandas_id_cliente_index ON comandas (id_cliente);');

        // Add indexes to 'contas_a_pagar'
        DB::statement('CREATE INDEX IF NOT EXISTS contas_a_pagar_id_empresa_index ON contas_a_pagar (id_empresa);');
        DB::statement('CREATE INDEX IF NOT EXISTS contas_a_pagar_status_pagamento_index ON contas_a_pagar (status_pagamento);');

        // Add indexes to 'contas_a_receber'
        DB::statement('CREATE INDEX IF NOT EXISTS contas_a_receber_id_empresa_index ON contas_a_receber (id_empresa);');
        DB::statement('CREATE INDEX IF NOT EXISTS contas_a_receber_status_pagamento_index ON contas_a_receber (status_pagamento);');
        
        // Add indexes to 'cliente'
        DB::statement('CREATE INDEX IF NOT EXISTS cliente_id_empresa_index ON cliente (id_empresa);');

        // Add indexes to 'usuario'
        DB::statement('CREATE INDEX IF NOT EXISTS usuario_id_empresa_index ON usuario (id_empresa);');
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        DB::statement('DROP INDEX IF EXISTS agenda_id_empresa_index;');
        DB::statement('DROP INDEX IF EXISTS agenda_id_cliente_index;');
        DB::statement('DROP INDEX IF EXISTS agenda_id_usuario_index;');
        DB::statement('DROP INDEX IF EXISTS agenda_status_servico_index;');

        DB::statement('DROP INDEX IF EXISTS vendas_id_empresa_index;');
        DB::statement('DROP INDEX IF EXISTS vendas_id_cliente_index;');
        DB::statement('DROP INDEX IF EXISTS vendas_id_usuario_index;');
        DB::statement('DROP INDEX IF EXISTS vendas_id_pro_index;');

        DB::statement('DROP INDEX IF EXISTS comandas_id_empresa_index;');
        DB::statement('DROP INDEX IF EXISTS comandas_id_cliente_index;');

        DB::statement('DROP INDEX IF EXISTS contas_a_pagar_id_empresa_index;');
        DB::statement('DROP INDEX IF EXISTS contas_a_pagar_status_pagamento_index;');

        DB::statement('DROP INDEX IF EXISTS contas_a_receber_id_empresa_index;');
        DB::statement('DROP INDEX IF EXISTS contas_a_receber_status_pagamento_index;');

        DB::statement('DROP INDEX IF EXISTS cliente_id_empresa_index;');
        DB::statement('DROP INDEX IF EXISTS usuario_id_empresa_index;');
    }
}
