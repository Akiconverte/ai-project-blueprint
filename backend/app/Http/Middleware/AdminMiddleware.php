<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class AdminMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return mixed
     */
    public function handle(Request $request, Closure $next)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Não autenticado.'], 401);
        }

        $adminEmailsStr = env('ADMIN_EMAILS', '');
        $adminEmails = array_map('trim', explode(',', $adminEmailsStr));

        if (!in_array($user->email, $adminEmails)) {
            Log::warning("Acesso negado à área de admin para o e-mail: " . $user->email);
            return response()->json(['error' => 'Acesso negado. Apenas administradores autorizados podem acessar este recurso.'], 403);
        }

        return $next($request);
    }
}
