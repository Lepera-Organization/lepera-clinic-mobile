# Recuperação de senha no aplicativo

Implementação de 21/11/2026. O app solicita o e-mail e aceita colar o link HTTPS da clínica para definir a nova senha. O link é interpretado localmente, nunca aberto ou persistido pela tela; token e senhas não vão para parâmetros de navegação.

- Somente a origem publicada e a rota exata de recuperação são aceitas, com um único token válido.
- Respostas não identificam se a conta existe. Mensagens brutas do servidor não são exibidas nesse fluxo.
- Campos obrigatórios recebem erro e foco. Saída da tela apaga dados sensíveis e ignora respostas atrasadas.
- Após resposta perdida/inesperada, o app evita repetir a troca e orienta tentar login ou pedir outro link.

Validação: 45 testes unitários totais (6 de recuperação), tipos e lint aprovados. `scripts/qa/recovery-ui.cjs`: oito cenários em 320/390 px e temas claro/escuro, incluindo indisponibilidade, limite de tentativas, link inválido, confirmação perdida e saída com pedido pendente. Capturas locais não são distribuídas no GitHub.

`scripts/qa/recovery-api.cjs` exige banco PostgreSQL local nomeado `lepera_native_qa`, cria somente uma conta sintética própria e confere limpeza ao finalizar. Verifica troca real, invalidação de sessão, link usado/expirado/inativo e resposta perdida depois da gravação.

Pendências: aceite em aparelho físico, entrega real pelo Gmail e abertura automática de links verificados no Android. O e-mail continua abrindo a versão web; colar o link no app é opcional. Não considerar MOB-06 concluído por completo.
