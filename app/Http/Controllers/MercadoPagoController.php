<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Http\Requests\StoreMercadoPagoRequest;
use App\Http\Requests\UpdateMercadoPagoRequest;
use App\Models\Agenda;
use App\Models\MercadoPago;
use App\Models\Pagamento;
use App\Models\PedidoLoja;
use App\Models\PedidoProduto;
use App\Models\Produto;
use App\Services\MercadoPagoService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MercadoPagoController extends Controller
{

    protected $mercadoPagoService;

    /**
     * Construtor da classe
     *
     * @param mercadoPagoService $mercadoPagoService
     */
    public function __construct(MercadoPagoService $mercadoPagoService)
    {
        $this->mercadoPagoService = $mercadoPagoService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->mercadoPagoService->getAll();
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function search(Request $request)
    {
        try {
            $response =  $this->mercadoPagoService->search($request->query());
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function processUserData(Request $request)
    {
        // Obter o token de acesso
        $clientId = "8704354101000815";
        $clientSecret = "AND2fxvubabiTIq0Tml6y7SFAtXC4Anr";
        $tokenUrl = "https://api.mercadopago.com/oauth/token";

        $idEmpresa = AuthHelper::getCompanyId();

        $response = Http::withHeaders([
            'accept' => 'application/json',
            'content-type' => 'application/x-www-form-urlencoded',
        ])->post($tokenUrl, [
            'client_id' => $clientId,
            'client_secret' => $clientSecret,
            'grant_type' => 'authorization_code',
            'code' => $request->code,
            'redirect_uri' => 'https://app.akiconverte.com.br/configuracao',
            'state' =>  $idEmpresa, // Substitua por um identificador único
        ]);

        if ($response->successful()) {
            $tokenData = $response->json();

            if (isset($tokenData['access_token'], $tokenData['public_key'], $tokenData['refresh_token'], $tokenData['user_id'])) {

                $storeRequest = new StoreMercadoPagoRequest($tokenData); // Crie uma instância de StoreMercadoPagoRequest
                $model = $this->create($storeRequest);

                return response()->json($model, 200);
            } else {
                return response()->json(['error' => 'Resposta do Mercado Pago inválida'], 500);
            }
        } else {
            return response()->json(['error' => 'Erro ao obter token de acesso do Mercado Pago'], $response->status());
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreMercadoPagoRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreMercadoPagoRequest $request)
    {
        try {
            $dados = $request->all(['id_empresa', 'id_usuario', 'access_token', 'dt_criacao', 'user_id', 'refresh_token', 'token_type', 'expires_in', 'scope', 'public_key', 'email', 'first_name', 'last_name', 'updated_at', 'live_mode']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['id_usuario'] = AuthHelper::getId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->mercadoPagoService->create($dados);
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Display the specified resource.
     *
     * @param  \App\Models\MercadoPago  $mercadoPago
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->mercadoPagoService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateMercadoPagoRequest  $request
     * @param  \App\Models\MercadoPago  $mercadoPago
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateMercadoPagoRequest $request, MercadoPago $mercadoPago)
    {
        try {
            $model = $this->mercadoPagoService->update($mercadoPago, $request->all());
            return response()->json(new ResponseSuccessJsonDto(
                'Item alterado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\MercadoPago  $mercadoPago
     * @return \Illuminate\Http\Response
     */
    public function destroy(MercadoPago $mercadoPago)
    {
        try {
            $this->mercadoPagoService->delete($mercadoPago);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Processa o pagamento com Pix.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function processPayment(Request $request)
    {
        try {
            $formData = $request->all();

            if (isset($formData['external_reference'])) {
                $idAgendaEmpresa = $formData['external_reference'];
                $matches = [];
                preg_match('/agend=(\d+)&emp=(\d+)/', $idAgendaEmpresa, $matches);
                $id_agenda = $matches[1] ?? null;
                $id_empresa = $matches[2] ?? null;

                if (!$id_agenda || !$id_empresa) {
                    throw new Exception('Formato inválido para id_agenda e id_empresa.');
                }
            }

            $dadosIntegracao = MercadoPago::where('id_empresa', $id_empresa)
                ->first();

            if (!$dadosIntegracao) {
                throw new Exception('Dados de integração do Mercado Pago não encontrados.');
            }

            $access_token = $dadosIntegracao->access_token;

            if (!isset($formData['payer']['email'])) {
                Log::error('Campo "email" não encontrado nos dados recebidos');
                return response()->json(['error' => 'Campo "email" não encontrado nos dados recebidos'], 400);
            }

            $idempotencyKey = uniqid();

            $payment = [

                'transaction_amount' => (float) $formData['transaction_amount'],
                'payment_method_id' => 'pix',
                'external_reference' => $formData['external_reference'],
                'description' => 'Pagamento por Serviço',
                'notification_url' => 'https://api.akiconverte.com.br/api/mercadoPago/webhookMercadopago?idEmpresa=' . $id_empresa,
                'payer' => [
                    'email' => $formData['payer']['email'],
                ],
            ];

            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'Authorization' => 'Bearer ' . $access_token,
                'X-Idempotency-Key' => $idempotencyKey,
            ])->post('https://api.mercadopago.com/v1/payments', $payment);


            if ($response->successful()) {
                $paymentData = $response->json();

                // Atualizar a agenda com o ID do pagamento
                DB::beginTransaction();
                try {
                    $agenda = Agenda::find($id_agenda);
                    if (!$agenda) {
                        throw new Exception('Agenda não encontrada para o ID fornecido.');
                    }
                    $agenda->referencia_pagamento = $paymentData['id'];
                    $agenda->save();
                    DB::commit();
                } catch (\Exception $e) {
                    DB::rollBack();
                    throw $e;
                }

                // Extrair dados para variáveis individuais
                $id = $paymentData['id'];
                $status = $paymentData['status'];
                $statusDetail = $paymentData['status_detail'];
                $netReceivedAmount = $paymentData['transaction_details']['net_received_amount'];
                $totalPaidAmount = $paymentData['transaction_details']['total_paid_amount'];
                $overpaidAmount = $paymentData['transaction_details']['overpaid_amount'];
                $externalResourceUrl = $paymentData['transaction_details']['external_resource_url'];
                $installmentAmount = $paymentData['transaction_details']['installment_amount'];
                $financialInstitution = $paymentData['transaction_details']['financial_institution'];
                $pointOfType = $paymentData['point_of_interaction']['type'];

                $pointOfSubType = isset($paymentData['point_of_interaction']['sub_type']) ? $paymentData['point_of_interaction']['sub_type'] : null;

                $applicationName = $paymentData['point_of_interaction']['application_data']['name'];
                $applicationVersion = $paymentData['point_of_interaction']['application_data']['version'];
                $qrCodeUrl = $paymentData['point_of_interaction']['transaction_data']['qr_code'];
                $qrCodeBase64 = $paymentData['point_of_interaction']['transaction_data']['qr_code_base64'];
                $ticketUrl = $paymentData['point_of_interaction']['transaction_data']['ticket_url'];

                // Construir a resposta JSON
                $response = [
                    'id' => $id,
                    'status' => $status,
                    'status_detail' => $statusDetail,
                    'transaction_details' => [
                        'net_received_amount' => $netReceivedAmount,
                        'total_paid_amount' => $totalPaidAmount,
                        'overpaid_amount' => $overpaidAmount,
                        'external_resource_url' => $externalResourceUrl,
                        'installment_amount' => $installmentAmount,
                        'financial_institution' => $financialInstitution,
                    ],
                    'point_of_interaction' => [
                        'type' => $pointOfType,
                        'sub_type' => $pointOfSubType,
                        'application_data' => [
                            'name' => $applicationName,
                            'version' => $applicationVersion,
                        ],
                        'transaction_data' => [
                            'qr_code_url' => $qrCodeUrl,
                            'qr_code_base64' => $qrCodeBase64,
                            'ticket_url' => $ticketUrl,
                        ],
                    ],
                    'external_reference' => $id, // Aqui estou assumindo que 'id' é a referência externa desejada
                ];

                return response()->json($response);
            } else {
                return response()->json(['error' => 'Erro ao processar pagamento'], $response->status());
            }
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Receber notificações do Mercado Pago quando um pagamento é confirmado.
     *
     * @param  Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function webhook(Request $request)
    {

        // Obter cabeçalho x-signature e x-request-id
        $xSignature = $request->header('x-signature');
        $xRequestId = $request->header('x-request-id');

        if (empty($xSignature) || empty($xRequestId)) {
            Log::error('Cabeçalhos x-signature ou x-request-id não encontrados.');
            abort(403, 'Unauthorized');
        }

        // Separar o x-signature em partes usando ponto e vírgula
        $parts = explode(',', $xSignature);
        $ts = null;
        $hash = null;

        foreach ($parts as $part) {
            $keyValue = explode('=', $part, 2);
            if (count($keyValue) == 2) {
                $key = trim($keyValue[0]);
                $value = trim($keyValue[1]);
                if ($key === "ts") {
                    $ts = $value;
                } elseif ($key === "v1") {
                    $hash = $value;
                }
            }
        }

        $payload = $request->all();

        $paymentId = $payload['data']['id'] ?? null;
        if (!$paymentId) {
            Log::error('ID do pagamento não encontrado no webhook.');
            return response()->json(['status' => 'ignored']);
        }

        $idEmpresa = $request->query('idEmpresa');
        if (!$idEmpresa) {
            Log::warning('Webhook recebido sem idEmpresa na query string. Tentando encontrar o pedido ou agenda para inferir a empresa.');
            $pedido = \App\Models\PedidoLoja::where('id_transacao_mp', $paymentId)->first();
            if ($pedido) {
                $idEmpresa = $pedido->id_empresa;
            } else {
                $agenda = \App\Models\Agenda::where('referencia_pagamento', $paymentId)->first();
                if ($agenda) {
                    $idEmpresa = $agenda->id_empresa;
                }
            }
        }

        if (!$idEmpresa) {
            Log::error('Impossível determinar idEmpresa para o pagamento: ' . $paymentId);
            return response()->json(['error' => 'idEmpresa not found'], 400);
        }

        $dadosIntegracao = \App\Models\MercadoPago::where('id_empresa', $idEmpresa)->first();
        if (!$dadosIntegracao || !$dadosIntegracao->access_token) {
            Log::error('Integração MP não encontrada para a empresa: ' . $idEmpresa);
            return response()->json(['error' => 'Integration not found'], 404);
        }

        $accessToken = $dadosIntegracao->access_token;


        try {
            $response = Http::withToken($accessToken)->get("https://api.mercadopago.com/v1/payments/{$paymentId}");

            if ($response->successful()) {
                $paymentDetails = $response->json();

                $paymentStatus = $paymentDetails['status'];

                if ($paymentStatus === 'approved') {
                    // Tenta achar na tabela PedidoLoja primeiro
                    $pedido = PedidoLoja::where('id_transacao_mp', $paymentId)->first();
                    
                    if ($pedido) {
                        $pedido->status_pagamento = 'Pago';
                        $pedido->save();

                        // Abate do estoque
                        $produtos = $pedido->produtos;
                        foreach ($produtos as $item) {
                            $produtoDb = Produto::find($item->id_pro);
                            if ($produtoDb) {
                                $produtoDb->estoque = max(0, $produtoDb->estoque - $item->quantidade);
                                $produtoDb->save();
                            }
                        }
                    } else {
                        // Se não for pedido, tenta Agenda
                        $agenda = Agenda::where('referencia_pagamento', $paymentId)->first();

                        if ($agenda) {
                            // Atualizar o status da agenda para "Pago"
                            $agenda->status_servico = 'Pago';
                            $agenda->dt_pagamento = now();
                            $agenda->ds_servico = "Pagamento realizado via PIX através do seu link. Este é o ID do pagamento no Mercado Pago: $paymentId";
                            $agenda->save();

                            // Enviar notificação pelo WhatsApp
                            try {
                                $cliente = \App\Models\Cliente::find($agenda->id_cliente);
                                $servico = \App\Models\Servico::find($agenda->id_servico);
                                $profissional = \App\Models\Usuario::find($agenda->id_usuario);
                                $empresa = \App\Models\Empresa::find($agenda->id_empresa);

                                if ($cliente && $empresa && $servico && $profissional) {
                                    $whatsappService = app(\App\Services\EvolutionApiService::class);
                                    $dataFmt = \Carbon\Carbon::parse($agenda->dt_servico)->format('d/m');
                                    $horaFmt = \Carbon\Carbon::parse($agenda->hr_servico)->format('H:i');
                                    
                                    $msg = "Pagamento confirmado! 🎉\n\nSeu horário para *{$servico->no_servico}* está agendado com sucesso!\n\n📅 *Data:* {$dataFmt}\n⏰ *Horário:* {$horaFmt}\n💅 *Profissional:* {$profissional->no_usuario}\n📍 *Local:* {$empresa->no_empresa}";
                                    
                                    $tel = preg_replace('/\D/', '', $cliente->tel_cliente);
                                    if (!str_starts_with($tel, '55') && strlen($tel) >= 10) {
                                        $tel = '55' . $tel;
                                    }
                                    
                                    $whatsappService->sendMessage($empresa, $tel, $msg);
                                }
                            } catch (\Throwable $waEx) {
                                Log::error('Erro ao enviar mensagem de confirmacao de pagamento via WhatsApp: ' . $waEx->getMessage());
                            }
                        } else {
                            Log::error('Registro não encontrado com a referência de pagamento fornecida.', ['reference' => $paymentId]);
                            abort(404, 'Not Found');
                        }
                    }
                }
            } else {
                Log::error('Erro ao buscar detalhes do pagamento', ['paymentId' => $paymentId, 'response' => $response->body()]);
            }
        } catch (\Exception $e) {
            Log::error('Erro ao processar a notificação do Mercado Pago', ['exception' => $e->getMessage()]);
        }

        return response()->json(['status' => 'ok']);
    }



    /**
     * Gera um QR Code PIX utilizando os dados fornecidos.
     *
     * @param  Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function gerarPix(Request $request)
    {
        try {
            $idEmpresa = $request->input('idEmpresa');

            $dadosIntegracao = MercadoPago::where('id_empresa', $idEmpresa)
                ->first();

            if (!$dadosIntegracao) {
                throw new Exception('Dados de integração do Mercado Pago não encontrados.');
            }

            $access_token = $dadosIntegracao->access_token;

            $tempoExpiracao = now()->addMinutes(30)->format('Y-m-d\TH:i:s.vP');


            // Obter dados do pagamento PIX a partir da requisição
            $valor = $request->input('valor');
            $descricao = $request->input('descricao');
            $referencia = $request->input('referencia');
            $nome = (string) $request->input('nome');
            $telefone = (string) $request->input('telefone');

            $telefoneLimpo = preg_replace('/\D/', '', $telefone);

            $codigoArea = substr($telefoneLimpo, 0, 2);
            $numeroTelefone = substr($telefoneLimpo, 2);

            // Gerar um e-mail temporário único usando o nome e um identificador único
            $emailTemporario = strtolower(preg_replace('/\s+/', '', $nome)) . uniqid() . '@gmail.com';


            // Dados do pagador (ajuste conforme necessário)
            $pagador = [
                'email' => $emailTemporario,
                'first_name' => $nome,
                'phone' => [
                    "area_code" => $codigoArea,
                    "number" => $numeroTelefone,
                ]
            ];

            // Dados do pagamento PIX
            $dadosPix = [
                "payer" => $pagador,
                "description" => $descricao,
                "external_reference" => $referencia,
                "transaction_amount" => (float) $valor,
                "payment_method_id" => "pix",
                "date_of_expiration" => $tempoExpiracao,
                "notification_url" => 'https://api.akiconverte.com.br/api/mercadoPago/webhookMercadopago?idEmpresa=' . $idEmpresa,
            ];

            // Endpoint para criar preferência de pagamento PIX
            $url = 'https://api.mercadopago.com/v1/payments';

            // Gerar chave de idempotência
            $idempotencyKey = uniqid();

            // Enviar a requisição para o Mercado Pago utilizando Laravel HTTP Client
            $response = Http::withOptions(['verify' => True])
                ->withToken($access_token)
                ->withHeaders([
                    'X-Idempotency-Key' => $idempotencyKey,
                ])
                ->post($url, $dadosPix);

            // Verificar se a requisição foi bem-sucedida
            if ($response->successful()) {
                $pixData = $response->json();

                // Verificar se a chave 'qr_code' está presente no retorno
                if (isset($pixData['point_of_interaction']['transaction_data']['qr_code'])) {
                    $qrCodeUrl = $pixData['point_of_interaction']['transaction_data']['qr_code'];
                    $qrCodeBase64 = $pixData['point_of_interaction']['transaction_data']['qr_code_base64'];

                    // Retornar a resposta JSON com os dados necessários
                    return response()->json([
                        'status' => 'success',
                        'qr_code_url' => $qrCodeUrl,
                        'qr_code_base64' => $qrCodeBase64,
                        'external_reference' => $referencia,
                    ]);
                } else {
                    throw new Exception('Resposta da API do Mercado Pago não contém a chave "qr_code": ' . json_encode($pixData));
                }
            } else {
                throw new Exception('Erro ao tentar gerar QR Code PIX: ' . $response->body());
            }
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }


    /**
     * Processa o Checkout de Produtos (E-commerce) gerando PIX
     */
    public function gerarPixProduto(Request $request)
    {
        try {
            $idEmpresa = $request->input('idEmpresa');
            $produtos = $request->input('produtos'); // Array of { id_pro, quantidade }
            $nome = (string) $request->input('nome');
            $telefone = (string) $request->input('telefone');
            $email = (string) $request->input('email');

            $dadosIntegracao = MercadoPago::where('id_empresa', $idEmpresa)->first();

            if (!$dadosIntegracao) {
                throw new Exception('Dados de integração do Mercado Pago não encontrados para este salão.');
            }

            $access_token = $dadosIntegracao->access_token;
            $tempoExpiracao = now()->addMinutes(30)->format('Y-m-d\TH:i:s.vP');

            $valorTotal = 0;
            $descricao_itens = [];

            // Validação de produtos e cálculo do total
            foreach ($produtos as $item) {
                $produtoDb = Produto::find($item['id_pro']);
                if (!$produtoDb) {
                    throw new Exception("Produto ID {$item['id_pro']} não encontrado.");
                }
                if ($produtoDb->estoque < $item['quantidade']) {
                    throw new Exception("Estoque insuficiente para o produto: {$produtoDb->no_pro}");
                }
                
                $preco = $produtoDb->preco_venda;
                $subtotal = $preco * $item['quantidade'];
                $valorTotal += $subtotal;
                $descricao_itens[] = $item['quantidade'] . 'x ' . $produtoDb->no_pro;
            }

            if ($valorTotal <= 0) {
                throw new Exception('O valor total do carrinho deve ser maior que zero.');
            }

            $descricao = 'Compra de Produtos: ' . implode(', ', $descricao_itens);

            // Inicia Transaction para criar o Pedido
            DB::beginTransaction();
            
            $pedido = PedidoLoja::create([
                'id_empresa' => $idEmpresa,
                'id_cliente' => $request->input('id_cliente') ? (int) $request->input('id_cliente') : null,
                'nome_cliente' => $nome,
                'telefone_cliente' => $telefone,
                'email_cliente' => $email,
                'valor_total' => $valorTotal,
                'status_pagamento' => 'Pendente',
                'metodo_pagamento' => 'PIX',
                'status_entrega' => 'Aguardando Retirada'
            ]);

            foreach ($produtos as $item) {
                $produtoDb = Produto::find($item['id_pro']);
                $preco = $produtoDb->preco_venda;
                PedidoProduto::create([
                    'id_pedido' => $pedido->id_pedido,
                    'id_pro' => $item['id_pro'],
                    'quantidade' => $item['quantidade'],
                    'preco_unitario' => $preco,
                    'subtotal' => $preco * $item['quantidade']
                ]);
            }

            DB::commit();

            // Formatação do telefone e e-mail
            $telefoneLimpo = preg_replace('/\D/', '', $telefone);
            $codigoArea = substr($telefoneLimpo, 0, 2);
            $numeroTelefone = substr($telefoneLimpo, 2);
            
            if (empty($email)) {
                $email = strtolower(preg_replace('/\s+/', '', $nome)) . uniqid() . '@gmail.com';
            }

            $pagador = [
                'email' => $email,
                'first_name' => $nome,
                'phone' => [
                    "area_code" => $codigoArea,
                    "number" => $numeroTelefone,
                ]
            ];

            // A Referência Externa será o ID do Pedido (com prefixo para diferenciar de Agenda)
            $referencia = "PEDIDO_PRODUTO_{$pedido->id_pedido}";

            $dadosPix = [
                "payer" => $pagador,
                "description" => $descricao,
                "external_reference" => $referencia,
                "transaction_amount" => (float) $valorTotal,
                "payment_method_id" => "pix",
                "date_of_expiration" => $tempoExpiracao,
                "notification_url" => 'https://api.akiconverte.com.br/api/mercadoPago/webhookMercadopago?idEmpresa=' . $idEmpresa,
            ];

            $url = 'https://api.mercadopago.com/v1/payments';
            $idempotencyKey = uniqid();

            $response = Http::withOptions(['verify' => True])
                ->withToken($access_token)
                ->withHeaders([
                    'X-Idempotency-Key' => $idempotencyKey,
                ])
                ->post($url, $dadosPix);

            if ($response->successful()) {
                $pixData = $response->json();

                if (isset($pixData['point_of_interaction']['transaction_data']['qr_code'])) {
                    $qrCodeUrl = $pixData['point_of_interaction']['transaction_data']['qr_code'];
                    $qrCodeBase64 = $pixData['point_of_interaction']['transaction_data']['qr_code_base64'];
                    $idTransacao = $pixData['id'];

                    // Atualiza o ID da transação no pedido
                    $pedido->id_transacao_mp = $idTransacao;
                    $pedido->save();

                    return response()->json([
                        'status' => 'success',
                        'id_pedido' => $pedido->id_pedido,
                        'qr_code_url' => $qrCodeUrl,
                        'qr_code_base64' => $qrCodeBase64,
                        'external_reference' => $referencia,
                    ]);
                } else {
                    throw new Exception('Resposta da API do Mercado Pago não contém a chave "qr_code": ' . json_encode($pixData));
                }
            } else {
                throw new Exception('Erro ao tentar gerar QR Code PIX do Produto: ' . $response->body());
            }
        } catch (Exception $e) {
            DB::rollBack();
            Log::error('Erro em gerarPixProduto: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }


    // public function gerarPagamento(Request $request)
    // {
    //     try {
    //         $dadosIntegracao = MercadoPago::where('id_empresa', 1)
    //             ->first();

    //         if (!$dadosIntegracao) {
    //             throw new Exception('Dados de integração do Mercado Pago não encontrados.');
    //         }

    //         $access_token = $dadosIntegracao->access_token;

    //         // Dados do pagamento
    //         $valor = $request->input('valor');
    //         $descricao = $request->input('descricao');
    //         $referencia = $request->input('referencia'); // Referência única para o pagamento

    //         // Endpoint para criar um pagamento no Mercado Pago
    //         $url = 'https://api.mercadopago.com/checkout/preferences';

    //         // Dados do pagamento a serem enviados
    //         $dadosPagamento = [
    //             'items' => [
    //                 [
    //                     'title' => $descricao,
    //                     'quantity' => 1,
    //                     'currency_id' => 'BRL', // Moeda
    //                     'unit_price' => $valor,
    //                 ],
    //             ],
    //             'external_reference' => $referencia, // Referência externa única para o pagamento
    //             'payer' => [
    //                 'email' => 'email_do_cliente@example.com', // E-mail do pagador (cliente)
    //             ],
    //             'notification_url' => 'https://seuapp.com/webhook/mercadopago', // URL de notificação (opcional)
    //             'back_urls' => [
    //                 'success' => 'https://seuapp.com/pagamento/sucesso',
    //                 'failure' => 'https://seuapp.com/pagamento/falha',
    //                 'pending' => 'https://seuapp.com/pagamento/pendente',
    //             ],
    //         ];

    //         $response = Http::withToken($access_token)
    //             ->post($url, $dadosPagamento);

    //         if ($response->successful()) {
    //             $retorno = $response->json();
    //             // Aqui você pode salvar informações do pagamento no banco de dados, se necessário
    //             return response()->json($retorno);
    //         } else {
    //             throw new Exception('Erro ao tentar gerar pagamento: ' . $response->body());
    //         }
    //     } catch (Exception $e) {
    //         return response()->json(['error' => $e->getMessage()], 500);
    //     }
    // }


    // /**
    //  * Criar uma assinatura recorrente no Mercado Pago vinculada a um plano existente.
    //  *
    //  * @param  \Illuminate\Http\Request  $request
    //  * @return \Illuminate\Http\JsonResponse
    //  */
    // public function createSubscription(Request $request)
    // {
    //     try {
    //         // Configurar o access token do Mercado Pago
    //         $accessToken = env('MERCADO_PAGO_ACCESS_TOKEN');

    //         // URL para criar a assinatura
    //         $url = 'https://api.mercadopago.com/preapproval';

    //         // Obter dados da requisição
    //         $preapprovalPlanId = $request->input('preapproval_plan_id');
    //         $externalReference = $request->input('external_reference', 'REF-BASICO');
    //         $payerEmail = $request->input('email', 'exemplo@gmail.com');
    //         $amount = $request->input('amount', 1);
    //         $cardTokenId = $request->input('card_token_id'); // Capturar 'card_token_id' enviado do frontend

    //         $date = new DateTime();
    //         $formatted_date = $date->format('Y-m-d\TH:i:s.vP');

    //         // Adiciona 2 anos à data atual para calcular a data de vencimento
    //         $due_date = clone $date;
    //         $due_date->modify('+2 years');

    //         // Formata a data de vencimento no formato especificado
    //         $formatted_due_date = $due_date->format('Y-m-d\TH:i:s.vP');
    //         log::info("Data de vencimento em 2 anos: " . $formatted_due_date . "\n" . "outra data" . $formatted_date);
    //         // Dados da assinatura
    //         $data = [
    //             'preapproval_plan_id' => $preapprovalPlanId,
    //             'external_reference' => $externalReference,
    //             'payer_email' => $payerEmail,
    //             'card_token_id' => $cardTokenId,
    //             'auto_recurring' => [
    //                 'frequency' => 1,
    //                 'frequency_type' => 'months',
    //                 'transaction_amount' => $amount,
    //                 'currency_id' => 'BRL',
    //                 'start_date' => $formatted_date,
    //                 'end_date' => $formatted_due_date,
    //                 // Outros parâmetros de recorrência, se necessário
    //             ],
    //             'status' => 'authorized',
    //         ];


    //         // Configurar cabeçalho da requisição
    //         $headers = [
    //             'Content-Type' => 'application/json',
    //             'Authorization' => 'Bearer ' . $accessToken,
    //         ];

    //         // Iniciar requisição para criar a assinatura
    //         $client = new \GuzzleHttp\Client();
    //         $response = $client->post($url, [
    //             'headers' => $headers,
    //             'json' => $data,
    //         ]);

    //         // Verificar se a requisição foi bem-sucedida
    //         if ($response->getStatusCode() == 201) {
    //             // Retornar os dados da assinatura criada
    //             $responseData = json_decode($response->getBody()->getContents(), true);
    //             return response()->json([
    //                 'preapproval_id' => $responseData['id'],
    //                 'status' => $responseData['status'],
    //             ]);
    //         } else {
    //             // Tratar erro se a requisição não foi bem-sucedida
    //             return response()->json(['error' => 'Erro ao criar assinatura no Mercado Pago'], $response->getStatusCode());
    //         }
    //     } catch (\Exception $e) {
    //         // Capturar e retornar qualquer erro
    //         return response()->json(['error' => $e->getMessage()], 500);
    //     }
    // }




}
