<?php

namespace App\Console\Commands;

use App\Models\ContasAReceber;
use App\Models\ContasAPagar;
use Illuminate\Console\Command;

class VerificaContasVencidas extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'contas:verifica-vencidas';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Verifica contas a receber e a pagar vencidas e atualiza o status para Atrasada';

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle()
    {
        // Verifica contas a receber vencidas
        $contasAReceberVencidas = ContasAReceber::where('dt_vencimento', '<=', date('Y-m-d'))
                                               ->whereIn('status_pagamento', ['Pendente'])
                                               ->get();

        foreach ($contasAReceberVencidas as $conta) {
            $conta->status_pagamento = 'Atrasada';
            $conta->save();
        }

        // Verifica contas a pagar vencidas
        $contasAPagarVencidas = ContasAPagar::where('dt_vencimento', '<=', date('Y-m-d'))
                                           ->whereIn('status_pagamento', ['Pendente'])
                                           ->get();

        foreach ($contasAPagarVencidas as $conta) {
            $conta->status_pagamento = 'Atrasada';
            $conta->save();
        }

        $this->info('Contas a receber e a pagar vencidas atualizadas com sucesso!');
        return 0;
    }
}
