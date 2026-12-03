<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\Empresa;
use App\Models\Cliente;
use App\Services\EvolutionApiService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class SendAgendaReminders extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'agenda:reminders';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Envia lembretes de agendamentos via WhatsApp para horários próximos';

    /**
     * Create a new command instance.
     *
     * @return void
     */
    public function __construct()
    {
        parent::__construct();
    }

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle(EvolutionApiService $evolutionService)
    {
        // Pega horários que vão acontecer daqui a exatamente 2 horas.
        $daquiA2Horas = Carbon::now()->addHours(2);
        
        $dataServico = $daquiA2Horas->format('Y-m-d');
        $horaFiltro = $daquiA2Horas->format('H'); // Vamos pegar pela hora cheia (ex: 15h)

        // Busca agendas
        $agendas = DB::table('agenda as a')
            ->join('empresa as e', 'a.id_empresa', '=', 'e.id_empresa')
            ->join('cliente as c', 'a.id_cliente', '=', 'c.id_cliente')
            ->join('servico as s', 'a.id_servico', '=', 's.id_servico')
            ->where('a.dt_servico', $dataServico)
            ->where('a.hr_servico', 'like', $horaFiltro . '%')
            ->whereIn('a.status_servico', [1, 2]) // Pendente ou Confirmado
            ->where('e.in_bot_ativo', 1)
            ->whereNotNull('e.whatsapp_token')
            ->select(
                'a.id_agenda', 'a.id_empresa', 'a.hr_servico', 
                'c.no_cliente', 'c.tel_cliente', 
                's.no_servico', 'e.whatsapp_instance'
            )
            ->get();

        if ($agendas->isEmpty()) {
            $this->info("Nenhum lembrete para enviar agora.");
            return 0;
        }

        foreach ($agendas as $agenda) {
            $empresa = Empresa::find($agenda->id_empresa);
            if (!$empresa) continue;

            $telefone = $agenda->tel_cliente;
            if (!$telefone) continue;

            $texto = "Olá, {$agenda->no_cliente}! 🕒\n\nEste é um lembrete automático do seu horário para *{$agenda->no_servico}* hoje às *{$agenda->hr_servico}*.\n\nNos vemos em breve!";

            try {
                $evolutionService->sendMessage($empresa, $telefone, $texto);
                $this->info("Lembrete enviado para {$agenda->no_cliente} ({$telefone})");
            } catch (\Exception $e) {
                Log::error("Erro ao enviar lembrete para agenda {$agenda->id_agenda}: " . $e->getMessage());
            }
        }

        $this->info("Envio de lembretes concluído.");
        return 0;
    }
}
