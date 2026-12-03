<?php

namespace App\Http\Controllers;

use App\Helpers\AuthHelper;
use App\Models\Empresa;
use App\Services\EvolutionApiService;
use Illuminate\Http\Request;

class WhatsappIntegrationController extends Controller
{
    protected $evolutionService;

    public function __construct(EvolutionApiService $evolutionService)
    {
        $this->evolutionService = $evolutionService;
    }

    /**
     * Inicia a conexão (cria instância se não existir)
     */
    public function connect()
    {
        try {
            $empresaId = AuthHelper::getCompanyId();
            $empresa = Empresa::find($empresaId);

            if (!$empresa) {
                return response()->json(['error' => 'Empresa não encontrada'], 404);
            }

            // Se a empresa ainda não tem instância, criar
            if (!$empresa->whatsapp_instance || !$empresa->whatsapp_token || !$empresa->whatsapp_evogo_id) {
                $this->evolutionService->createInstance($empresa);
            }

            // Tenta conectar a instância na Evolution
            try {
                $this->evolutionService->connectInstance($empresa);
            } catch (\Throwable $e) {
                // Autocorreção: Se falhar (ex: instância deletada remotamente ou token inválido),
                // limpa os campos locais, cria uma nova instância e tenta conectar novamente.
                $empresa->update([
                    'whatsapp_instance' => null,
                    'whatsapp_token' => null,
                    'whatsapp_evogo_id' => null,
                    'whatsapp_status' => 'disconnected'
                ]);
                
                $this->evolutionService->createInstance($empresa);
                $this->evolutionService->connectInstance($empresa);
            }

            // Atualiza status no banco via consulta imediata
            $status = $this->evolutionService->getConnectionState($empresa);

            return response()->json([
                'status' => $status,
                'message' => 'Solicitação de conexão enviada.'
            ]);

        } catch (\Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Consulta o status da conexão atual
     */
    public function status()
    {
        try {
            $empresaId = AuthHelper::getCompanyId();
            $empresa = Empresa::find($empresaId);

            if (!$empresa) {
                return response()->json(['error' => 'Empresa não encontrada'], 404);
            }

            if (!$empresa->whatsapp_token) {
                return response()->json([
                    'status' => 'disconnected',
                    'message' => 'Nenhuma instância criada.'
                ]);
            }

            // Opcional: Atualiza o status consultando a EvoGo
            $status = $this->evolutionService->getConnectionState($empresa);

            // Se EvoGo retornou desconectado mas o banco diz conectado (instância excluída)
            if ($status === 'disconnected' && $empresa->whatsapp_status !== 'disconnected') {
                $empresa->update(['whatsapp_status' => 'disconnected']);
            }

            return response()->json([
                'status' => $status
            ]);

        } catch (\Throwable $e) {
            // Em caso de erro 404 da Evolution (instância deletada lá)
            if (str_contains($e->getMessage(), '404')) {
                $empresaId = AuthHelper::getCompanyId();
                $empresa = Empresa::find($empresaId);
                if ($empresa) {
                    $empresa->update([
                        'whatsapp_instance' => null,
                        'whatsapp_token' => null,
                        'whatsapp_evogo_id' => null,
                        'whatsapp_status' => 'disconnected'
                    ]);
                }
                return response()->json(['status' => 'disconnected', 'message' => 'Instância foi deletada no servidor remoto.']);
            }
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Busca o QR Code para pareamento
     */
    public function qrcode()
    {
        try {
            $empresaId = AuthHelper::getCompanyId();
            $empresa = Empresa::find($empresaId);

            if (!$empresa || !$empresa->whatsapp_token) {
                return response()->json(['error' => 'Instância não conectada ou inexistente'], 404);
            }

            $qrData = $this->evolutionService->getQrCode($empresa);

            if ($qrData && !empty($qrData['qrcode'])) {
                return response()->json([
                    'status' => 'qrcode',
                    'qrcode' => $qrData['qrcode'],
                    'code' => $qrData['code'] ?? null,
                    'message' => 'Escaneie o QR Code para conectar o WhatsApp'
                ]);
            }

            return response()->json([
                'status' => 'disconnected',
                'message' => 'QR Code ainda não disponível. Aguarde...'
            ], 200);

        } catch (\Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Desconecta a instância da empresa
     */
    public function disconnect()
    {
        try {
            $empresaId = AuthHelper::getCompanyId();
            $empresa = Empresa::find($empresaId);

            if (!$empresa) {
                return response()->json(['error' => 'Empresa não encontrada'], 404);
            }

            $this->evolutionService->disconnectInstance($empresa);

            return response()->json([
                'status' => 'disconnected',
                'message' => 'WhatsApp desconectado com sucesso!'
            ]);

        } catch (\Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
