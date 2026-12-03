<?php

namespace App\Http\Controllers;

use App\Models\Empresa;
use App\Models\Notificacao;
use App\Models\NotificacaoUsuario;
use App\Models\Usuario;
use App\Services\AssasService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AssasController extends Controller
{
    protected $assasService;

    public function __construct(AssasService $assasService)
    {
        $this->assasService = $assasService;
    }

    /**
     * Cria um novo cliente no Asaas.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function createCustomer(Request $request)
    {
        try {

            // Log::info("dados do cliente" . $request);

            $request->validate([
                'name' => 'required|string',
                'cpfCnpj' => 'required|string',
                'email' => 'required|email',
                'mobilePhone' => 'string|nullable',
                'address' => 'string|nullable',
                'addressNumber' => 'string|nullable',
                'postalCode' => 'string|nullable',
                'externalReference' => 'string|nullable',
                'notificationDisabled' => 'boolean',
                'company' => 'string|nullable',
            ]);

            $customerData = $request->only([
                'name', 'cpfCnpj', 'email', 'mobilePhone', 'address', 'addressNumber',
                'postalCode', 'externalReference', 'notificationDisabled', 'company',
            ]);

            // Log::info("dados do cliente customerData" . $customerData);
            // Chama o serviço AssasService para criar o cliente
            $response = $this->assasService->createCustomer($customerData);

            return response()->json($response, 200);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Cria uma nova assinatura no Asaas e a associa a um cliente existente.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function createSubscription(Request $request)
    {
        try {

            $request->validate([
                'customer' => 'required|string',
                'billingType' => 'required|string',
                'value' => 'required|numeric',
                'nextDueDate' => 'required|date',
                'cycle' => 'required|string',
                'description' => 'required|string|max:500',
                'callback.successUrl' => 'required|string',
            ]);

            $subscriptionData = $request->only([
                'customer', 'billingType', 'value', 'nextDueDate', 'cycle', 'description', 'callback'
            ]);

            // Chama o serviço que faz a requisição POST para criar a assinatura
            $subscriptionResponse = $this->assasService->createSubscription($subscriptionData);

            if (isset($subscriptionResponse['id'])) {

                return response()->json($subscriptionResponse, 200);
            } else {
                return response()->json(['error' => 'Erro ao criar assinatura.'], 500);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao criar assinatura: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }



    /**
     * atualiza assinatura existente no Asaas.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function updateSubscription(Request $request)
    {
        try {
            $subscriptionId = $request->route('subscriptionId');

            $request->validate([
                'billingType' => 'required|string',
                'value' => 'required|numeric',
                'nextDueDate' => 'required|date',
                'updatePendingPayments' => 'boolean',
                'cycle' => 'required|string',
                'description' => 'required|string|max:500',
                'callback.successUrl' => 'required|string',
            ]);

            $subscriptionData = $request->only([
                'billingType', 'value', 'nextDueDate', 'updatePendingPayments', 'cycle', 'description', 'callback'
            ]);

            $subscriptionResponse = $this->assasService->updateSubscription($subscriptionId, $subscriptionData);

            if (isset($subscriptionResponse['id'])) {

                return response()->json($subscriptionResponse, 200);
            } else {
                return response()->json(['error' => 'Erro ao criar assinatura.'], 500);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao criar assinatura: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }




    /**
     * lista a cobrança associado a uma assinatura existente no Asaas.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getPayment(Request $request)
    {
        try {
            $subscriptionId = $request->route('subscriptionId');

            $chargeResponse = $this->assasService->getCharge($subscriptionId);

            if (isset($chargeResponse)) {
                // Extrai o invoiceUrl da primeira cobrança (no caso de haver mais de uma)
                //$invoiceUrl = $chargeResponse['data'][0]['invoiceUrl'];

                return response()->json($chargeResponse, 200);
            } else {
                throw new \Exception("Erro ao criar cobrança: Não foi possível obter o invoiceUrl da resposta.");
            }
        } catch (\Exception $e) {
            // Tratamento de erro geral
            Log::error('Erro ao criar cobrança: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Método para processar notificações recebidas via webhook do Asaas.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     * @throws \Exception
     */
    public function handleAsaasWebhook(Request $request)
    {
        try {
            $webhookData = $request->all();

            $webhookToken = env('ASAAS_WEBHOOK_SECRET');
            if ($webhookToken && $request->header('asaas-access-token') !== $webhookToken) {
                Log::warning('Webhook Asaas recusado: Token inválido.', ['header' => $request->header('asaas-access-token')]);
                return response()->json(['error' => 'Unauthorized'], 401);
            }

            if (!isset($webhookData['event'])) {
                throw new \Exception('Evento inválido recebido do Asaas.');
            }

            Log::info('Evento recebido do Asaas: ' . json_encode($webhookData));

            // Verificar o evento específico de pagamento recebido e status Recebido
            if ($webhookData['event'] === 'PAYMENT_RECEIVED' && $webhookData['payment']['status'] === 'RECEIVED') {

                $customerAsaasId = $webhookData['payment']['customer'];

                $empresa = Empresa::where('customerAsaasId', $customerAsaasId)->first();

                if (!$empresa) {
                    throw new \Exception('Empresa não encontrada para o ID do cliente do Asaas: ' . $customerAsaasId);
                }

                // Atualizar as datas de expiração e pagamento da empresa
                $this->atualizarDatasEmpresa($empresa);

                // Notificar o usuário criador da empresa
                $this->notificarUsuarioCriador($empresa);

                return response()->json(['received_approved_payment' => true], 200);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao processar notificação do webhook do Asaas: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Atualiza as datas de expiração e pagamento da empresa após recebimento de pagamento.
     *
     * @param Empresa $empresa
     * @throws \Exception
     */
    private function atualizarDatasEmpresa(Empresa $empresa)
    {
        $dataAtual = now();
        $dataVencimento = Carbon::parse($empresa->dt_expiracao);

        if ($dataAtual > $dataVencimento) {
            $novaDataVencimento = $dataAtual->addMonth();
        } else {
            $novaDataVencimento = $dataVencimento->addMonth();
        }

        // Atualizar os campos da empresa
        $empresa->dt_expiracao = $novaDataVencimento;
        $empresa->dt_pagamento = $dataAtual;
        $empresa->save();
    }

    /**
     * Notifica o usuário criador da empresa sobre o pagamento recebido.
     *
     * @param Empresa $empresa
     */
    private function notificarUsuarioCriador(Empresa $empresa)
    {
        $usuarioCriador = Usuario::where('id_empresa', $empresa->id_empresa)
            ->where('usuario_criador', true)
            ->first();

        if ($usuarioCriador) {
            $this->enviarNotificacao($usuarioCriador, 'PAGAMENTO_RECEBIDO', 'Seu pagamento foi recebido com sucesso.');
        }
    }

    /**
     * Cria e envia uma notificação para um usuário específico.
     *
     * @param Usuario $usuario
     * @param string $tipoEvento
     * @param string $mensagem
     */
    private function enviarNotificacao(Usuario $usuario, $tipoEvento, $mensagem)
    {
        // Criar a notificação
        $notificacao = Notificacao::create([
            'id_empresa' => $usuario->id_empresa,
            'ds_tipo_evento' => $tipoEvento,
            'ds_mensagem' => $mensagem,
            'dt_criacao' => now()->toDateTimeString()
        ]);

        // Associar a notificação ao usuário
        NotificacaoUsuario::create([
            'id_notificacao' => $notificacao->id_notificacao,
            'id_empresa' => $usuario->id_empresa,
            'id_usuario' => $usuario->id_usuario,
            'in_visualizado' => 'false',
            'dt_criacao' => now()->toDateTimeString()
        ]);

        // Registrar a notificação enviada no log
        Log::info('Notificação enviada para o usuário (ID: ' . $usuario->id_usuario . '): ' . $mensagem);
    }
}
