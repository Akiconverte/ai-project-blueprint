<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * The Artisan commands provided by your application.
     *
     * @var array
     */
    protected $commands = [
        Commands\VerificaContasVencidas::class,
        Commands\GeraContasRecorrentes::class,
        Commands\SendScheduledMessages::class,
        Commands\EnviarLembrete24Horas::class,
        Commands\VerificarAgendamentos::class,
    ];

    /**
     * Define the application's command schedule.
     *
     * @param  \Illuminate\Console\Scheduling\Schedule  $schedule
     * @return void
     */
    protected function schedule(Schedule $schedule)
    {
        $schedule->command('contas:verifica-vencidas')
            ->daily()
            ->at('00:05');

        $schedule->command('contas:gera-recorrentes')->daily()->at('00:15');

        $schedule->command('send:scheduled-messages')->everyFifteenMinutes();

        $schedule->command('enviar:lembrete-24-horas')->hourlyAt(5);
        $schedule->command('enviar:lembrete-1-hora')->everyFifteenMinutes();

        $schedule->command('agendamentos:verificar-status-agendado')->everyFiveHours();
        
        $schedule->command('agenda:reminders')->hourly();
    }

    /**
     * Register the commands for the application.
     *
     * @return void
     */
    protected function commands()
    {
        $this->load(__DIR__ . '/Commands');

        require base_path('routes/console.php');
    }
}
