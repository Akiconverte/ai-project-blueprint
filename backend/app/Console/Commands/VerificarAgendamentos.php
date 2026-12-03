<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Agenda;
use Carbon\Carbon;

class VerificarAgendamentos extends Command
{
    protected $signature = 'agendamentos:verificar-status-agendado';
    protected $description = 'Verifica e atualiza o status dos agendamentos quando ele esta como agendado depois do horario do agendamento';

    public function __construct()
    {
        parent::__construct();
    }

    public function handle()
    {
        // Obtém todos os agendamentos agendados
        $agendamentos = Agenda::where('status_servico', 'Agendado')
            ->where(function ($query) {
                $query->whereDate('dt_servico', '<', Carbon::today())
                    ->orWhere(function ($query) {
                        $query->whereDate('dt_servico', Carbon::today())
                            ->where('hr_servico', '<', Carbon::now()->format('H:i'));
                    });
            })
            ->get();

        $this->info('Agendamentos lista. ' . count($agendamentos));

        // Verifica cada agendamento
        foreach ($agendamentos as $agendamento) {
            // Atualiza o status para "Pendente"
            $agendamento->status_servico = 'Pendente';
            $agendamento->save();
        }


        $this->info('Verificação de agendamentos concluída.');
    }
}
