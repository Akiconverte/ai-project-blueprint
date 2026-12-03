<?php

namespace App\Dtos;

class ResponseJsonDto
{

    public $data;
    public $totalRegistros;

    public function __construct($data)
    {
        $this->data = $data;
        $this->totalRegistros = count($data);
    }
}
