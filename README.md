# Vice Radar — primeira versão local

## Revisão de interface — 13/11/2026

O radar agora usa uma lista comparável de transmissões, com audiência, variação e histórico alinhados. A navegação, o detalhe de live, os briefings por clipe e os estados vazios foram reorganizados. Cobertura e critérios têm expansão progressiva; configuração técnica permanece em Integrações. Nenhuma integração, critério Brasil ou coleta foi ampliada nesta revisão.

Os filtros mostram contagens e diferenciam uma fonte pendente de uma busca sem resultados. Salvar tem feedback e preserva o foco. Registros manuais podem ser excluídos com opção de desfazer; valores ausentes continuam diferentes de zero. Um briefing de demonstração pode preencher título e rede de um formulário, sempre identificado como exemplo e sem salvar automaticamente. A atualização mantém o conjunto anterior visível em caso de falha, com aviso explícito.

Validação: 23 testes do backend/contratos passaram; build e sintaxe validados. Inspeção visual em desktop e celular (390 px), filtros, detalhe real, salvar/remover, modo demonstração, briefing/cópia, registro temporário, exclusão/restauração e navegação por teclado conferidos no navegador. O registro de validação foi removido. Nenhuma dependência, API paga ou serviço foi adicionado.

## Escopo Brasil — 13/11/2026

O ranking real é filtrado no servidor antes da resposta pública, inclusive quando a resposta usa cache. No YouTube, só entra canal com `snippet.country=BR` retornado por `channels.list`. `regionCode=BR` restringe a disponibilidade da busca, e `relevanceLanguage=pt` favorece português; nenhum desses parâmetros é usado como prova de país. Títulos que indicam GTA V/IV são excluídos.

Twitch não tem país no contrato de descoberta consultado. A descrição pública de `users` é consultada em lotes para os canais descobertos; apenas autodeclaração explícita de residência (“moro no Brasil” ou “vivo no Brasil”) é aceita. Tags, idioma, nomes e nacionalidade não bastam. Kick não fornece país ou bio no contrato público de descoberta validado; lives sem evidência permanecem fora do ranking Brasil. Isso é uma limitação real, não cobertura brasileira completa.

O rótulo **BR · autodeclarado** não significa residência ou nacionalidade verificada independentemente. País desconhecido e país diferente de BR são contabilizados separadamente na cobertura. Nenhuma lista fixa de streamers é usada para descobrir lives. Twitch/Kick ainda precisam de credenciais de aplicativo; seu estado no painel deve ser consultado antes de considerar a fonte ativa.

Referências: https://developers.google.com/youtube/data/reference/rest/v3/channels, https://dev.twitch.tv/docs/api/reference/streams, https://dev.twitch.tv/docs/api/reference/users, https://api.kick.com/swagger/doc.json.

Aplicativo em português brasileiro para descobrir lives públicas e explorar recomendações editoriais por trecho. Node.js 22 ou superior; sem instalação de pacotes.

## Abrir

Na pasta deste arquivo:

```powershell
node server.js
```

Abra http://127.0.0.1:4173. Também pode usar `npm start` se npm estiver disponível. O servidor escuta apenas no computador local. Para encerrar, Ctrl+C no terminal.

## O que funciona

- Radar com busca, filtros por fonte e idioma, ordenação por audiência ou crescimento.
- Detalhe da transmissão, histórico observado, favoritos locais e oportunidades específicas por clipe.
- Recomendações editoriais de rede, motivo, confiança, gancho e produto por trecho.
- Registro manual de posts, visualizações, cliques e conversões próprios, persistido no navegador, com exportação JSON.
- Carregamento, erro, fonte indisponível, credenciais ausentes e resultados vazios.
- Adaptadores reais de Twitch e YouTube no servidor; coleta manual com cache de 60 segundos e histórico em `data/observations.json`.

O modo inicial local é DEMONSTRAÇÃO. Na instalação hospedada, o primeiro acesso usa fontes reais. Todos os criadores, lives, horários, métricas e eventos desse modo são fictícios, inclusive a série temporal. A arte de capa é ilustrativa. Não há vídeo de demonstração. Os produtos nomeados são exemplos editoriais; ofertas, preço, comissão e estoque não foram consultados.

## Conectar fontes

Copie `.env.example` para `.env`, forneça as credenciais do seu aplicativo em um editor local. O servidor relê `.env` automaticamente; não é necessário reiniciar ao trocar credenciais. Em Integrações, clique em “Verificar configuração” e selecione “Fontes públicas reais”. Segredos nunca são enviados ao navegador. Não compartilhe `.env`.

- Twitch: `TWITCH_CLIENT_ID` e `TWITCH_CLIENT_SECRET`. Client credentials OAuth, busca da categoria exata Grand Theft Auto VI e até 3 páginas de 100 lives. Nenhuma lista fixa de streamers. Categoria inexistente gera estado vazio.
- YouTube: `YOUTUBE_API_KEY`, com YouTube Data API habilitada. Uma página de até 50 lives por nomes do jogo; consulta videos.list para audiência simultânea quando pública. Idioma pode estar ausente. Busca textual pode encontrar conteúdo que não é gameplay: revisão humana necessária. Não coleta páginas adicionais. Verifique a cota atual no console; as fontes oficiais consultadas descrevem bucket de Search Queries separado.
- Kick: `KICK_CLIENT_ID` e `KICK_CLIENT_SECRET`. OAuth client credentials no servidor; descoberta por categorias exatas GTA VI / GTA 6 na API pública v2. Até 5 páginas de 100 lives com cursor. A API ordena da mais antiga à mais nova; o ranking por audiência do radar cobre apenas o conjunto coletado. Não utiliza os endpoints v1 depreciados nem APIs privadas.

Sem credenciais, o modo real exibe fontes não conectadas e nenhum resultado; não substitui por fixtures silenciosamente. Falhas de autenticação e cota aparecem por fonte, sem expor tokens.

### Onboarding e teste separado

Em Integrações, cada plataforma tem um link oficial de acesso, instruções para cadastrar o aplicativo e um botão **Testar conexão**. Salve as credenciais apenas no `.env` local. Os botões usam essas credenciais no servidor e não solicitam valores no navegador. Você pode ativar uma fonte por vez; não precisa configurar as três para começar.

O teste de Twitch/Kick obtém um token de aplicativo e consulta a categoria com requisições públicas mínimas. O do YouTube consulta `videoCategories.list`, sem usar `search.list`. Uma resposta válida confirma acesso à consulta de teste; não confirma existência de lives GTA VI nem a cota disponível para outras consultas. Resultados de teste são separados por plataforma, com horário e cache de 60 segundos; trocar credenciais invalida o cache. Nenhum token ou corpo de erro externo é devolvido ao navegador. O endpoint aceita somente POST originado pelo painel em `127.0.0.1`.

Para começar pelo YouTube: abra o link oficial no painel, habilite YouTube Data API v3 no seu projeto Google Cloud, obtenha uma chave restrita a essa API e salve-a em `YOUTUBE_API_KEY`. Depois clique em **Testar conexão YouTube**, selecione **Fontes públicas reais** e atualize o radar. Não envie a chave por chat.

## Limites da versão

Ainda não é um SaaS multiusuário: não há login, sincronização, cobrança ou compartilhamento entre amigos. Salvos e resultados pertencem ao navegador; métricas públicas observadas pertencem ao servidor local. Conectar contas, autenticação e armazenamento compartilhado são etapas posteriores.

Não há captura, transcrição, edição, download ou republicação automática. Não há detector de cenas reais nem importação de trechos. As recomendações por clipe são fixtures demonstrativas. Em modo real, a lista de oportunidades fica vazia. A reutilização de conteúdo exige autorização do titular.

Não há catálogo de afiliados, link de compra, carrinho TikTok Shop ou publicação conectados. É preciso validar país, elegibilidade e produto. Resultados não treinam um modelo nesta versão; são registros manuais para análises futuras. Audiência simultânea não mede retenção. Não existe score factual de viralização.

Crescimento é a variação relativa desde a primeira observação disponível do mesmo ID de transmissão; não desde seu início. Até 24 amostras são mantidas por live, com intervalos irregulares. Limites, paginação e indexação impedem promessa de cobertura integral.

## Verificação

```powershell
node --test
node build.js
```

O build verifica sintaxe e gera `dist/` com os arquivos de execução. Também disponíveis `npm test` e `npm run build`. Testes cobrem descoberta sem allowlist, paginação Twitch e Kick v2, limites de cobertura, audiência ausente, configuração sem vazamento de segredos e cálculo de crescimento. Conexões reais não foram exercitadas sem credenciais.

## Referências oficiais consultadas em 12/11/2026

- https://dev.twitch.tv/docs/api/reference/ — Get Streams / Get Games.
- https://developers.google.com/youtube/data/reference/rest/v3/search/list — live search, palavras-chave, limites e cota.
- https://developers.google.com/youtube/data/v3/docs/videos — liveStreamingDetails.
- https://api.kick.com/swagger/doc.json — contrato validado: OAuth, categories v2, livestreams v2, paginação, usuário e canal.

## Publicação do protótipo pessoal — 12/11/2026

- Site: https://gta6-vice-radar.vercel.app
- Repositório privado: https://github.com/thesukinho291/vice-radar
- Backend Supabase: projeto vice-radar (dxnozgqaiyoqagmjrgra), Edge Function radar e tabela radar_runtime.
- Vercel conectada à branch main do GitHub. Chaves não são enviadas no repositório nem no build da Vercel.
- A chave YouTube está no servidor local e nos segredos do Supabase, restrita à YouTube Data API v3. Twitch e Kick aguardam credenciais.
- No backend hospedado, a janela entre coletas é de 30 minutos, com bloqueio compartilhado no banco para reduzir consumo de cota. Não há cron, vídeo, IA paga ou coleta em segundo plano. O primeiro acesso após a janela pode disparar uma coleta.
- Se uma coleta falhar, o radar mostra erro por fonte, sem substituir dados por exemplos. A cache guarda no máximo 24 valores por live ainda presente no conjunto; não é histórico completo de transmissões encerradas.
- Operações de configurar/testar segredos estão disponíveis apenas localmente para administradores. A instalação pública não fornece esse endpoint administrativo. Salvos e resultados continuam no navegador, sem sincronização entre amigos.
- RLS habilitada; anon e authenticated não têm SELECT/UPDATE na tabela do cache. Apenas a função com credencial de servidor lê/escreve. O endpoint público retorna só metadados e estado das fontes.
- A conta Vercel está no plano Hobby: publicação autorizada somente como protótipo de testes pessoais, sem operação comercial. Monetização requer hospedagem/plano compatível. Não foi contratado upgrade, domínio, cobrança ou serviço pago.

Validação: 18 testes locais, build, endpoint real do Supabase com 50 resultados YouTube no conjunto observado e HTTP 200 no site e no proxy /api/config. A quantidade de resultados pode mudar em futuras coletas.

