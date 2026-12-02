/** MCP beží len pri `MCP_ENABLED=true` — nový web ho omylom nezapne (spec 7). */
export const isMcpEnabled = (): boolean => process.env.MCP_ENABLED === 'true'
