# Code Snippets Públicos do EvoPG

Esta pasta reúne trechos isolados do EvoPG preparados para avaliação técnica pública.

## Objetivo

Mostrar padrão de código, organização e raciocínio técnico sem expor:

- credenciais
- regra de negócio completa
- schema integral
- fluxos críticos de cobrança, fiscal ou operação

## Arquivos Disponíveis

- `supabase-access-gateway.js`
  Adaptação pública do bootstrap de acesso ao Supabase com cache local e fallback entre RPC e Edge Function.

- `cep-autofill-controller.js`
  Exemplo de automação de formulário com ViaCEP, incluindo sanitização, estados de carregamento e preenchimento seguro dos campos.

- `select-glass.js`
  Componente em JavaScript puro que transforma `select` nativo em controle premium reutilizável.

- `select-glass.css`
  Estilo do componente premium com tokens visuais e suporte a tema claro/escuro.

## Critério de Curadoria

Estes arquivos foram escolhidos porque mostram bem a qualidade técnica do projeto sem abrir o coração do produto. Em geral, vale publicar:

- serviços de integração com APIs externas
- componentes de UI autorais
- utilitários bem encapsulados
- automações de formulário

Em geral, não vale publicar:

- módulos completos de pedidos, financeiro ou fiscal
- arquivos com segredos, endpoints internos ou contratos sensíveis
- regras de precificação, conciliação ou aprovação
- edge functions completas com lógica operacional

## Observação

Os snippets abaixo são derivados do código real, mas foram simplificados e higienizados para exposição pública.
