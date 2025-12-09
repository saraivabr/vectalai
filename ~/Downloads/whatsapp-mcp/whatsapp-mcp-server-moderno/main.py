from typing import List, Dict, Any, Optional
import asyncio
import json
import logging
import sys
import os
from mcp.server.fastmcp import FastMCP

# Adiciona o diretório atual ao path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import whatsapp_web_proxy
from whatsapp_web_proxy import (
    search_contacts_mcp,
    list_chats_mcp,
    send_message_mcp
)

# Configuração de logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastMCP server
mcp = FastMCP("whatsapp-moderno")

@mcp.tool()
async def search_contacts(query: str) -> List[Dict[str, Any]]:
    """Search WhatsApp contacts by name or phone number.
    
    Args:
        query: Search term to match against contact names or phone numbers
    """
    try:
        contacts = await search_contacts_mcp(query)
        return contacts
    except Exception as e:
        logger.error(f"Error searching contacts: {e}")
        return []

@mcp.tool()
async def list_chats(
    query: Optional[str] = None,
    limit: int = 20,
    page: int = 0
) -> List[Dict[str, Any]]:
    """Get WhatsApp chats matching specified criteria.
    
    Args:
        query: Optional search term to filter chats by name
        limit: Maximum number of chats to return (default 20)
        page: Page number for pagination (default 0)
    """
    try:
        chats = await list_chats_mcp()
        # Aplica filtros e paginação
        if query:
            chats = [chat for chat in chats if query.lower() in chat['name'].lower()]
        
        # Aplica paginação
        start_idx = page * limit
        end_idx = start_idx + limit
        return chats[start_idx:end_idx]
    except Exception as e:
        logger.error(f"Error listing chats: {e}")
        return []

@mcp.tool()
async def send_message(
    recipient: str,
    message: str
) -> Dict[str, Any]:
    """Send a WhatsApp message to a person or group.
    
    Args:
        recipient: The recipient - either a contact name or phone number
        message: The message text to send
    
    Returns:
        A dictionary containing success status and a status message
    """
    try:
        result = await send_message_mcp(recipient, message)
        return result
    except Exception as e:
        logger.error(f"Error sending message: {e}")
        return {
            "success": False,
            "message": f"Error sending message: {str(e)}"
        }

@mcp.tool()
async def get_server_status() -> Dict[str, Any]:
    """Get the status of the WhatsApp Web proxy server.
    
    Returns:
        A dictionary containing server status information
    """
    try:
        # Verifica se o proxy está inicializado
        from whatsapp_web_proxy import whatsapp_proxy
        status = {
            "server_running": whatsapp_proxy is not None,
            "authenticated": whatsapp_proxy.is_authenticated if whatsapp_proxy else False,
            "browser_running": whatsapp_proxy.browser is not None if whatsapp_proxy else False
        }
        return status
    except Exception as e:
        logger.error(f"Error getting server status: {e}")
        return {
            "server_running": False,
            "authenticated": False,
            "browser_running": False,
            "error": str(e)
        }

if __name__ == "__main__":
    # Importa o proxy aqui para evitar importação circular
    from whatsapp_web_proxy import start_proxy, stop_proxy
    
    # Função para iniciar o servidor MCP
    async def run_server():
        logger.info("Starting WhatsApp MCP Server...")
        await start_proxy()
        
        # Inicia o servidor MCP
        await mcp.run(transport='stdio')
        
        # Quando o servidor parar, para o proxy
        await stop_proxy()
        logger.info("WhatsApp MCP Server stopped")
    
    # Executa o servidor
    asyncio.run(run_server())
