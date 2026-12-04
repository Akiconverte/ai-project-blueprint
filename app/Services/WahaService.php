<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Empresa;

class WahaService
{
    protected $apiUrl;
    protected $apiKey;

    public function __construct()
    {
        $this->apiUrl = rtrim(env('WAHA_API_URL', 'http://5.222.41.38:3000'), '/');
        $this->apiKey = env('WAHA_API_KEY', '');
    }

    protected function headers()
    {
        $headers = [
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
        ];
        if (!empty($this->apiKey)) {
            $headers['X-Api-Key'] = $this->apiKey;
        }
        return $headers;
    }

    /**
     * Cria e inicia a sessão exclusiva para a empresa no WAHA
     */
    public function createSession(Empresa $empresa)
    {
        $sessionName = 'empresa_' . $empresa->id_empresa;

        try {
            $response = Http::timeout(10)->withHeaders($this->headers())->post("{$this->apiUrl}/api/sessions", [
                'name' => $sessionName,
                'start' => true
            ]);

            if ($response->successful() || $response->status() === 422) {
                // 422 geralmente indica que a sessão já existe
                $empresa->update([
                    'whatsapp_instance' => $sessionName,
                    'whatsapp_status' => 'connected'
                ]);
                return true;
            }

            Log::error("Erro ao criar sessão WAHA para empresa {$empresa->id_empresa}: " . $response->body());
            throw new \Exception('Falha ao iniciar sessão no WhatsApp.');
        } catch (\Exception $e) {
            Log::error("Exceção WAHA createSession: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Envia mensagem de texto via WAHA
     */
    public function sendMessage($empresa, string $phone, string $message)
    {
        $sessionName = $empresa->whatsapp_instance ?? ('empresa_' . $empresa->id_empresa);

        // Formata o número (garante DDI/DDD corretos, ex: Bolívia +591 ou Brasil +55)
        $phone = preg_replace('/\D/', '', $phone);
        if (!str_ends_with($phone, '@c.us')) {
            $phone .= '@c.us';
        }

        try {
            $response = Http::timeout(10)->withHeaders($this->headers())->post("{$this->apiUrl}/api/sendText", [
                'session' => $sessionName,
                'chatId' => $phone,
                'text' => $message
            ]);

            return $response->successful();
        } catch (\Exception $e) {
            Log::error("Erro ao enviar mensagem WAHA: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Notifica Cliente e Profissional sobre agendamentos (marcação, remarcação, cancelamento)
     */
    public function notifyAppointmentEvent($agenda, string $eventAction)
    {
        try {
            $empresa = $agenda->empresa;
            if (!$empresa) return;

            $clienteNome = $agenda->cliente->nome ?? 'Cliente';
            $clienteFone = $agenda->cliente->telefone ?? null;

            $profissionalNome = $agenda->usuario->name ?? 'Profissional';
            $profissionalFone = $agenda->usuario->telefone ?? null;

            $servicoNome = $agenda->servico->nome ?? 'Serviço';
            $dataHora = date('d/m/Y H:i', strtotime($agenda->data_hora ?? $agenda->created_at));

            // Mensagens customizadas por ação
            $acaoTexto = match($eventAction) {
                'created' => 'Novo Agendamento Confirmado! ✅',
                'updated' => 'Agendamento Remarcado! 📅',
                'cancelled' => 'Agendamento Cancelado! ❌',
                default => 'Atualização no Agendamento'
            };

            // Mensagem para o Cliente
            if ($clienteFone) {
                $msgCliente = "Olá *{$clienteNome}*,\n\n{$acaoTexto}\n\n" .
                              "📋 *Serviço:* {$servicoNome}\n" .
                              "👤 *Profissional:* {$profissionalNome}\n" .
                              "🕒 *Data/Hora:* {$dataHora}\n\n" .
                              "Obrigado por escolher a nossa empresa!";
                
                $this->sendMessage($empresa, $clienteFone, $msgCliente);
            }

            // Mensagem para o Profissional / Prestador
            if ($profissionalFone) {
                $msgProfissional = "Olá *{$profissionalNome}*,\n\n{$acaoTexto}\n\n" .
                                   "👤 *Cliente:* {$clienteNome}\n" .
                                   "📋 *Serviço:* {$servicoNome}\n" .
                                   "🕒 *Data/Hora:* {$dataHora}";

                $this->sendMessage($empresa, $profissionalFone, $msgProfissional);
            }

        } catch (\Exception $e) {
            Log::error("Erro ao notificar evento de agenda via WAHA: " . $e->getMessage());
        }
    }
}
