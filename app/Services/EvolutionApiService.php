<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Models\Empresa;

class EvolutionApiService
{
    protected $apiUrl;
    protected $globalApiKey;

    public function __construct()
    {
        $this->apiUrl = env('EVOLUTION_API_URL', 'http://localhost:8080');
        $this->globalApiKey = env('EVOLUTION_GLOBAL_API_KEY', '');
    }

    /**
     * Busca o token dinâmico da instância via /instance/all
     */
    protected function getInstanceToken($identifier, Empresa $empresa = null)
    {
        try {
            $response = Http::timeout(5)->withHeaders([
                'apikey' => $this->globalApiKey
            ])->get("$this->apiUrl/instance/all");

            if ($response->successful()) {
                $instances = $response->json('data', []); // Ajuste de acordo com retorno do EvoGo (ex: data ou array raiz)
                if (empty($instances) && is_array($response->json())) {
                    $instances = $response->json(); 
                }

                foreach ($instances as $instance) {
                    if (($instance['name'] ?? '') === $identifier || ($instance['id'] ?? '') === $identifier) {
                        return $instance['token'] ?? null;
                    }
                }
            }
        } catch (\Exception $e) {
            Log::error("Erro ao buscar tokens via /instance/all: " . $e->getMessage());
        }

        // Fallback local do banco de dados (se ainda estiver válido)
        if ($empresa && $empresa->whatsapp_token) {
            try {
                return decrypt($empresa->whatsapp_token);
            } catch (\Exception $e) {}
        }

        return null;
    }

    /**
     * Cria a instância na EvoGo
     */
    public function createInstance(Empresa $empresa)
    {
        $instanceName = 'agendgest_empresa_' . $empresa->id_empresa;
        $token = (string) Str::uuid();

        $response = Http::timeout(5)->withHeaders([
            'apikey' => $this->globalApiKey,
            'Content-Type' => 'application/json'
        ])->post("$this->apiUrl/instance/create", [
            'name' => $instanceName,
            'token' => $token,
            'qrcode' => true
        ]);

        if ($response->successful()) {
            $data = $response->json();
            
            // Salva as informações da instância
            $empresa->update([
                'whatsapp_instance' => $instanceName,
                'whatsapp_token' => encrypt($token),
                'whatsapp_evogo_id' => data_get($data, 'data.id'), // Save instanceId
                'whatsapp_status' => 'created'
            ]);

            return true;
        }

        Log::error("Erro ao criar instância EvoGo: " . $response->body());
        throw new \Exception('Falha ao criar a instância EvoGo.');
    }

    /**
     * Conecta a instância (Inicia a sessão / webhook)
     */
    public function connectInstance(Empresa $empresa)
    {
        $token = $this->getInstanceToken($empresa->whatsapp_instance, $empresa);
        if (!$token) {
            throw new \Exception('Instância ainda não criada ou Token não encontrado na EvoGo.');
        }

        $webhookUrl = env('APP_URL') . '/api/webhooks/evogo';

        // Usa o Instance Token para conectar a instância na EvoGo
        $response = Http::timeout(5)->withHeaders([
            'apikey' => $token, // IMPORTANTE: Usa o Instance Token!
            'Content-Type' => 'application/json'
        ])->post("$this->apiUrl/instance/connect", [
            'instanceName' => $empresa->whatsapp_instance,
            'webhookUrl' => $webhookUrl,
            'webhookByEvents' => true,
            'webhookBase64' => false,
            'subscribe' => [
                'MESSAGE',
                'CONNECTION',
                'QRCODE',
                'SEND_MESSAGE'
            ]
        ]);

        if ($response->successful()) {
            return true;
        }

        Log::error("Erro ao conectar instância EvoGo: " . $response->body());
        throw new \Exception('Falha ao conectar instância EvoGo.');
    }

    /**
     * Obtém o QR Code
     */
    public function getQrCode(Empresa $empresa)
    {
        $token = $this->getInstanceToken($empresa->whatsapp_instance, $empresa);
        if (!$token) {
            return null;
        }

        // Endpoint correto do EvoGo conforme index.php usando Instance Token
        $response = Http::withHeaders([
            'apikey' => $token
        ])->get("$this->apiUrl/instance/qr?instanceName={$empresa->whatsapp_instance}");

        if ($response->successful()) {
            $data = $response->json();
            return [
                'qrcode' => data_get($data, 'data.Qrcode') ?? data_get($data, 'base64'),
                'code' => data_get($data, 'data.Code') ?? data_get($data, 'pairingCode')
            ];
        }

        return null;
    }

    /**
     * Obtém o Status da conexão
     */
    public function getConnectionState(Empresa $empresa)
    {
        $token = $this->getInstanceToken($empresa->whatsapp_instance, $empresa);
        if (!$token) {
            return 'disconnected';
        }

        $response = Http::timeout(5)->withHeaders([
            'apikey' => $token
        ])->get("$this->apiUrl/instance/status?instanceName={$empresa->whatsapp_instance}");

        if ($response->successful()) {
            $data = $response->json();
            $connected = data_get($data, 'data.connected') ?? data_get($data, 'data.Connected');
            $loggedIn = data_get($data, 'data.LoggedIn') ?? data_get($data, 'data.loggedIn');
            
            if ($connected && $loggedIn) {
                $empresa->update(['whatsapp_status' => 'connected']);
                return 'connected';
            }
            return 'qrcode';
        }

        return 'disconnected';
    }

    /**
     * Desconecta e deleta a instância
     */
    public function disconnectInstance(Empresa $empresa)
    {
        if (!$empresa->whatsapp_evogo_id) {
            return;
        }

        // Deletar usando Global API Key e UUID
        $response = Http::timeout(5)->withHeaders([
            'apikey' => $this->globalApiKey
        ])->delete("$this->apiUrl/instance/delete/{$empresa->whatsapp_evogo_id}");

        if ($response->successful()) {
            $empresa->update([
                'whatsapp_instance' => null,
                'whatsapp_token' => null,
                'whatsapp_evogo_id' => null,
                'whatsapp_status' => 'disconnected'
            ]);
            return true;
        }

        Log::error("Erro ao deletar instância EvoGo: " . $response->body());
        throw new \Exception('Falha ao desconectar e deletar a instância EvoGo.');
    }

    /**
     * Envia mensagem de texto
     */
    public function sendMessage(Empresa $empresa, $number, $text)
    {
        if ($empresa->whatsapp_status !== 'connected') {
            Log::warning("Tentativa de enviar mensagem EvoGo, mas instância não conectada. Empresa: " . $empresa->id_empresa);
            return false;
        }

        $token = $this->getInstanceToken($empresa->whatsapp_instance, $empresa);
        if (!$token) {
            return false;
        }
        
        // Remove caracteres não numéricos
        $number = preg_replace('/\D/', '', $number);

        // Se vier com 10 ou 11 dígitos (sem o código do país), nós prefixamos com 55 (Brasil)
        // Isso é uma regra importante do E.164 para o WhatsApp
        if (strlen($number) === 10 || strlen($number) === 11) {
            $number = '55' . $number;
        }

        // A URL correta conforme a documentação do EvoGo que você me mandou é /send/text
        // Eles identificam a instância unicamente pelo Header apikey (que é o $token)
        $response = Http::timeout(5)->withHeaders([
            'apikey' => $token,
            'Content-Type' => 'application/json'
        ])->post("$this->apiUrl/send/text", [
            'number' => $number,
            'options' => [
                'delay' => 1200,
                'presence' => 'composing'
            ],
            'text' => $text,
            'textMessage' => [
                'text' => $text
            ]
        ]);

        if ($response->successful()) {
            return true;
        }

        Log::error("Erro ao enviar mensagem via EvoGo (Empresa: " . $empresa->id_empresa . "): " . $response->body());
        return false;
    }

    /**
     * Alias para sendMessage (usado pelo ScheduledMessageService)
     */
    public function sendText(Empresa $empresa, $number, $text)
    {
        return $this->sendMessage($empresa, $number, $text);
    }
}
