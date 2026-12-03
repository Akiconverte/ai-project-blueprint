<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Models\Usuario;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Tymon\JWTAuth\Exceptions\JWTException;
use Tymon\JWTAuth\Facades\JWTAuth;

class AuthController extends Controller
{

    public function index(Request $request)
    {
        try {
            $credencias = $request->all(['username', 'password']);
            $user = Usuario::where('ds_email', $credencias['username'])->first();

            if (!$user) {
                return response()->json(['error' => 'Usuário não encontrado ou Credenciais Inválidas'], 401);
            }

            // Verifica se a senha bate com o Hash do banco OU se bate com texto puro (legado/novos admins)
            if (!\Illuminate\Support\Facades\Hash::check($credencias['password'], $user->ds_senha) && $user->ds_senha !== $credencias['password']) {
                return response()->json(['error' => 'Senha incorreta ou Credenciais Inválidas'], 401);
            }

            if (!$user) {
                return response()->json(['error' => 'Credenciais Inválidas'], 401);
            }

            if (!$userResponse =  $user->getCredenciaisLogin($credencias)) {
                return response()->json(['error' => 'Credenciais Inválidas'], 401);
            }

            // if (!$perfil = $user->getPerfil()) {
            //     return response()->json(['error' => 'Sem Autorização'], 401);
            // }

            // $perfil->in_admin = true;
            // $perfil->in_atual = true;

            $customClaims = ['email' => $user->ds_email, 'password' => $user->ds_senha];

            if (!$token = JWTAuth::claims($customClaims)->fromUser($user)) {
                return response()->json(['error' => 'Falha ao gerar o token'], 500);
            }

            return response()->json(['usuario' => $userResponse, 'token' => $token]);
            // return response()->json(['usuario' => $userResponse, 'acessos' => [$perfil], 'token' => $token]);
        } catch (JWTException $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function logout()
    {
        try {
            auth('api')->logout();
            return response()->json(['message' => 'logged out']);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function me()
    {
        return response()->json(Auth::user());
    }

    public function gerarSuperAdmin()
    {
        try {
            $empresa = \App\Models\Empresa::firstOrCreate(
                ['no_empresa' => 'Aki Converte Marketing'],
                [
                    'plano' => 'Admin',
                    'dt_criacao' => now(),
                ]
            );

            $user = Usuario::where('ds_email', 'akiconvertemarketing@gmail.com')->first();
            
            if (!$user) {
                $user = new Usuario();
                $user->ds_email = 'akiconvertemarketing@gmail.com';
                $user->dt_criacao = now();
            }

            $user->no_usuario = 'Super Admin';
            $user->ds_senha = '0715Aki@#$91';
            $user->in_ativo = true;
            $user->in_superadmin = true;
            $user->in_atendimento = true;
            $user->cargo = 'Administrador';
            $user->id_empresa = $empresa->id_empresa;
            $user->save();

            return response()->json([
                'message' => 'Super Admin criado com sucesso!',
                'email' => $user->ds_email,
                'senha' => $user->ds_senha
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()], 500);
        }
    }
}
