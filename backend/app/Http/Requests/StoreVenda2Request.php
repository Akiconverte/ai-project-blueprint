<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreVenda2Request extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'id_pro' => [
                'required',
                Rule::exists('produto', 'id_pro')->where(function ($query) {
                    $query->where('estoque', '>=', $this->quantidade); // Verificar se o estoque é maior ou igual à quantidade da venda
                })
            ],
            'id_empresa' => 'required', // Garante que o campo id_empresa seja obrigatório
            'no_cliente' => 'required', // Garante que o campo no_cliente seja obrigatório
            'tel_cliente' => 'required', // Garante que o campo tel_cliente seja obrigatório
            'quantidade' => 'required|numeric|min:1', // Garante que a quantidade seja um número maior que zero
        ];
    }

    /**
     * Mensagens de errors do request
     *
     * @return array
     */
    public function messages()
    {
        return [
            'id_pro.exists' => 'O produto selecionado não possui estoque suficiente para esta venda.',
            'id_empresa.required' => 'O campo id_empresa é obrigatório.',
            'no_cliente.required' => 'O campo nome é obrigatório.',
            'tel_cliente.required' => 'O campo telefone é obrigatório.',
            'quantidade.required' => 'O campo quantidade é obrigatório.',
            'quantidade.numeric' => 'O campo quantidade deve ser um número.',
            'quantidade.min' => 'A quantidade deve ser maior ou igual a 1.',
        ];
    }
}
