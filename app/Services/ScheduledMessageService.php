<?php

namespace App\Services;

use App\Models\Agenda;
use App\Models\Cliente;
use App\Models\Empresa;
use App\Models\Servico;
use App\Models\Usuario;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ScheduledMessageService
{
    protected $evolutionService;

    public function __construct(EvolutionApiService $evolutionService)
    {
        $this->evolutionService = $evolutionService;
    }

    public function sendTwoMessages(Agenda $agenda)
    {

        $cliente = Cliente::find($agenda->id_cliente);
        $empresa = Empresa::find($agenda->id_empresa);
        $profissional = Usuario::find($agenda->id_usuario);
        $servico = Servico::find($agenda->id_servico);

        // Verificar se todos os dados necessários foram encontrados
        if ($cliente && $profissional && $servico && $empresa) {

            $telefoneClienteFormatado = $this->formatPhoneNumber($cliente->tel_cliente);
            $telefoneProfissionalFormatado = $this->formatPhoneNumber($profissional->tel_usuario);
            $nomeCliente = $cliente->no_cliente;

            $horaServicoFormatada = \Carbon\Carbon::parse($agenda->hr_servico)->format('H:i');
            $dataServicoFormatada = \Carbon\Carbon::parse($agenda->dt_servico)->format('d/m');

            $mensagemCliente = "*Agendamento Confirmado! ✅*\n";
            $mensagemCliente .= "Olá, {$nomeCliente}! Sua vaga está garantida na {$empresa->no_empresa} e aguarda o seu check-in nas vésperas do atendimento.\n\n";
            $mensagemCliente .= "☑️ Profissional: {$profissional->no_usuario}\n\n";
            $mensagemCliente .= "☑️ Serviço: {$servico->no_servico}\n\n";
            $mensagemCliente .= "☑️ Data: {$dataServicoFormatada}, às {$horaServicoFormatada}\n\n";
            $mensagemCliente .= "📍 {$empresa->end_empresa}, {$empresa->cid_empresa}\n\n";
            $mensagemCliente .= "➡️ Em caso de dúvidas, contate diretamente o(a) profissional:\n ({$telefoneProfissionalFormatado})";

            $mensagemProfissional = "*Novo Agendamento Realizado! ✅*\n";
            $mensagemProfissional .= "Você tem um novo atendimento de *{$servico->no_servico}* com *{$cliente->no_cliente}* agendado para o dia {$dataServicoFormatada}, às {$horaServicoFormatada}.\n\n";
            $mensagemProfissional .= "Telefone do Cliente: {$cliente->tel_cliente}";

            try {
                // Enviar mensagem para o cliente via Evolution API
                if ($telefoneClienteFormatado) {
                    $this->evolutionService->sendText($empresa, $telefoneClienteFormatado, $mensagemCliente);
                }

                // Enviar mensagem para o profissional via Evolution API
                if ($telefoneProfissionalFormatado) {
                    $this->evolutionService->sendText($empresa, $telefoneProfissionalFormatado, $mensagemProfissional);
                }
            } catch (\Throwable $e) {
                Log::error("Erro na API do WhatsApp (Ignorado para não quebrar o agendamento): " . $e->getMessage());
            }
        }
    }



    public function enviarMensagemCancelamento(Agenda $agenda)
    {

        $cliente = Cliente::find($agenda->id_cliente);
        $profissional = Usuario::find($agenda->id_usuario);
        $servico = Servico::find($agenda->id_servico);
        $empresa = Empresa::find($agenda->id_empresa);

        if ($cliente && $profissional && $servico && $empresa) {
            $telefoneProfissionalFormatado = $this->formatPhoneNumber($profissional->tel_usuario);
            $telefoneClienteFormatado = $this->formatPhoneNumber($cliente->tel_cliente);

            $horaServicoFormatada = \Carbon\Carbon::parse($agenda->hr_servico)->format('H:i');
            $dataServicoFormatada = \Carbon\Carbon::parse($agenda->dt_servico)->format('d/m');

            $mensagemProfissional = "*Agendamento Cancelado! ❌*\n";
            $mensagemProfissional .= "O agendamento de *{$servico->no_servico}* com *{$cliente->no_cliente}* para o dia {$dataServicoFormatada}, às {$horaServicoFormatada} foi cancelado.";

            $mensagemCliente = "*Agendamento Cancelado! ❌*\n";
            $mensagemCliente .= "Olá, {$cliente->no_cliente}. Informamos que o seu agendamento de *{$servico->no_servico}* para o dia {$dataServicoFormatada}, às {$horaServicoFormatada} foi cancelado.\n\n";
            $mensagemCliente .= "Em caso de dúvidas, entre em contato com o estabelecimento ou profissional.";

            try {
                if ($telefoneProfissionalFormatado) {
                    $this->evolutionService->sendText($empresa, $telefoneProfissionalFormatado, $mensagemProfissional);
                }
                
                if ($telefoneClienteFormatado) {
                    $this->evolutionService->sendText($empresa, $telefoneClienteFormatado, $mensagemCliente);
                }
            } catch (\Throwable $e) {
                Log::error("Erro na API do WhatsApp (Ignorado): " . $e->getMessage());
            }
        } else {
            Log::error("Dados insuficientes para enviar mensagem de cancelamento para a agenda ID:");
        }
    }

    public function enviarMensagemConfirmacao(Agenda $agenda)
    {
        $cliente = Cliente::find($agenda->id_cliente);
        $profissional = Usuario::find($agenda->id_usuario);
        $servico = Servico::find($agenda->id_servico);
        $empresa = Empresa::find($agenda->id_empresa);

        if ($cliente && $profissional && $servico && $empresa) {
            $telefoneProfissionalFormatado = $this->formatPhoneNumber($profissional->tel_usuario);

            $horaServicoFormatada = \Carbon\Carbon::parse($agenda->hr_servico)->format('H:i');
            $dataServicoFormatada = \Carbon\Carbon::parse($agenda->dt_servico)->format('d/m');

            $mensagemProfissional = "*Agendamento Confirmado! ✅*\n";
            $mensagemProfissional .= "Seu agendamento de {$servico->no_servico} com {$cliente->no_cliente} foi confirmado para o dia $dataServicoFormatada, às {$horaServicoFormatada}.";

            try {
                if ($telefoneProfissionalFormatado) {
                    $this->evolutionService->sendText($empresa, $telefoneProfissionalFormatado, $mensagemProfissional);
                }
            } catch (\Throwable $e) {
                Log::error("Erro na API do WhatsApp (Ignorado): " . $e->getMessage());
            }
        }
    }

    public function enviarMensagem1Hora(Agenda $agenda)
    {
        $cliente = Cliente::find($agenda->id_cliente);
        $profissional = Usuario::find($agenda->id_usuario);
        $servico = Servico::find($agenda->id_servico);
        $empresa = Empresa::find($agenda->id_empresa);

        if ($cliente && $profissional && $servico && $empresa) {
            $telefoneClienteFormatado = $this->formatPhoneNumber($cliente->tel_cliente);

            $horaServicoFormatada = \Carbon\Carbon::parse($agenda->hr_servico)->format('H:i');

            $mensagemCliente = "*Falta pouco! ⏳*\n";
            $mensagemCliente .= "Olá, {$cliente->no_cliente}! Seu horário de {$servico->no_servico} com {$profissional->no_usuario} é daqui a pouco, às {$horaServicoFormatada}. Estamos te esperando!";

            try {
                if ($telefoneClienteFormatado) {
                    $this->evolutionService->sendText($empresa, $telefoneClienteFormatado, $mensagemCliente);
                }
            } catch (\Throwable $e) {
                Log::error("Erro na API do WhatsApp (Ignorado): " . $e->getMessage());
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
