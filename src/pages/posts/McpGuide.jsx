import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { SiModelcontextprotocol } from "react-icons/si";
import { FiArrowRight, FiShield, FiLayers, FiTerminal, FiGlobe } from "react-icons/fi";
import { posts } from "../../data/posts";
import { readingTimeFromWords } from "../../utils/readingTime";
import { useLanguage } from "../../context/LanguageContext";
import PageHeader from "../../components/PageHeader";
import SectionTitle, { GradientText } from "../../components/SectionTitle";
import ShareButtons from "../../components/ShareButtons";
import PostNav from "../../components/PostNav";

const SLUG = "/blog/model-context-protocol-mcp";
const post = posts.find((p) => p.slug === SLUG);

const lifecyclePhases = [
  {
    id: "init",
    step: "01",
    label_es: "Inicialización",
    label_en: "Initialization",
    title_es: "Negociación de versión y capacidades",
    title_en: "Version and capability negotiation",
    summary_es:
      "En la revisión con estado 2025-11-25, el Client envía initialize con la versión del protocolo y sus capacidades, y confirma con notifications/initialized antes de operar. En la revisión sin estado 2026-07-28 ese handshake se elimina: cada llamada lleva protocolVersion, clientCapabilities y clientInfo dentro de _meta, y server/discover queda como consulta opcional.",
    summary_en:
      "In the stateful 2025-11-25 spec, the Client sends initialize with its protocol version and capabilities and confirms with notifications/initialized before operating. In the stateless 2026-07-28 spec that handshake is removed: every request carries protocolVersion, clientCapabilities and clientInfo inside _meta, with optional server/discover.",
    clientPayload: `{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-11-25",
    "capabilities": { "roots": { "listChanged": true } },
    "clientInfo": { "name": "claude-code", "version": "1.0" }
  }
}`,
    serverPayload: `{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2025-11-25",
    "capabilities": {
      "tools": { "listChanged": true },
      "resources": { "subscribe": true },
      "prompts": {}
    },
    "serverInfo": { "name": "whatsapp-mcp-rs", "version": "0.4.0" }
  }
}
// 2025-11-25 -> Client confirms: notifications/initialized
// 2026-07-28 -> stateless per-request _meta (no handshake)`,
  },
  {
    id: "discovery",
    step: "02",
    label_es: "Descubrimiento",
    label_en: "Discovery",
    title_es: "Catálogo de tools, resources y prompts",
    title_en: "Tool, resource and prompt catalog",
    summary_es:
      "El Client consulta tools/list, resources/list y prompts/list con paginación por cursor. Cada descripción y cada JSON Schema viaja en el contexto del modelo en cada turno, por eso el tamaño del catálogo impacta costo y precisión desde el primer segundo.",
    summary_en:
      "The Client calls tools/list, resources/list and prompts/list with cursor pagination. Every description and JSON Schema rides inside the model context on every turn, so catalog size impacts cost and accuracy from turn one.",
    clientPayload: `{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}`,
    serverPayload: `{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "tools": [
      {
        "name": "list_messages",
        "description": "List recent messages for a chat",
        "inputSchema": {
          "type": "object",
          "properties": {
            "chat_jid": { "type": "string" },
            "limit": { "type": "integer" }
          },
          "required": ["chat_jid"]
        },
        "annotations": { "readOnlyHint": true }
      }
    ]
  }
}`,
  },
  {
    id: "operation",
    step: "03",
    label_es: "Operación",
    label_en: "Operation",
    title_es: "Invocación segura y suscripciones en vivo",
    title_en: "Safe invocation and live subscriptions",
    summary_es:
      "Durante la sesión activa, el modelo decide cuándo ejecutar tools/call, la aplicación lee contexto mediante resources/read o escucha cambios con resources/subscribe y el usuario invoca plantillas con prompts/get. Aquí aplican validaciones de permisos, rate limits y fencing contra prompt injection.",
    summary_en:
      "During active operation, the model decides when to run tools/call, the host reads context via resources/read or subscribes to updates with resources/subscribe, and users trigger templates with prompts/get. Permission gates, rate limits and prompt-injection fencing live here.",
    clientPayload: `{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "list_messages",
    "arguments": { "chat_jid": "56912345678@s.whatsapp.net", "limit": 5 }
  }
}`,
    serverPayload: `{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      { "type": "text", "text": "[5 messages returned, untrusted fenced]" }
    ],
    "isError": false
  }
}
// -> Push event: notifications/resources/updated`,
  },
  {
    id: "shutdown",
    step: "04",
    label_es: "Cierre",
    label_en: "Shutdown",
    title_es: "Terminación limpia sin procesos huérfanos",
    title_en: "Clean shutdown without orphan processes",
    summary_es:
      "En stdio el Host cierra stdin o envía SIGTERM; en Streamable HTTP finaliza la sesión con DELETE o cierre de conexión. Un servidor bien construido drena operaciones pendientes, hace flush de WAL en SQLite, libera locks de sesión y termina de una sin corromper datos.",
    summary_en:
      "Over stdio the Host closes stdin or sends SIGTERM; over Streamable HTTP it terminates the session via DELETE or socket close. A disciplined server drains in-flight work, flushes SQLite WAL, releases session locks and exits immediately without corrupting state.",
    clientPayload: `// Transport: stdio
Host closes child stdin (EOF)
// If no exit within timeout:
SIGTERM -> SIGKILL

// Transport: Streamable HTTP
DELETE /mcp HTTP/1.1
Mcp-Session-Id: 9f4c...`,
    serverPayload: `1. Stop accepting new JSON-RPC requests
2. Drain in-flight DB writes & HTTP calls
3. Checkpoint SQLite WAL & close readers
4. Release store/.session.lock
5. Exit code 0`,
  },
];

const primitives = [
  {
    key: "tools",
    name: "Tools",
    control_es: "Controladas por el modelo",
    control_en: "Model-controlled",
    accent: "text-blue-600 dark:text-blue-300 border-blue-500/25 bg-blue-500/8 dark:bg-blue-500/12",
    desc_es:
      "Acciones ejecutables con inputSchema y outputSchema en JSON Schema más metadatos ToolAnnotations como readOnlyHint o destructiveHint.",
    desc_en:
      "Executable actions defined with JSON Schema inputSchema and outputSchema plus ToolAnnotations hints such as readOnlyHint or destructiveHint.",
    ex: "tools/list · tools/call",
  },
  {
    key: "resources",
    name: "Resources",
    control_es: "Controlados por la aplicación",
    control_en: "Application-controlled",
    accent: "text-emerald-700 dark:text-emerald-300 border-emerald-500/25 bg-emerald-500/8 dark:bg-emerald-500/12",
    desc_es:
      "Fuentes de solo lectura identificadas por URI para adjuntar contexto directo sin gastar llamadas de herramienta, con soporte opcional de suscripción en tiempo real.",
    desc_en:
      "Read-only URI-addressed data sources attached directly as context without extra tool calls, with optional live subscription updates.",
    ex: "resources/list · resources/read",
  },
  {
    key: "prompts",
    name: "Prompts",
    control_es: "Controlados por el usuario",
    control_en: "User-controlled",
    accent: "text-amber-700 dark:text-amber-300 border-amber-500/25 bg-amber-500/8 dark:bg-amber-500/12",
    desc_es:
      "Plantillas reutilizables con parámetros tipados que el usuario dispara explícitamente para flujos repetitivos como resúmenes de bandeja o borradores.",
    desc_en:
      "Reusable parameterized templates invoked explicitly by the user for recurring workflows like inbox digests or draft replies.",
    ex: "prompts/list · prompts/get",
  },
];

const McpGuide = () => {
  const { lang } = useLanguage();
  const [phaseIdx, setPhaseIdx] = useState(0);
  const current = lifecyclePhases[phaseIdx];
  const isEs = lang === "es";

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight" || e.key === "l") {
        setPhaseIdx((i) => Math.min(lifecyclePhases.length - 1, i + 1));
      } else if (e.key === "ArrowLeft" || e.key === "h") {
        setPhaseIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const title = isEs ? post.title : post.title_en;
  const description = isEs ? post.description : post.description_en;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-50 dark:bg-black transition-colors duration-300">
      <div
        className="absolute inset-0 z-0"
        style={{ background: "var(--bg-radial)" }}
      />

      <article className="relative z-10 mx-auto max-w-6xl px-6 py-12 slide-in-blurred-top max-sm:pb-24">
        <PageHeader back="/blog" backLabel={isEs ? "← Blog" : "← Blog"} />

        <header className="mb-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted mb-3">
            <SiModelcontextprotocol className="text-violet-500 text-sm" />
            <span>{post.tag}</span>
            <span>·</span>
            <span>{post.date}</span>
            <span>·</span>
            <span>
              {readingTimeFromWords(post.wordCount)} {isEs ? "min de lectura" : "min read"}
            </span>
            <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 dark:bg-emerald-500/15 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300">
              {isEs ? "Artículo" : "Article"}
            </span>
          </div>

          <GradientText as="h1" className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            {title}
          </GradientText>
          <p className="text-body text-base leading-relaxed">
            {isEs
              ? "Model Context Protocol es el estándar abierto que convierte cualquier base de datos, API o servicio local en herramientas verificables para agentes de IA. Aquí ves su arquitectura real, su ciclo de vida sobre JSON-RPC 2.0 y los riesgos que aparecen cuando lo llevas a producción."
              : "Model Context Protocol is the open standard that turns any database, API or local service into verifiable capabilities for AI agents. Here is its real architecture, its JSON-RPC 2.0 lifecycle and the risks that appear once you ship it to production."}
          </p>
        </header>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-3">
            {isEs ? "1. El problema M x N y por qué existe MCP" : "1. The M x N problem and why MCP exists"}
          </SectionTitle>
          <p className="text-body text-sm leading-relaxed mb-4">
            {isEs
              ? "Antes de MCP, conectar M asistentes de IA con N fuentes externas obligaba a mantener M por N integraciones distintas: un plugin para el editor, otro para el cliente de escritorio, otro para el backend y cada uno con su propio formato de parámetros, errores y permisos. MCP reemplaza ese cruce por un contrato único basado en JSON-RPC 2.0, vigente hoy en las especificaciones 2025-11-25 y 2026-07-28."
              : "Before MCP, connecting M AI assistants to N external sources meant maintaining M times N bespoke integrations: one plugin for the editor, another for the desktop client, another for the backend, each with its own parameter format, errors and permissions. MCP replaces that tangle with a single JSON-RPC 2.0 contract across the 2025-11-25 and 2026-07-28 specs."}
          </p>
          <p className="text-body text-sm leading-relaxed">
            {isEs
              ? "La ventaja clave no es solo reutilizar integraciones: también separa responsabilidades. Tu servidor MCP define qué operaciones existen, qué tipos acepta cada entrada y si una acción solo lee datos o modifica estado real."
              : "The main win is not just reuse: it also separates responsibilities. Your MCP server declares which operations exist, what input types each call accepts and whether an action only reads data or mutates real state."}
          </p>
        </section>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-4">
            {isEs ? "2. Estructura: Host, Client, Server y transportes" : "2. Structure: Host, Client, Server and transports"}
          </SectionTitle>

          <figure className="mb-6 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-900 dark:bg-black/70 p-4 sm:p-5 overflow-x-auto">
            <svg
              viewBox="0 0 920 225"
              role="img"
              aria-labelledby="mcp-flow-title mcp-flow-desc"
              className="w-full min-w-[640px] h-auto block"
              xmlns="http://www.w3.org/2000/svg"
            >
              <title id="mcp-flow-title">
                {isEs ? "Diagrama de flujo de MCP" : "MCP flow diagram"}
              </title>
              <desc id="mcp-flow-desc">
                {isEs
                  ? "Flujo desde MCP Host hacia MCP Client, transporte stdio o Streamable HTTP, MCP Server y sus tres primitivas Tools, Resources y Prompts, sobre cuatro fases: Init, Discovery, Operation y Shutdown."
                  : "Flow from MCP Host to MCP Client, stdio or Streamable HTTP transport, MCP Server and its three primitives Tools, Resources and Prompts, across four phases: Init, Discovery, Operation and Shutdown."}
              </desc>
              <defs>
                <marker id="mcp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#60a5fa" />
                </marker>
                <marker id="mcp-arrow-em" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#34d399" />
                </marker>
              </defs>

              <rect x="14" y="28" width="142" height="84" rx="12" fill="#0f172a" stroke="#60a5fa" strokeWidth="1.6" />
              <text x="85" y="64" textAnchor="middle" fill="#93c5fd" fontFamily="ui-monospace,monospace" fontSize="11" fontWeight="700">AI APP</text>
              <text x="85" y="86" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="14" fontWeight="700">MCP Host</text>

              <rect x="192" y="28" width="142" height="84" rx="12" fill="#0f172a" stroke="#818cf8" strokeWidth="1.6" />
              <text x="263" y="64" textAnchor="middle" fill="#a5b4fc" fontFamily="ui-monospace,monospace" fontSize="11" fontWeight="700">1:1 SESSION</text>
              <text x="263" y="86" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="14" fontWeight="700">MCP Client</text>

              <rect x="370" y="22" width="166" height="96" rx="12" fill="#0c1a17" stroke="#34d399" strokeWidth="1.6" strokeDasharray="5 3" />
              <text x="453" y="54" textAnchor="middle" fill="#6ee7b7" fontFamily="ui-monospace,monospace" fontSize="11" fontWeight="700">JSON-RPC 2.0</text>
              <text x="453" y="76" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="13" fontWeight="700">stdio / HTTP</text>
              <text x="453" y="96" textAnchor="middle" fill="#94a3b8" fontFamily="ui-monospace,monospace" fontSize="10.5">
                {isEs ? "Local o remoto" : "Local or remote"}
              </text>

              <rect x="572" y="28" width="144" height="84" rx="12" fill="#0f172a" stroke="#34d399" strokeWidth="1.6" />
              <text x="644" y="64" textAnchor="middle" fill="#6ee7b7" fontFamily="ui-monospace,monospace" fontSize="11" fontWeight="700">PROVIDER</text>
              <text x="644" y="86" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="14" fontWeight="700">MCP Server</text>

              <rect x="752" y="16" width="154" height="30" rx="7" fill="#172554" stroke="#60a5fa" strokeWidth="1.2" />
              <text x="829" y="35" textAnchor="middle" fill="#bfdbfe" fontFamily="ui-monospace,monospace" fontSize="11.5" fontWeight="700">Tools</text>
              <rect x="752" y="55" width="154" height="30" rx="7" fill="#064e3b" stroke="#34d399" strokeWidth="1.2" />
              <text x="829" y="74" textAnchor="middle" fill="#a7f3d0" fontFamily="ui-monospace,monospace" fontSize="11.5" fontWeight="700">Resources</text>
              <rect x="752" y="94" width="154" height="30" rx="7" fill="#451a03" stroke="#fbbf24" strokeWidth="1.2" />
              <text x="829" y="113" textAnchor="middle" fill="#fde68a" fontFamily="ui-monospace,monospace" fontSize="11.5" fontWeight="700">Prompts</text>

              <line x1="156" y1="70" x2="186" y2="70" stroke="#60a5fa" strokeWidth="2" markerEnd="url(#mcp-arrow)" />
              <line x1="334" y1="70" x2="364" y2="70" stroke="#34d399" strokeWidth="2" markerEnd="url(#mcp-arrow-em)" />
              <line x1="536" y1="70" x2="566" y2="70" stroke="#34d399" strokeWidth="2" markerEnd="url(#mcp-arrow-em)" />
              <line x1="716" y1="54" x2="746" y2="33" stroke="#60a5fa" strokeWidth="1.6" markerEnd="url(#mcp-arrow)" />
              <line x1="716" y1="70" x2="746" y2="70" stroke="#34d399" strokeWidth="1.6" markerEnd="url(#mcp-arrow-em)" />
              <line x1="716" y1="86" x2="746" y2="108" stroke="#fbbf24" strokeWidth="1.6" markerEnd="url(#mcp-arrow-em)" />

              <line x1="14" y1="150" x2="906" y2="150" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
              <text x="14" y="172" fill="#94a3b8" fontFamily="ui-monospace,monospace" fontSize="10.5" fontWeight="700">
                {isEs ? "CICLO DE VIDA:" : "LIFECYCLE:"}
              </text>

              <rect x="14" y="182" width="198" height="30" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1" />
              <text x="113" y="201" textAnchor="middle" fill="#e2e8f0" fontFamily="ui-monospace,monospace" fontSize="11">01 · init / _meta</text>

              <rect x="240" y="182" width="204" height="30" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1" />
              <text x="342" y="201" textAnchor="middle" fill="#e2e8f0" fontFamily="ui-monospace,monospace" fontSize="11">02 · tools/list</text>

              <rect x="472" y="182" width="206" height="30" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1" />
              <text x="575" y="201" textAnchor="middle" fill="#6ee7b7" fontFamily="ui-monospace,monospace" fontSize="11">03 · call / subscribe</text>

              <rect x="706" y="182" width="200" height="30" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1" />
              <text x="806" y="201" textAnchor="middle" fill="#cbd5e1" fontFamily="ui-monospace,monospace" fontSize="11">04 · shutdown</text>

              <line x1="212" y1="197" x2="234" y2="197" stroke="#60a5fa" strokeWidth="1.5" markerEnd="url(#mcp-arrow)" />
              <line x1="444" y1="197" x2="466" y2="197" stroke="#60a5fa" strokeWidth="1.5" markerEnd="url(#mcp-arrow)" />
              <line x1="678" y1="197" x2="700" y2="197" stroke="#60a5fa" strokeWidth="1.5" markerEnd="url(#mcp-arrow)" />
            </svg>
            <figcaption className="mt-2.5 text-[11px] font-mono text-slate-400">
              {isEs
                ? "Flujo de una sesión MCP: conexión punto a punto sobre JSON-RPC 2.0 y sus cuatro fases de vida."
                : "MCP session flow: point-to-point JSON-RPC 2.0 connection across its four lifecycle phases."}
            </figcaption>
          </figure>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {[
              {
                title: "MCP Host",
                sub_es: "La app de IA",
                sub_en: "The AI app",
                body_es:
                  "Ejemplos: Claude Code, VS Code, Cursor o tu propio agente. Coordina al modelo, controla los permisos del usuario y administra uno o varios Clients.",
                body_en:
                  "Examples: Claude Code, VS Code, Cursor or your own agent. It coordinates the model, enforces user consent and manages one or more Clients.",
              },
              {
                title: "MCP Client",
                sub_es: "Conector 1:1",
                sub_en: "1:1 connector",
                body_es:
                  "Vive dentro del Host y mantiene una sesión dedicada con un único Server. Negocia la versión del protocolo, descubre catálogos y enruta llamadas.",
                body_en:
                  "Lives inside the Host and holds a dedicated session with a single Server. It negotiates protocol version, discovers catalogs and routes calls.",
              },
              {
                title: "MCP Server",
                sub_es: "Proveedor de contexto",
                sub_en: "Context provider",
                body_es:
                  "Un proceso ligero en Rust, Python, Go o TypeScript que expone Tools, Resources y Prompts sobre tus datos, CLI, mensajería o APIs internas.",
                body_en:
                  "A focused process in Rust, Python, Go or TypeScript exposing Tools, Resources and Prompts over your data, CLI, messaging or internal APIs.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 backdrop-blur-sm p-4"
              >
                <p className="text-xs font-mono uppercase tracking-wider text-blue-600 dark:text-blue-300 mb-1">
                  {isEs ? item.sub_es : item.sub_en}
                </p>
                <h3 className="text-sub font-semibold text-base mb-1.5">{item.title}</h3>
                <p className="text-muted text-xs leading-relaxed">
                  {isEs ? item.body_es : item.body_en}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/40 dark:bg-white/4 p-4">
              <div className="flex items-center gap-2 text-sub font-semibold text-sm mb-2">
                <FiTerminal className="text-emerald-500" />
                <span>stdio</span>
                <span className="ml-auto text-[11px] font-mono text-muted">
                  {isEs ? "Local" : "Local"}
                </span>
              </div>
              <p className="text-muted text-xs leading-relaxed">
                {isEs
                  ? "El Host levanta tu binario como subproceso y conversa por stdin y stdout con un mensaje JSON-RPC por línea. Cero puertos abiertos, latencia de pocos milisegundos e ideal para herramientas locales como acceso a archivos, SQLite o sesiones personales."
                  : "The Host spawns your binary as a subprocess and exchanges one JSON-RPC message per line over stdin and stdout. Zero open ports, single-digit millisecond latency and ideal for local tooling such as files, SQLite or personal sessions."}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/40 dark:bg-white/4 p-4">
              <div className="flex items-center gap-2 text-sub font-semibold text-sm mb-2">
                <FiGlobe className="text-blue-500" />
                <span>Streamable HTTP</span>
                <span className="ml-auto text-[11px] font-mono text-muted">
                  {isEs ? "Remoto / Daemon" : "Remote / Daemon"}
                </span>
              </div>
              <p className="text-muted text-xs leading-relaxed">
                {isEs
                  ? "Expone un único endpoint /mcp sobre HTTP con respuestas JSON o streaming SSE. Permite autenticación Bearer o OAuth y validación de Host y Origin contra DNS rebinding; desde 2026-07-28 elimina Mcp-Session-Id y añade cabeceras Mcp-Method y Mcp-Name para enrutar sin estado."
                  : "Exposes a single /mcp HTTP endpoint supporting JSON or SSE streaming responses. Supports Bearer or OAuth authentication and Host and Origin validation against DNS rebinding; starting in 2026-07-28 it removes Mcp-Session-Id and adds Mcp-Method and Mcp-Name headers for stateless routing."}
              </p>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-4">
            {isEs ? "3. Las 3 primitivas fundamentales" : "3. The 3 core primitives"}
          </SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {primitives.map((prim) => (
              <div
                key={prim.key}
                className={`rounded-xl border p-4 ${prim.accent}`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-1 opacity-85">
                  {isEs ? prim.control_es : prim.control_en}
                </p>
                <h3 className="text-lg font-bold mb-2">{prim.name}</h3>
                <p className="text-body text-xs leading-relaxed mb-3">
                  {isEs ? prim.desc_es : prim.desc_en}
                </p>
                <p className="font-mono text-[11px] opacity-85">{prim.ex}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-12">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <SectionTitle className="text-sm">
              {isEs ? "4. Ciclo de vida interactivo" : "4. Interactive lifecycle"}
            </SectionTitle>
            <span className="text-[11px] font-mono text-muted">
              {isEs ? "Usa clic o teclas h / l" : "Click or press h / l"}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label={isEs ? "Fases del ciclo de vida MCP" : "MCP lifecycle phases"}>
            {lifecyclePhases.map((phase, idx) => (
              <button
                key={phase.id}
                type="button"
                role="tab"
                aria-selected={idx === phaseIdx}
                onClick={() => setPhaseIdx(idx)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  idx === phaseIdx
                    ? "border-blue-500/50 bg-blue-500/15 text-blue-700 dark:text-blue-200"
                    : "border-slate-200 dark:border-white/10 bg-white/40 dark:bg-white/5 text-muted hover:text-sub"
                }`}
              >
                <span className="font-mono mr-1.5 opacity-70">{phase.step}</span>
                {isEs ? phase.label_es : phase.label_en}
              </button>
            ))}
          </div>

          <div
            key={`${current.id}-${lang}`}
            className="rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 backdrop-blur-md p-5 sm:p-6 slide-in-blurred-top"
            style={{ animationDuration: "0.22s" }}
          >
            <h3 className="text-sub font-semibold text-base mb-1.5">
              {current.step}. {isEs ? current.title_es : current.title_en}
            </h3>
            <p className="text-body text-sm leading-relaxed mb-5">
              {isEs ? current.summary_es : current.summary_en}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-900 dark:bg-black/75 overflow-hidden">
                <div className="px-3.5 py-2 border-b border-white/10 text-[11px] font-mono uppercase tracking-wider text-blue-300">
                  Client → Server
                </div>
                <pre role="region" aria-label="Client JSON-RPC payload" tabIndex={0} className="p-3.5 text-xs leading-relaxed font-mono text-slate-100 overflow-x-auto">
                  <code>{current.clientPayload}</code>
                </pre>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-900 dark:bg-black/75 overflow-hidden">
                <div className="px-3.5 py-2 border-b border-white/10 text-[11px] font-mono uppercase tracking-wider text-emerald-300">
                  Server → Client
                </div>
                <pre role="region" aria-label="Server JSON-RPC payload" tabIndex={0} className="p-3.5 text-xs leading-relaxed font-mono text-slate-100 overflow-x-auto">
                  <code>{current.serverPayload}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-4">
            {isEs ? "5. Aplicaciones reales y proyectos propios" : "5. Real-world applications"}
          </SectionTitle>
          <p className="text-body text-sm leading-relaxed mb-5">
            {isEs
              ? "MCP brilla cuando quieres que un asistente trabaje con información viva, con reglas de seguridad explícitas y sin subir tus datos a un servicio intermedio. Algunos ejemplos reales en los que ya lo uso en producción local:"
              : "MCP shines when you want an assistant working on live data with explicit security boundaries and no intermediary cloud. Two production-grade local servers I built with Rust and MCP:"}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <Link
              to="/projects/whatsapp-mcp-rs"
              className="group rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 p-4 transition hover:border-emerald-500/40 hover:bg-white/80 dark:hover:bg-white/10"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  whatsapp-mcp-rs
                </span>
                <FiArrowRight className="text-muted group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-muted text-xs leading-relaxed">
                {isEs
                  ? "Búsqueda FTS5 en 55,789 mensajes en 15.4 ms, 47 herramientas anotadas, Resources suscritos en vivo, fence contra prompt injection y solo 6.1 MB de RAM privada."
                  : "FTS5 search over 55,789 messages in 15.4 ms, 47 annotated tools, live-subscribed Resources, prompt-injection fencing and just 6.1 MB private RAM."}
              </p>
            </Link>

            <Link
              to="/projects/instagram-mcp-rs"
              className="group rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 p-4 transition hover:border-pink-500/40 hover:bg-white/80 dark:hover:bg-white/10"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-sm font-semibold text-pink-700 dark:text-pink-300">
                  instagram-mcp-rs
                </span>
                <FiArrowRight className="text-muted group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-muted text-xs leading-relaxed">
                {isEs
                  ? "Login oficial multi-navegador sin guardar contraseñas, modo solo lectura por defecto, analítica SQLite WAL, pacing conservador de 0 a 100 e Insights opcionales con Meta Graph API v26+."
                  : "Official multi-browser login with zero password storage, read-only default, SQLite WAL analytics, conservative 0 to 100 pacing and optional Meta Graph API v26+ Insights."}
              </p>
            </Link>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 dark:bg-amber-500/10 p-5">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm mb-2">
              <FiShield />
              <span>
                {isEs ? "Los 4 riesgos al llevar un servidor MCP a producción" : "The 4 risks when shipping an MCP server"}
              </span>
            </div>
            <ul className="space-y-1.5 text-body text-xs leading-relaxed list-disc list-inside">
              <li>
                {isEs
                  ? "Cambios silenciosos en tools/list que rompen prompts y agentes sin avisar en CI."
                  : "Silent breaking drift in tools/list that breaks prompts and agents without failing CI."}
              </li>
              <li>
                {isEs
                  ? "Esquemas JSON válidos localmente pero rechazados por Gemini o por el modo estricto de OpenAI."
                  : "JSON Schemas accepted locally yet rejected by Gemini or OpenAI strict mode."}
              </li>
              <li>
                {isEs
                  ? "Inflación silenciosa del presupuesto de tokens por descripciones largas o parámetros innecesarios."
                  : "Silent token budget creep caused by bloated descriptions or oversized schemas."}
              </li>
              <li>
                {isEs
                  ? "Envenenamiento de metadatos con Unicode invisible, secuencias ANSI o cambios sutiles en descripciones tipo rug pull."
                  : "Metadata poisoning via invisible Unicode, raw ANSI escapes or rug-pull description edits."}
              </li>
            </ul>
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-orange-500/30 bg-orange-500/8 dark:bg-orange-500/12 p-6">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-orange-700 dark:text-orange-300 mb-2">
            <FiLayers />
            <span>{isEs ? "Siguiente lectura recomendada" : "Next recommended read"}</span>
          </div>
          <h2 className="text-sub text-lg font-bold mb-1.5">
            {isEs
              ? <><strong>Pactox</strong>: cómo auditar tu contrato MCP antes de hacer merge</>
              : <><strong>Pactox</strong>: audit your MCP contract before you merge</>}
          </h2>
          <p className="text-body text-sm leading-relaxed mb-4">
            {isEs
              ? <>Ahora que conoces la estructura y el ciclo de vida de MCP, pasa al siguiente artículo para ver cómo <strong>Pactox</strong> verifica los 4 riesgos anteriores en milisegundos dentro de GitHub Actions.</>
              : <>Now that you understand MCP structure and lifecycle, jump to the next article to see how <strong>Pactox</strong> verifies all four risks above in milliseconds inside GitHub Actions.</>}
          </p>
          <Link
            to="/blog/pactox-mcp-contract-auditor"
            className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/15 px-4 py-2 text-xs font-semibold text-orange-800 dark:text-orange-200 transition hover:bg-orange-500/25"
          >
            {isEs ? <>Leer el artículo de <strong>Pactox</strong></> : <>Read the <strong>Pactox</strong> article</>}
            <FiArrowRight />
          </Link>
        </section>

        <section className="mb-10" aria-labelledby="mcp-sources-heading">
          <SectionTitle id="mcp-sources-heading" className="text-sm mb-3">
            {isEs ? "Fuentes y referencias verificadas" : "Verified sources and references"}
          </SectionTitle>
          <ul className="space-y-2 text-xs text-muted leading-relaxed">
            <li>
              <a
                href="https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                MCP Specification 2025-11-25 · Lifecycle
              </a>{" "}
              {isEs
                ? "Ciclo de vida con estado: initialize, notifications/initialized y cierre."
                : "Stateful lifecycle: initialize, notifications/initialized and shutdown."}
            </li>
            <li>
              <a
                href="https://modelcontextprotocol.io/specification/2025-11-25/basic/transports"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                MCP Specification 2025-11-25 · Transports
              </a>{" "}
              {isEs
                ? "Especificación de stdio y Streamable HTTP."
                : "stdio and Streamable HTTP transport definitions."}
            </li>
            <li>
              <a
                href="https://modelcontextprotocol.io/specification/2026-07-28"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                MCP Specification 2026-07-28
              </a>{" "}
              {isEs
                ? "Modelo sin estado con metadatos _meta, server/discover y cabeceras Mcp-Method y Mcp-Name."
                : "Stateless revision using _meta metadata, server/discover and Mcp-Method / Mcp-Name headers."}
            </li>
            <li>
              <a
                href="https://www.jsonrpc.org/specification"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                JSON-RPC 2.0 Specification
              </a>{" "}
              {isEs
                ? "Formato base de mensajes request, response y notification."
                : "Base request, response and notification wire format."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/whatsapp-mcp-rs/blob/main/README.md"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/whatsapp-mcp-rs · README.md
              </a>{" "}
              {isEs
                ? "Métricas verificadas: 55,789 mensajes, 15.4 a 38.3 ms en FTS5, 47 herramientas y 6.1 MB de RAM privada."
                : "Verified metrics: 55,789 messages, 15.4 to 38.3 ms FTS5, 47 tools and 6.1 MB private RAM."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/instagram-mcp-rs/blob/main/README.md"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/instagram-mcp-rs · README.md
              </a>{" "}
              {isEs
                ? "Login multi-navegador, SQLite WAL, pacing 0 a 100 y Meta Graph API v26+."
                : "Multi-browser login, SQLite WAL, 0 to 100 pacing and optional Meta Graph API v26+."}
            </li>
          </ul>
        </section>

        <div className="border-t border-slate-200 dark:border-white/10 pt-8">
          <ShareButtons
            lang={lang}
            title={title}
            description={description}
            tag={post.tag}
          />
          <PostNav slug={SLUG} />
        </div>
      </article>
    </div>
  );
};

export default McpGuide;
