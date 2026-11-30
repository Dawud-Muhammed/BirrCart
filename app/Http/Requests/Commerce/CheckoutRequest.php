<?php

namespace App\Http\Requests\Commerce;

use Illuminate\Foundation\Http\FormRequest;

class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string,list<string>> */
    public function rules(): array
    {
        return [
            'checkout_token' => ['required', 'uuid'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:200'],
            'phone' => ['nullable', 'string', 'regex:/^\+?[\d\s()-]{8,24}$/'],
            'zone_id' => ['nullable', 'integer', 'min:1'],
            'address' => ['nullable', 'string', 'max:800'],
            'service_brief' => ['nullable', 'string', 'max:3000'],
            'method' => ['required', 'string', 'max:20'],
            'reward_code' => ['nullable', 'string', 'max:80'],
            'quoted_total_minor' => ['required', 'integer', 'min:0'],
        ];
    }
}
