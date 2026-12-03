<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Agenda;
use App\Models\Cliente;
use App\Models\Empresa;
use App\Models\Servico;
use App\Models\Usuario;
use Illuminate\Support\Facades\Http;
use PharIo\Manifest\Url;
use App\Services\EvolutionApiService;

class SendScheduledMessages extends Command
{
    protected $signature = 'send:scheduled-messages';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Verifica se tem agenda faltando 60 minutos para o horário';

    public function handle()
    {

        $dataAtual = now()->toDateString();

        $agendas = Agenda::whereDate('dt_servico', $dataAtual)
            ->whereTime('hr_servico', '>=', now()->toTimeString())
            ->whereTime('hr_servico', '<=', now()->addMinutes(60)->toTimeString())
            ->where('status_servico', '!=', 'Cancelada')
            ->where(function ($query) {
                $query->whereNull('in_lembrete')
                    ->orWhere('in_lembrete', false);
            })
            ->get();

        $this->info('Número de agendas encontradas: ' . count($agendas));
        foreach ($agendas as $agenda) {

            $cliente = Cliente::find($agenda->id_cliente);

            $profissional = Usuario::find($agenda->id_usuario);

            $servico = Servico::find($agenda->id_servico);

            // Verificar se todos os dados necessários foram encontrados
            if ($cliente && $profissional && $servico) {

                $telefoneClienteFormatado = $this->formatPhoneNumber($cliente->tel_cliente);

                $horaServicoFormatada = \Carbon\Carbon::parse($agenda->hr_servico)->format('H:i');

                $inConfirmacao = $agenda->in_confirmacao;

                $nomeCliente = $cliente->no_cliente;

                $idEmpresa = $cliente->id_empresa;

                $idCliente = $cliente->id_cliente;

                $chave = $cliente->chave;

                $urlConfirmacao = "https://app.akiconverte.com.br/c/login?emp={$idEmpresa}&cli={$idCliente}&token={$chave}";

                $mensagem = "*Lembrete! 🔔*\n";
                $mensagem .= "Olá, {$nomeCliente}! Você tem um horário agendado para hoje, dia " . now()->format('d/m') . ", às {$horaServicoFormatada}.\n\n";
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
                        $agenda->update(['in_lembrete' => true]);
                        $this->info('Mensagem enviada com sucesso para ' . $telefoneClienteFormatado);
                    } catch (\Exception $e) {
                        $this->error('Falha ao enviar mensagem para ' . $telefoneClienteFormatado . ': ' . $e->getMessage());
                    }
                } else {
                    $this->error('Empresa não encontrada para a agenda ' . $agenda->id_agenda);
                }
            } else {
                $this->error('Alguns dados não foram encontrados para a agenda com ID ' . $agenda->id_agenda);
            }
        }
    }



    // Função para formatar o número de telefone
    private function formatPhoneNumber($phoneNumber)
    {
        try {
            // Remova os parênteses, o hífen e espaços em branco do número de telefone
            $phoneNumber = preg_replace('/[\s()+-]+/', '', $phoneNumber);

            return $phoneNumber;
        } catch (\Exception $e) {
            // Em caso de erro, retorne null ou trate o erro conforme necessário
            return null;
        }
    }
}
