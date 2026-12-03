<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSaidaProRequest extends FormRequest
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
                Rule::exists('produto', 'id_pro')->where(function ($query) {
                    $query->where('estoque', '>=', $this->qtd_saida); // Verificar se o estoque é maior ou igual à quantidade da saida
                })
            ],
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
            'id_pro.exists' => 'O produto selecionado não possui estoque suficiente para esta saida.',
        ];
    }
}
