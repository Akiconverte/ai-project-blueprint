<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Agenda;
use App\Models\Cliente;
use App\Models\Servico;
use App\Models\Usuario;
use App\Models\Empresa;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use App\Services\EvolutionApiService;

class EnviarLembrete24Horas extends Command
{
    protected $signature = 'enviar:lembrete-24-horas';

    protected $description = 'Envia lembrete para agendamentos criados há mais de 3 dias e faltando 24 horas para o horário de agendamento';

    public function handle()
    {
        $amanha = Carbon::tomorrow()->toDateString();
        $hoje = Carbon::today()->toDateString();

        $agendas = Agenda::whereDate('dt_servico', $amanha)
            ->whereDate('dt_criacao', '!=', $hoje)
            ->where('status_servico', '!=', 'Cancelada')
            ->where(function ($query) {
                $query->whereNull('in_lembrete24')
                    ->orWhere('in_lembrete24', false);
            })
            ->get();

        $this->info('Número de agendas encontradas: ' . count($agendas));

        foreach ($agendas as $agenda) {
            $cliente = Cliente::find($agenda->id_cliente);
            $profissional = Usuario::find($agenda->id_usuario);
            $servico = Servico::find($agenda->id_servico);

            if ($cliente && $profissional && $servico) {
                $telefoneClienteFormatado = $this->formatarNumeroTelefone($cliente->tel_cliente);
                $horaServicoFormatada = \Carbon\Carbon::parse($agenda->hr_servico)->format('H:i');

                $inConfirmacao = $agenda->in_confirmacao;

                $nomeCliente = $cliente->no_cliente;

                $idEmpresa = $cliente->id_empresa;

                $idCliente = $cliente->id_cliente;

                $chave = $cliente->chave;

                $urlConfirmacao = "https://app.akiconverte.com.br/c/login?emp={$idEmpresa}&cli={$idCliente}&token={$chave}";

                $mensagem = "*Lembrete! 🔔*\n";
                $mensagem .= "Olá, {$nomeCliente}! Você tem um horário agendado para amanhã, dia " . now()->format('d/m') . ", às {$horaServicoFormatada}.\n\n";
                $mensagem .= "☑️ Profissional: {$profissional->no_usuario}\n\n";
                $mensagem .= "☑️ Serviço: {$servico->no_servico}\n\n";

                if (!$inConfirmacao) {
                    $mensagem .= "\nPor favor, confirme seu agendamento clicando no link abaixo:\n";
                    $mensagem .= "{$urlConfirmacao}\n\n";
                }

                $mensagem .= "➡️ Não responda esta mensagem. Caso tenha dúvida, contate diretamente o(a) profissional 👇._\n";
                $mensagem .= "({$profissional->tel_usuario})";

                $empresa = Empresa::find($cliente->id_empresa);

                if ($empresa) {
                    try {
                        app(EvolutionApiService::class)->sendText($empresa, $telefoneClienteFormatado, $mensagem);
                        $agenda->update(['in_lembrete24' => true]);
                        $this->info('Lembrete enviado com sucesso para ' . $telefoneClienteFormatado);
                    } catch (\Exception $e) {
                        $this->error('Falha ao enviar lembrete para ' . $telefoneClienteFormatado . ': ' . $e->getMessage());
                    }
                } else {
                    $this->error('Empresa não encontrada para a agenda ' . $agenda->id_agenda);
                }
            } else {
                $this->error('Alguns dados não foram encontrados para a agenda com ID ' . $agenda->id_agenda);
            }
        }
    }

    private function formatarNumeroTelefone($numeroTelefone)
    {
        try {
            $numeroTelefone = preg_replace('/[\s()+-]+/', '', $numeroTelefone);
            return $numeroTelefone;
        } catch (\Exception $e) {
            return null;
        }
    }
}
