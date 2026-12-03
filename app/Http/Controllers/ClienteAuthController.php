<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Empresa;
use App\Services\EvolutionApiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class ClienteAuthController extends Controller
{
    protected $evolutionService;

    public function __construct(EvolutionApiService $evolutionService)
    {
        $this->evolutionService = $evolutionService;
    }

    /**
     * Passo 1: Recebe o telefone. Verifica se o cliente existe e se tem senha.
     * Se não tem senha, dispara OTP via EvoGo.
     */
    public function checkStatus(Request $request)
    {
        $telefone = preg_replace('/\D/', '', $request->input('tel_cliente'));
        $idEmpresa = $request->input('idEmpresa');

        if (!$telefone || !$idEmpresa) {
            return response()->json(['error' => 'Telefone e Empresa são obrigatórios.'], 400);
        }

        $cliente = Cliente::where('tel_cliente', $telefone)->where('id_empresa', $idEmpresa)->first();
        $empresa = Empresa::find($idEmpresa);

        if (!$cliente) {
            // Cliente não existe. O sistema de Agendgest cria o cliente dinamicamente no frontend ou aqui?
            // O frontend costuma criar ou pedir nome? Se não existe, a regra antiga era falhar e não logar.
            // Para simplificar, retornamos erro caso ele não exista. 
            // O usuário primeiro deve se cadastrar via um agendamento.
            return response()->json(['error' => 'Cliente não encontrado. Por favor, faça um agendamento para se cadastrar.'], 404);
        }

        if ($cliente->senha) {
            // Já tem senha definida, pedir a senha.
            return response()->json([
                'status' => 'require_password',
                'message' => 'Cliente possui senha.'
            ]);
        }

        // Não tem senha. Gerar OTP e enviar via WhatsApp.
        $otp = rand(100000, 999999);
        $cacheKey = "otp_cliente_{$telefone}_{$idEmpresa}";
        
        Cache::put($cacheKey, $otp, now()->addMinutes(10));

        try {
            if ($empresa) {
                $mensagem = "Seu código de acesso Agendgest é: *{$otp}*\n\nEste código é válido por 10 minutos.";
                $this->evolutionService->sendText($empresa, $telefone, $mensagem);
                
                return response()->json([
                    'status' => 'otp_sent',
                    'message' => 'Código enviado via WhatsApp.'
                ]);
            } else {
                throw new \Exception('Empresa não encontrada.');
            }
        } catch (\Exception $e) {
            // EvoGo está offline ou falhou. Fallback aprovado: pular o OTP.
            return response()->json([
                'status' => 'skip_otp',
                'message' => 'Não foi possível enviar o código. Redirecionando para criação direta da senha.'
            ]);
        }
    }

    /**
     * Passo 2: Validar o OTP enviado
     */
    public function verifyOtp(Request $request)
    {
        $telefone = preg_replace('/\D/', '', $request->input('tel_cliente'));
        $idEmpresa = $request->input('idEmpresa');
        $otp = $request->input('otp');

        $cacheKey = "otp_cliente_{$telefone}_{$idEmpresa}";
        $cachedOtp = Cache::get($cacheKey);

        if (!$cachedOtp || $cachedOtp != $otp) {
            return response()->json(['error' => 'Código inválido ou expirado.'], 400);
        }

        // OTP validado. Geramos um token temporário de 5 minutos apenas para permitir a criação da senha
        $tempToken = Str::random(40);
        Cache::put("temp_token_{$telefone}_{$idEmpresa}", $tempToken, now()->addMinutes(15));
        Cache::forget($cacheKey); // Remove OTP

        return response()->json([
            'status' => 'success',
            'temp_token' => $tempToken
        ]);
    }

    /**
     * Passo 3: Criar a Senha (Usando o temp_token ou caso seja skip_otp)
     */
    public function createPassword(Request $request)
    {
        $telefone = preg_replace('/\D/', '', $request->input('tel_cliente'));
        $idEmpresa = $request->input('idEmpresa');
        $senha = $request->input('senha');
        $tempToken = $request->input('temp_token');
        $isSkipOtp = $request->input('is_skip_otp') == true;

        if (!$senha) {
            return response()->json(['error' => 'A senha é obrigatória.'], 400);
        }

        if (!$isSkipOtp) {
            // Verificar temp token
            $cachedToken = Cache::get("temp_token_{$telefone}_{$idEmpresa}");
            if (!$cachedToken || $cachedToken !== $tempToken) {
                return response()->json(['error' => 'Sessão inválida para criar senha.'], 403);
            }
        }

        $cliente = Cliente::where('tel_cliente', $telefone)->where('id_empresa', $idEmpresa)->first();
        if (!$cliente) {
            return response()->json(['error' => 'Cliente não encontrado.'], 404);
        }

        $cliente->senha = Hash::make($senha);
        $cliente->save();

        if (!$isSkipOtp) {
            Cache::forget("temp_token_{$telefone}_{$idEmpresa}");
        }

        // Como criamos a senha com sucesso, retornamos o cliente logado
        return response()->json([
            'acessoCli' => $cliente
        ]);
    }

    /**
     * Passo 4: Login padrão com telefone e senha
     */
    public function loginPassword(Request $request)
    {
        $telefone = preg_replace('/\D/', '', $request->input('tel_cliente'));
        $idEmpresa = $request->input('idEmpresa');
        $senha = $request->input('senha');

        if (!$telefone || !$senha || !$idEmpresa) {
            return response()->json(['error' => 'Telefone e senha são obrigatórios.'], 400);
        }

        $cliente = Cliente::where('tel_cliente', $telefone)->where('id_empresa', $idEmpresa)->first();

        if (!$cliente || !Hash::check($senha, $cliente->senha)) {
            return response()->json(['error' => 'Credenciais inválidas.'], 401);
        }

        return response()->json([
            'acessoCli' => $cliente
        ]);
    }
}
