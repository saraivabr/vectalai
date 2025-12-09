#!/usr/bin/env python3
"""
WhatsApp Web Proxy - Uma alternativa moderna para o WhatsApp MCP Server
Usa Playwright para automação do WhatsApp Web com melhor estabilidade
"""

import asyncio
import json
import logging
import os
import time
from datetime import datetime
from typing import Dict, List, Any, Optional
from playwright.async_api import async_playwright

# Configuração de logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class WhatsAppWebProxy:
    def __init__(self):
        self.browser = None
        self.page = None
        self.is_authenticated = False
        self.last_check = 0
        
    async def start(self):
        """Inicia o navegador e abre o WhatsApp Web"""
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(
            headless=False,  # Mudar para True em produção
            args=[
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu'
            ]
        )
        
        self.page = await self.browser.new_page()
        await self.page.set_viewport_size({"width": 1200, "height": 800})
        
        # Abre o WhatsApp Web
        await self.page.goto("https://web.whatsapp.com")
        
        # Espera o carregamento
        await self.page.wait_for_selector("div[data-testid='search']", timeout=30000)
        
        logger.info("WhatsApp Web aberto com sucesso!")
        return True
        
    async def check_authentication(self):
        """Verifica se está autenticado"""
        try:
            # Verifica se o QR code está presente
            qr_code = await self.page.query_selector("canvas[aria-label='QR code']")
            if qr_code:
                if not self.is_authenticated:
                    logger.warning("QR code detectado. Por favor, escaneie com o WhatsApp.")
                self.is_authenticated = False
                return False
            
            # Verifica se está na tela principal
            main_chat = await self.page.query_selector("div[data-testid='chat-list']")
            if main_chat:
                if not self.is_authenticated:
                    logger.info("Autenticado com sucesso!")
                self.is_authenticated = True
                return True
                
        except Exception as e:
            logger.error(f"Erro ao verificar autenticação: {e}")
            
        return False
        
    async def search_contacts(self, query: str) -> List[Dict[str, Any]]:
        """Busca contatos"""
        if not await self.check_authentication():
            return []
            
        try:
            # Clica no campo de busca
            await self.page.click("div[data-testid='search']")
            
            # Digita o termo de busca
            await self.page.fill("div[data-testid='search'] input", query)
            
            # Espera os resultados
            await self.page.wait_for_selector("div[data-testid='contact-list'] div[data-testid='cell']", timeout=10000)
            
            # Pega os resultados
            contacts = []
            contact_elements = await self.page.query_selector_all("div[data-testid='contact-list'] div[data-testid='cell']")
            
            for element in contact_elements[:5]:  # Limita a 5 resultados
                try:
                    name = await element.query_selector("span[dir='auto']")
                    name_text = await name.inner_text() if name else ""
                    
                    phone = await element.query_selector("span[dir='auto']")
                    phone_text = await phone.inner_text() if phone else ""
                    
                    contacts.append({
                        "name": name_text,
                        "phone": phone_text,
                        "jid": ""
                    })
                except Exception as e:
                    logger.error(f"Erro ao processar contato: {e}")
                    
            # Limpa a busca
            await self.page.click("div[data-testid='search']")
            await self.page.fill("div[data-testid='search'] input", "")
            
            return contacts
            
        except Exception as e:
            logger.error(f"Erro ao buscar contatos: {e}")
            return []
            
    async def list_chats(self) -> List[Dict[str, Any]]:
        """Lista os chats"""
        if not await self.check_authentication():
            return []
            
        try:
            # Espera a lista de chats carregar
            await self.page.wait_for_selector("div[data-testid='chat-list']", timeout=10000)
            
            chats = []
            chat_elements = await self.page.query_selector_all("div[data-testid='chat-list'] div[data-testid='cell']")
            
            for element in chat_elements[:10]:  # Limita a 10 resultados
                try:
                    # Pega nome e última mensagem
                    name_element = await element.query_selector("span[dir='auto']")
                    name = await name_element.inner_text() if name_element else ""
                    
                    message_element = await element.query_selector("div[dir='auto'] span[dir='auto']")
                    message = await message_element.inner_text() if message_element else ""
                    
                    # Pega timestamp
                    time_element = await element.query_selector("span[dir='auto']")
                    time_text = await time_element.inner_text() if time_element else ""
                    
                    chats.append({
                        "name": name,
                        "last_message": message,
                        "timestamp": time_text,
                        "unread_count": 0
                    })
                except Exception as e:
                    logger.error(f"Erro ao processar chat: {e}")
                    
            return chats
            
        except Exception as e:
            logger.error(f"Erro ao listar chats: {e}")
            return []
            
    async def send_message(self, contact_name: str, message: str) -> Dict[str, Any]:
        """Envia mensagem para um contato"""
        if not await self.check_authentication():
            return {"success": False, "message": "Não autenticado"}
            
        try:
            # Clica no campo de busca
            await self.page.click("div[data-testid='search']")
            
            # Digita o nome do contato
            await self.page.fill("div[data-testid='search'] input", contact_name)
            
            # Espera o contato aparecer
            await self.page.wait_for_selector("div[data-testid='contact-list'] div[data-testid='cell']", timeout=10000)
            
            # Clica no contato
            await self.page.click("div[data-testid='contact-list'] div[data-testid='cell']")
            
            # Espera o campo de mensagem aparecer
            await self.page.wait_for_selector("div[data-testid='scrollable-area'] div[contenteditable='true']", timeout=10000)
            
            # Digita e envia a mensagem
            message_field = await self.page.query_selector("div[data-testid='scrollable-area'] div[contenteditable='true']")
            await message_field.fill(message)
            
            # Envia (Enter)
            await message_field.press("Enter")
            
            # Espera o envio
            await asyncio.sleep(2)
            
            logger.info(f"Mensagem enviada para {contact_name}: {message}")
            return {"success": True, "message": "Mensagem enviada com sucesso"}
            
        except Exception as e:
            logger.error(f"Erro ao enviar mensagem: {e}")
            return {"success": False, "message": f"Erro: {str(e)}"}
            
    async def close(self):
        """Fecha o navegador"""
        if self.browser:
            await self.browser.close()
            await self.playwright.stop()

# Instância global do proxy
whatsapp_proxy = None

async def start_proxy():
    """Inicia o proxy do WhatsApp"""
    global whatsapp_proxy
    whatsapp_proxy = WhatsAppWebProxy()
    await whatsapp_proxy.start()

async def stop_proxy():
    """Para o proxy do WhatsApp"""
    global whatsapp_proxy
    if whatsapp_proxy:
        await whatsapp_proxy.close()

# Funções de compatibilidade com o MCP Server
async def search_contacts_mcp(query: str) -> List[Dict[str, Any]]:
    """Função MCP para buscar contatos"""
    if not whatsapp_proxy:
        await start_proxy()
    return await whatsapp_proxy.search_contacts(query)

async def list_chats_mcp() -> List[Dict[str, Any]]:
    """Função MCP para listar chats"""
    if not whatsapp_proxy:
        await start_proxy()
    return await whatsapp_proxy.list_chats()

async def send_message_mcp(recipient: str, message: str) -> Dict[str, Any]:
    """Função MCP para enviar mensagem"""
    if not whatsapp_proxy:
        await start_proxy()
    return await whatsapp_proxy.send_message(recipient, message)

# Testes
async def test_proxy():
    """Testa o proxy do WhatsApp"""
    print("=== Teste do WhatsApp Web Proxy ===")
    
    try:
        # Inicia o proxy
        await start_proxy()
        
        # Espera autenticação
        print("Aguardando autenticação...")
        for i in range(30):  # 30 segundos
            if await whatsapp_proxy.check_authentication():
                break
            await asyncio.sleep(1)
            
        if not whatsapp_proxy.is_authenticated:
            print("Não foi possível autenticar. Escaneie o QR code no navegador aberto.")
            return
            
        # Testa busca de contatos
        print("\nTestando busca de contatos...")
        contacts = await search_contacts_mcp("João")
        print(f"Contatos encontrados: {contacts}")
        
        # Testa listagem de chats
        print("\nTestando listagem de chats...")
        chats = await list_chats_mcp()
        print(f"Chats encontrados: {chats}")
        
        # Testa envio de mensagem
        print("\nTestando envio de mensagem...")
        result = await send_message_mcp("João Silva", "Olá! Esta é uma mensagem de teste.")
        print(f"Resultado do envio: {result}")
        
    except Exception as e:
        print(f"Erro no teste: {e}")
    finally:
        await stop_proxy()

if __name__ == "__main__":
    # Executa testes
    asyncio.run(test_proxy())
