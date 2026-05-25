// scripts/confluence-sync.mjs
//
// Confluence sync is performed by a Claude Code session with the Atlassian MCP wired up.
// To re-sync the Dindix PJ Product Specs page:
//
//   1. Use mcp__claude_ai_Atlassian_Rovo__getConfluencePage with:
//      { cloudId: 'lafinteca.atlassian.net', pageId: '631635969', contentFormat: 'markdown' }
//   2. The response body is an ADF tree (despite asking for markdown). Walk the tree:
//        - heading nodes → new section { heading, level }
//        - paragraph nodes → flat text appended to current section content
//        - bulletList / orderedList → '• ' / '1. ' prefixed lines
//        - table → 'TABLE:\n<row1>\n<row2>...'
//   3. Write data/confluence-product-specs.json with the schema in
//      docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md §9
//
// This script is intentionally a no-op stub at runtime — the actual sync is Claude-driven
// because the MCP credentials aren't easily portable into a CI/Worker context.

console.log('Confluence sync is Claude-driven (Atlassian MCP). See header for steps.');
console.log('Last synced data is at: data/confluence-product-specs.json');
process.exit(0);
