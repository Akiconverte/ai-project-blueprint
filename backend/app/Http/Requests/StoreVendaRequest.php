<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreVendaRequest extends FormRequest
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
        ];
    }
}
