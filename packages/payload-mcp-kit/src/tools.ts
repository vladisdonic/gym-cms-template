import type { MCPPluginConfig } from '@payloadcms/plugin-mcp'

export type McpTool = NonNullable<NonNullable<MCPPluginConfig['mcp']>['tools']>[number]

export type ToolResult = { content: Array<{ type: 'text'; text: string }>; isError?: boolean }

export const reply = (text: string): ToolResult => ({ content: [{ type: 'text', text }] })

/**
 * Chyba pre AI: krátky popis a čo s tým urobiť. `isError` (MCP CallToolResult) — klient inak
 * berie odpoveď ako úspech a AI môže hlásiť zmenu, ktorá sa nestala.
 */
export const failure = (text: string): ToolResult => ({ ...reply(`Chyba: ${text}`), isError: true })

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)
