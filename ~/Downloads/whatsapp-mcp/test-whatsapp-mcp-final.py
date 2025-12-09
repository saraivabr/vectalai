#!/usr/bin/env python3
"""
Script de teste final para demonstrar as capacidades do WhatsApp MCP Server
"""

import asyncio
import json
import logging
import sys
import os

# Adiciona o diretório atual ao path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from whatsapp_web_proxy import WhatsAppWebProxy

# Configuração de logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def test_server():
    """Testa as funcionalidades do servidor MCP"""
    print("=== Teste do WhatsApp MCP Server ===\n")
    
    try:
        # Inicia o proxy
        proxy = WhatsAppWebProxy()
        await proxy.start()
        
        # Espera autenticação
        print("Aguardando autenticação...")
        for i in range(30):  # 30 segundos
            if await proxy.check_authentication():
                break
            await asyncio.sleep(1)
            
        if not proxy.is_authenticated:
            print("❌ Não foi possível autenticar. Escaneie o QR code no navegador aberto.")
            print("Para autenticar:")
            print("1. Abra o WhatsApp no seu celular")
            print("2. Vá em Configurações > Dispositivos conectados")
            print("3. Conecte um novo dispositivo")
            print("4. Escaneie o QR code que aparece no navegador")
            return
            
        print("✅ Autenticado com sucesso!")
        
        # Testa busca de contatos
        print("\n=== Testando busca de contatos ===")
        contacts = await proxy.search_contacts("João")
        print(f"Contatos encontrados: {len(contacts)}")
        for contact in contacts:
            print(f"  - {contact['name']} ({contact['phone']})")
        
        # Testa listagem de chats
        print("\n=== Testando listagem de chats ===")
        chats = await proxy.list_chats()
        print(f"Chats encontrados: {len(chats)}")
        for chat in chats:
            print(f"  - {chat['name']}: {chat['last_message']}")
        
        # Testa envio de mensagem
        print("\n=== Testando envio de mensagem ===")
        # Usa um contato de teste
        if contacts:
            recipient = contacts[0]['name']
            message = "Olá! Esta é uma mensagem de teste do MCP Server."
            result = await proxy.send_message(recipient, message)
            print(f"Resultado do envio: {result['message']}")
        else:
            print("Nenhum contato encontrado para teste de envio")
        
        # Testa status do servidor
        print("\n=== Status do servidor ===")
        status = {
            "server_running": True,
            "authenticated": proxy.is_authenticated,
            "browser_running": proxy.browser is not None
        }
        print(f"Status: {status}")
        
    except Exception as e:
        print(f"❌ Erro no teste: {e}")
    finally:
        if 'proxy' in locals():
            await proxy.close()
        print("\n=== Fim dos Testes ===")

if __name__ == "__main__":
    asyncio.run(test_server())
