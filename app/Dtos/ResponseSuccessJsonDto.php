<?php

namespace App\Dtos;

class ResponseSuccessJsonDto
{
    public $mensagem;
    public $data;

    public function __construct($mensagem, $data = null)
    {
        $this->mensagem = $mensagem;
        $this->data = $data;
    }
}
