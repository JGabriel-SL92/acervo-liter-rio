# Preparação para produção

## Antes da implantação

- Hospede frontend, API e PostgreSQL em serviços gerenciados ou infraestrutura com manutenção definida.
- Configure `DATABASE_URL`, `JWT_SECRET`, `PORT` e `CLIENT_ORIGIN` como segredos/variáveis do ambiente de execução. Nunca publique `.env`.
- Gere `JWT_SECRET` com pelo menos 32 caracteres aleatórios.
- Configure `VITE_API_URL` no ambiente de build do frontend para apontar ao endereço HTTPS da API.
- Restrinja `CLIENT_ORIGIN` ao domínio real do frontend; não use `*`.
- Use HTTPS em todos os domínios públicos e aplique políticas de firewall para limitar acesso ao banco à API e às ferramentas administrativas autorizadas.
- Se a API estiver atrás de proxy reverso, configure `TRUST_PROXY_HOPS` com o número exato de proxies confiáveis antes de depender de limites por endereço IP. Deixe vazio se não houver proxy e não confie em saltos controlados pelo cliente.
- Defina `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` para o primeiro provisionamento. A senha inicial precisa ter pelo menos 12 caracteres. Remova essas variáveis do ambiente depois de confirmar a criação do administrador, ou mantenha-as em cofre de segredos com acesso restrito.
- Não habilite logs de depuração de requisições que possam gravar tokens, senhas, cabeçalhos de autorização ou dados pessoais.

## Build e inicialização

No pipeline de entrega:

```bash
npm ci
npm test
npm run build
npm run prisma:generate
npm run prisma:deploy
```

Inicie a API com `npm run server` ou um gerenciador de processos equivalente. Sirva o conteúdo de `dist/` por um servidor estático/CDN e configure o fallback de rotas do React Router para `index.html`. Não use `prisma migrate dev` em produção.

O deploy atual não escolhe um provedor específico. Configure health checks para `GET /api/health`, reinicialização supervisionada da API, coleta de logs e alertas de indisponibilidade. O endpoint de health confirma que o processo HTTP responde; monitore também a conectividade do banco.

## Backup e restauração

Faça backups automatizados do PostgreSQL no provedor, com criptografia, retenção e controle de acesso. Teste periodicamente a restauração em uma instância isolada; um backup não testado não é evidência de recuperação.

Exemplo manual no PowerShell (substitua o host e usuário; informe a senha quando solicitado, não a coloque no comando):

```powershell
pg_dump --host localhost --username postgres --format custom --file bibliolab-backup.dump bibliolab
pg_restore --host localhost --username postgres --clean --if-exists --dbname bibliolab_restore bibliolab-backup.dump
```

Proteja os arquivos de backup como dados sensíveis. Registre responsável, frequência, retenção e objetivo de tempo de recuperação antes de abrir o sistema a usuários reais.

## Revisão de segurança antes de uso público

- O frontend atual armazena o bearer token em `localStorage`; uma vulnerabilidade XSS pode expô-lo. Para cenários de maior risco, migre para cookies `HttpOnly`, `Secure`, `SameSite` e implemente proteção CSRF antes de publicar.
- O limitador de tentativas de autenticação é em memória por processo. Em múltiplas instâncias, configure limitação distribuída no gateway/WAF ou substitua por armazenamento compartilhado.
- Faça revisão de dependências (`npm audit`) e trate vulnerabilidades conforme o impacto e compatibilidade; não aplique atualizações major automaticamente no ambiente de produção.
- Confirme permissões por perfil, política de retenção de dados, avisos de privacidade e procedimento de resposta a incidentes.
