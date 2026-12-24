// Muestra la configuración lista para pegar. No cambia nada en la computadora.
import { fileURLToPath } from 'node:url';
const servidor = fileURLToPath(new URL('../mcp/servidor.mjs', import.meta.url));
console.log('Pega esto en la configuración MCP de tu programa de IA (guía: docs/conectar-ia.md):\n');
console.log(JSON.stringify({ mcpServers: { carefromzero: { command: process.execPath, args: [servidor] } } }, null, 2));
