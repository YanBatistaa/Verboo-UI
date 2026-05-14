# verboo-ui

Interface web estilo ChatGPT para o [Verboo Code](https://github.com/verbeux-ai/code).

## Arquitetura

```
Browser :5173  ←── WebSocket ───→  Bridge :3001  ←── node-pty ───→  verboo
```

A bridge cria um PTY real para o processo `verboo`, igual a um terminal normal.
Tudo que apareceria no terminal aparece na UI, e o que você digita vai direto pro processo.

## Setup

```bash
# 1. Instalar dependências
npm install

# 2. Variáveis de ambiente
cp .env.example .env

# 3. Rodar tudo (UI + bridge)
npm run dev
```

Acesse http://localhost:5173

## Variáveis .env

| Variável       | Padrão                | Descrição                            |
|----------------|-----------------------|--------------------------------------|
| `WS_PORT`      | `3001`                | Porta do servidor WebSocket          |
| `CLI_CMD`      | `verboo`              | Comando da CLI                       |
| `CLI_ARGS`     | *(vazio)*             | Argumentos extras                    |
| `CLI_CWD`      | `~`                   | Diretório de trabalho inicial        |
| `VITE_WS_URL`  | `ws://localhost:3001` | URL WebSocket para o frontend        |

## Atalhos de teclado

| Tecla          | Ação                      |
|----------------|---------------------------|
| `Enter`        | Enviar mensagem           |
| `Shift+Enter`  | Nova linha no input       |
| `↑ / ↓`        | Navegar histórico         |
| `Ctrl+C`       | Interromper processo      |
| `Ctrl+D`       | EOF / fechar input        |
| `Ctrl+L`       | Limpar terminal           |
