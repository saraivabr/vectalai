#!/usr/bin/env python3
"""
Script de teste básico para demonstrar as capacidades do WhatsApp MCP Server
"""

import json
import sys
import os

# Simulação das funções do WhatsApp MCP
def mock_search_contacts(query):
    """Simula a busca de contatos"""
    return [
        {"name": "João Silva", "phone": "+5511999999999", "jid": "5511999999999@s.whatsapp.net"},
        {"name": "Maria Santos", "phone": "+5511888888888", "jid": "5511888888888@s.whatsapp.net"}
    ]

def mock_list_messages(query=None, limit=20):
    """Simula a listagem de mensagens"""
    return [
        {
            "id": "msg1",
            "chat_jid": "5511999999999@s.whatsapp.net",
            "sender": "5511999999999@s.whatsapp.net",
            "text": "Olá, tudo bem?",
            "timestamp": "2025-01-01T10:00:00Z",
            "type": "text"
        },
        {
            "id": "msg2",
            "chat_jid": "5511999999999@s.whatsapp.net",
            "sender": "me@s.whatsapp.net",
            "text": "Sim, tudo bem! Obrigado por perguntar.",
            "timestamp": "2025-01-01T10:05:00Z",
            "type": "text"
        }
    ]

def mock_list_chats(query=None, limit=20):
    """Simula a listagem de chats"""
    return [
        {
            "jid": "5511999999999@s.whatsapp.net",
            "name": "João Silva",
            "last_message": "Olá, tudo bem?",
            "last_timestamp": "2025-01-01T10:00:00Z",
            "unread_count": 0
        },
        {
            "jid": "5511888888888@s.whatsapp.net",
            "name": "Maria Santos",
            "last_message": "Vamos nos encontrar amanhã?",
            "last_timestamp": "2025-01-01T09:30:00Z",
            "unread_count": 2
        }
    ]

def mock_send_message(recipient, message):
    """Simula o envio de mensagem"""
    return {
        "success": True,
        "message": "Mensagem enviada com sucesso",
        "message_id": "msg_sent_123"
    }

def mock_send_file(recipient, media_path):
    """Simula o envio de arquivo"""
    return {
        "success": True,
        "message": "Arquivo enviado com sucesso",
        "message_id": "file_sent_456"
    }

# Funções que seriam expostas pelo MCP Server
def test_search_contacts():
    """Testa a busca de contatos"""
    query = "João"
    contacts = mock_search_contacts(query)
    print(f"Contatos encontrados para '{query}':")
    for contact in contacts:
        print(f"  - {contact['name']} ({contact['phone']})")
    return contacts

def test_list_messages():
    """Testa a listagem de mensagens"""
    messages = mock_list_messages()
    print("\nÚltimas mensagens:")
    for msg in messages:
        print(f"  [{msg['timestamp']}] {msg['sender']}: {msg['text']}")
    return messages

def test_list_chats():
    """Testa a listagem de chats"""
    chats = mock_list_chats()
    print("\nChats disponíveis:")
    for chat in chats:
        print(f"  - {chat['name']} ({chat['jid']})")
        print(f"    Última mensagem: {chat['last_message']}")
        print(f"    Não lidas: {chat['unread_count']}")
    return chats

def test_send_message():
    """Testa o envio de mensagem"""
    recipient = "5511999999999"
    message = "Olá, esta é uma mensagem de teste!"
    result = mock_send_message(recipient, message)
    print(f"\nEnvio de mensagem:")
    print(f"  Destinatário: {recipient}")
    print(f"  Mensagem: {message}")
    print(f"  Resultado: {result['message']}")
    return result

def test_send_file():
    """Testa o envio de arquivo"""
    recipient = "5511999999999"
    media_path = "/path/to/image.jpg"
    result = mock_send_file(recipient, media_path)
    print(f"\nEnvio de arquivo:")
    print(f"  Destinatário: {recipient}")
    print(f"  Arquivo: {media_path}")
    print(f"  Resultado: {result['message']}")
    return result

def main():
    """Função principal para executar os testes"""
    print("=== Teste de Capacidades do WhatsApp MCP Server ===\n")
    
    # Executa testes
    test_search_contacts()
    test_list_messages()
    test_list_chats()
    test_send_message()
    test_send_file()
    
    print("\n=== Fim dos Testes ===")
    print("\nNota: Este é um ambiente de teste simulado.")
    print("Para usar o WhatsApp MCP Server real:")
    print("1. Inicie a ponte Go: cd whatsapp-bridge && go run main.go")
    print("2. Escaneie o QR code com o WhatsApp do seu celular")
    print("3. Use as ferramentas do MCP Server através da sua aplicação Claude")

if __name__ == "__main__":
    main()
