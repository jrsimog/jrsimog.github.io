import { SiElixir, SiModelcontextprotocol, SiRust } from "react-icons/si";

export const posts = [
  {
    slug: "/blog/pactox-mcp-contract-auditor",
    Icon: SiRust,
    tag: "Rust",
    type: "articulo",
    title: "Pactox: cómo auditar tu contrato MCP en CI antes de publicar",
    title_en: "Pactox: audit your MCP contract in CI before you ship",
    description:
      "Arquitectura en Rust 2024, 17 reglas deterministas, SARIF 2.1.0 y evidencia real sobre 47 herramientas.",
    description_en:
      "Rust 2024 architecture, 17 deterministic rules, SARIF 2.1.0 and live CI proof over 47 tools.",
    date: "Dic 2026",
    wordCount: 980,
  },
  {
    slug: "/blog/model-context-protocol-mcp",
    Icon: SiModelcontextprotocol,
    tag: "MCP",
    type: "articulo",
    title: "Model Context Protocol (MCP): estructura, ciclo de vida y aplicaciones",
    title_en: "Model Context Protocol (MCP): structure, lifecycle and applications",
    description:
      "Qué es MCP, cómo se comunican Host, Client y Server por JSON-RPC 2.0, sus 4 fases y casos reales.",
    description_en:
      "What MCP is, how Host, Client and Server talk over JSON-RPC 2.0, its 4 phases and real use cases.",
    date: "Dic 2026",
    wordCount: 1120,
  },
  {
    slug: "/blog/elixir-hello-world",
    Icon: SiElixir,
    tag: "Elixir",
    type: "playground",
    title: "Hola Mundo en Elixir",
    title_en: "Hello World in Elixir",
    description:
      "Cómo Elixir muestra texto en pantalla, paso a paso interactivo.",
    description_en:
      "How Elixir prints text to the screen, interactive step by step.",
    date: "Jun 2026",
    wordCount: 448,
  },
];
