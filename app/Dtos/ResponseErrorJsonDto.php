<?php

namespace App\Dtos;

class ResponseErrorJsonDto
{
    public $mensagem;
    public $codigo;

    public function __construct($mensagem, $codigo = null)
    {
        if ($mensagem instanceof \Exception) {
            \Illuminate\Support\Facades\Log::error('ResponseError: ' . $mensagem->getMessage());
            if (config('app.debug')) {
                $this->mensagem = $mensagem->getMessage();
            } else {
                $this->mensagem = "Ocorreu um erro interno no servidor.";
            }
        } else {
            $this->mensagem = $mensagem;
        }
        $this->codigo = $codigo;
    }
}
