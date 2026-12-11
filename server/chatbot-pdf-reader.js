import { readFile } from "node:fs/promises";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { PDFParse } from "pdf-parse";

const document = new URL("../LMSPrd.pdf", import.meta.url);
const server = new McpServer({
  name: "learnbolt-pdf-reader",
  version: "1.0.0",
});

server.registerTool(
  "read_lms_prd",
  { description: "Read LMSPrd.pdf with its original page numbers." },
  async () => {
    const parser = new PDFParse({ data: await readFile(document) });
    try {
      const { pages } = await parser.getText();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              pages.map(({ num, text }) => ({ page: num, text })),
            ),
          },
        ],
      };
    } finally {
      await parser.destroy();
    }
  },
);

await server.connect(new StdioServerTransport());
