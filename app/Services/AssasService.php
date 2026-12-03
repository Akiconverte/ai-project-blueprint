<?php

namespace App\Services;

use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Support\Facades\Log;

class AssasService
{
    protected $client;

    public function __construct()
    {
        $this->client = new Client([
            'base_uri' => 'https://api.asaas.com/v3/',
            'headers' => [
                'Content-Type' => 'application/json',
                'access_token' => env('ASAAS_API_TOKEN')
            ]
        ]);
    }

    public function createCustomer($data)
    {
        try {
            // Faz a requisição POST para criar o cliente
            $response = $this->client->post('customers', [
                'json' => $data,
            ]);

            $responseData = json_decode($response->getBody()->getContents(), true);

            if (isset($responseData['id'])) {
                return $responseData;
            } else {
                throw new \Exception("Resposta inválida do Asaas ao criar cliente.");
            }
        } catch (RequestException $e) {
            // Em caso de erro na requisição
            if ($e->hasResponse()) {
                $errorMessage = json_decode($e->getResponse()->getBody()->getContents(), true);
                throw new \Exception($errorMessage['errors'][0]['description']);
            } else {
                throw new \Exception("Erro ao processar requisição para criar cliente: " . $e->getMessage());
            }
        }
    }

    public function createSubscription($data)
    {
        try {
            // Faz a requisição POST para criar a assinatura
            $response = $this->client->post('subscriptions', [
                'json' => $data,
            ]);
            $responseData = json_decode($response->getBody(), true);

            return $responseData;
        } catch (RequestException $e) {
            // Em caso de erro na requisição
            if ($e->hasResponse()) {
                $errorMessage = json_decode($e->getResponse()->getBody()->getContents(), true);
                throw new \Exception($errorMessage['errors'][0]['description']);
            } else {
                throw new \Exception("Erro ao processar requisição para criar assinatura: " . $e->getMessage());
            }
        }
    }

    public function updateSubscription($subscriptionId, $data)
    {
        try {
            $response = $this->client->put("subscriptions/{$subscriptionId}", [
                'json' => $data,
            ]);

            $responseData = json_decode($response->getBody(), true);

            if ($responseData && isset($responseData['id'])) {
                return $responseData;
            } else {
                throw new \Exception("Resposta inválida ao tentar atualizar a assinatura.");
            }
        } catch (RequestException $e) {
            // Em caso de erro na requisição
            if ($e->hasResponse()) {
                $errorMessage = json_decode($e->getResponse()->getBody()->getContents(), true);
                throw new \Exception($errorMessage['errors'][0]['description']);
            } else {
                throw new \Exception("Erro ao processar requisição para atualizar assinatura: " . $e->getMessage());
            }
        }
    }


    public function getCharge($subscriptionId)
    {
        try {
            $response = $this->client->get("subscriptions/{$subscriptionId}/payments?status=PENDING&status=OVERDUE");

            if ($response->getStatusCode() === 200) {
                $responseData = json_decode($response->getBody()->getContents(), true);

                // Retorna os dados das cobranças
                return $responseData;
            } else {
                throw new \Exception("Erro na requisição para obter cobranças. Código HTTP: " . $response->getStatusCode());
            }
        } catch (RequestException $e) {
            if ($e->hasResponse()) {
                $errorMessage = json_decode($e->getResponse()->getBody()->getContents(), true);
                throw new \Exception($errorMessage['errors'][0]['description'] ?? 'Erro desconhecido na resposta da API do Asaas.');
            } else {
                throw new \Exception("Erro ao processar requisição para obter cobranças: " . $e->getMessage());
            }
        } catch (\Exception $e) {
            // Tratamento de erro geral
            Log::error('Erro ao obter cobranças: ' . $e->getMessage());
            throw new \Exception("Erro ao obter cobranças: " . $e->getMessage());
        }
    }
}
