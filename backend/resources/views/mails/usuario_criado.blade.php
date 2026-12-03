@component('mail::message')
# Olá, {{ $usuario->no_usuario }}!

Seu cadastro na nossa plataforma foi concluído com sucesso.

Obrigado por se juntar a nós!

Atenciosamente,<br>
{{ config('app.name') }}
@endcomponent