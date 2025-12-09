#!/bin/bash

# Script para iniciar o WhatsApp MCP Server como serviço
# Este script inicia o servidor em background e mantém ele rodando

# Caminho para o diretório do servidor
SERVER_DIR="/Users/saraiva/Downloads/vectalai-master/~/Downloads/whatsapp-mcp/whatsapp-mcp-server-moderno"
LOG_FILE="/Users/saraiva/Downloads/vectalai-master/~/Downloads/whatsapp-mcp/whatsapp-mcp-service.log"
PID_FILE="/Users/saraiva/Downloads/vectalai-master/~/Downloads/whatsapp-mcp/whatsapp-mcp-service.pid"

# Função para iniciar o serviço
start_service() {
    echo "Iniciando WhatsApp MCP Server..."
    
    # Verifica se já está rodando
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p $PID > /dev/null 2>&1; then
            echo "Serviço já está rodando com PID $PID"
            return 1
        else
            rm -f "$PID_FILE"
        fi
    fi
    
    # Navega para o diretório do servidor
    cd "$SERVER_DIR"
    
    # Inicia o serviço em background
    nohup /Users/saraiva/.local/bin/uv run main.py > "$LOG_FILE" 2>&1 &
    PID=$!
    
    # Salva o PID
    echo $PID > "$PID_FILE"
    
    echo "Serviço iniciado com PID $PID"
    echo "Logs disponíveis em: $LOG_FILE"
    
    # Espera um pouco e verifica se o serviço está rodando
    sleep 5
    if ps -p $PID > /dev/null 2>&1; then
        echo "✅ WhatsApp MCP Server está rodando!"
        return 0
    else
        echo "❌ Erro ao iniciar o serviço. Verifique os logs:"
        tail -20 "$LOG_FILE"
        return 1
    fi
}

# Função para parar o serviço
stop_service() {
    echo "Parando WhatsApp MCP Server..."
    
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p $PID > /dev/null 2>&1; then
            kill $PID
            echo "Serviço parado (PID: $PID)"
        else
            echo "Serviço não está rodando"
        fi
        rm -f "$PID_FILE"
    else
        echo "Arquivo PID não encontrado. Serviço pode não estar rodando."
    fi
}

# Função para verificar o status
status_service() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p $PID > /dev/null 2>&1; then
            echo "WhatsApp MCP Server está rodando com PID $PID"
            echo "Logs disponíveis em: $LOG_FILE"
            return 0
        else
            echo "WhatsApp MCP Server não está rodando (PID file exists but process not found)"
            rm -f "$PID_FILE"
            return 1
        fi
    else
        echo "WhatsApp MCP Server não está rodando"
        return 1
    fi
}

# Função para mostrar logs
show_logs() {
    if [ -f "$LOG_FILE" ]; then
        echo "=== Últimos logs do WhatsApp MCP Server ==="
        tail -50 "$LOG_FILE"
    else
        echo "Arquivo de logs não encontrado: $LOG_FILE"
    fi
}

# Menu principal
case "$1" in
    start)
        start_service
        ;;
    stop)
        stop_service
        ;;
    restart)
        stop_service
        sleep 2
        start_service
        ;;
    status)
        status_service
        ;;
    logs)
        show_logs
        ;;
    *)
        echo "Uso: $0 {start|stop|restart|status|logs}"
        echo "  start  - Inicia o serviço"
        echo "  stop   - Para o serviço"
        echo "  restart - Reinicia o serviço"
        echo "  status - Verifica o status do serviço"
        echo "  logs   - Mostra os logs do serviço"
        exit 1
        ;;
esac
