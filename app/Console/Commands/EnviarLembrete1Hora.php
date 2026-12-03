<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Agenda;
use App\Models\Empresa;
use Carbon\Carbon;
use App\Services\ScheduledMessageService;

class EnviarLembrete1Hora extends Command
{
    protected $signature = 'enviar:lembrete-1-hora';

    protected $description = 'Envia lembrete para agendamentos que ocorrerão na próxima 1 hora e que foram criados há pelo menos 2 horas';

    public function handle(ScheduledMessageService $scheduledMessageService)
    {
        $hoje = Carbon::today()->toDateString();
        $agora = Carbon::now();
        $daquiUmaHora = $agora->copy()->addHour();
        $duasHorasAtras = $agora->copy()->subHours(2)->toDateTimeString();

        $agendas = Agenda::whereDate('dt_servico', $hoje)
            ->whereBetween('hr_servico', [$agora->format('H:i'), $daquiUmaHora->format('H:i')])
            ->where('dt_criacao', '<=', $duasHorasAtras)
            ->where('status_servico', '!=', 'Cancelada')
            ->where(function ($query) {
                $query->whereNull('in_lembrete1h')
                    ->orWhere('in_lembrete1h', false);
            })
            ->get();

        $this->info('Número de agendas encontradas (1 hora): ' . count($agendas));

        foreach ($agendas as $agenda) {
            $empresa = Empresa::find($agenda->id_empresa);

            if ($empresa) {
                try {
                    $scheduledMessageService->enviarMensagem1Hora($agenda);
                    $agenda->update(['in_lembrete1h' => true]);
                    $this->info('Lembrete 1h enviado para a agenda ' . $agenda->id_agenda);
                } catch (\Exception $e) {
                    $this->error('Falha ao enviar lembrete 1h para a agenda ' . $agenda->id_agenda . ': ' . $e->getMessage());
                }
            } else {
                $this->error('Empresa não encontrada para a agenda ' . $agenda->id_agenda);
            }
        }
    }
}
