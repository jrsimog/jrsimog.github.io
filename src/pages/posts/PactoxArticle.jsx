import { useState } from "react";
import { Link } from "react-router-dom";
import { SiRust, SiGithub } from "react-icons/si";
import { FiExternalLink, FiArrowLeft, FiCheckCircle } from "react-icons/fi";
import { posts } from "../../data/posts";
import { readingTimeFromWords } from "../../utils/readingTime";
import { useLanguage } from "../../context/LanguageContext";
import PageHeader from "../../components/PageHeader";
import SectionTitle, { GradientText } from "../../components/SectionTitle";
import ShareButtons from "../../components/ShareButtons";
import PostNav from "../../components/PostNav";

const SLUG = "/blog/pactox-mcp-contract-auditor";
const post = posts.find((p) => p.slug === SLUG);

const ruleFamilies = [
  {
    id: "breaking",
    exit: "Exit 10",
    label_es: "Breaking (4)",
    label_en: "Breaking (4)",
    rules: [
      ["PX-BRK-001", "Critical", "Tool removed from tools/list", "Herramienta eliminada de tools/list"],
      ["PX-BRK-002", "High", "New required parameter added to inputSchema", "Nuevo parámetro obligatorio en inputSchema"],
      ["PX-BRK-003", "High", "Incompatible inputSchema or outputSchema change", "Cambio incompatible en inputSchema u outputSchema"],
      ["PX-BRK-004", "High", "Resource, prompt or ToolAnnotations breaking change", "Cambio incompatible en resource, prompt o ToolAnnotations"],
    ],
  },
  {
    id: "compat",
    exit: "Exit 11",
    label_es: "Compat (5)",
    label_en: "Compat (5)",
    rules: [
      ["PX-CMP-001", "High", "Key listed in required missing from properties", "Clave en required ausente en properties"],
      ["PX-CMP-002", "High", "$ref keyword unsupported by Gemini", "Palabra clave $ref no soportada por Gemini"],
      ["PX-CMP-003", "High", "additionalProperties conflict across Gemini or openai-strict", "Conflicto de additionalProperties en Gemini u openai-strict"],
      ["PX-CMP-004", "High", "Tool name outside [a-zA-Z0-9_-]{1,64}", "Nombre de herramienta fuera de [a-zA-Z0-9_-]{1,64}"],
      ["PX-CMP-005", "High", "Duplicate tool, resource or prompt identifier", "Identificador duplicado de tool, resource o prompt"],
    ],
  },
  {
    id: "tokens",
    exit: "Exit 12",
    label_es: "Tokens (3)",
    label_en: "Tokens (3)",
    rules: [
      ["PX-TOK-001", "Medium", "Total catalog token cost exceeds max_total", "Costo total del catálogo supera max_total"],
      ["PX-TOK-002", "Medium", "PR token delta exceeds max_delta", "Delta de tokens del PR supera max_delta"],
      ["PX-TOK-003", "Low", "Single tool footprint exceeds warn_per_tool", "Una herramienta supera warn_per_tool"],
    ],
  },
  {
    id: "security",
    exit: "Exit 13",
    label_es: "Security (3)",
    label_en: "Security (3)",
    rules: [
      ["PX-SEC-001", "Critical", "Invisible Unicode tags, variation selectors, zero-width or BiDi", "Unicode invisible, BiDi o zero-width en cualquier superficie"],
      ["PX-SEC-002", "High", "Raw ANSI escape byte (0x1B) in metadata or schema", "Byte ANSI crudo 0x1B en metadatos o esquema"],
      ["PX-SEC-003", "Medium", "Description text changed between snapshots", "Texto de descripción modificado entre snapshots"],
    ],
  },
  {
    id: "annotations",
    exit: "Exit 13",
    label_es: "Hints (2)",
    label_en: "Hints (2)",
    rules: [
      ["PX-ANN-001", "High", "Mutating tool name marked readOnlyHint: true", "Herramienta mutante marcada con readOnlyHint: true"],
      ["PX-ANN-002", "Low", "Mutating tool name omits ToolAnnotations", "Herramienta mutante sin ToolAnnotations"],
    ],
  },
];

const sevColor = {
  Critical: "text-red-600 dark:text-red-300 border-red-500/30 bg-red-500/10",
  High: "text-orange-700 dark:text-orange-300 border-orange-500/30 bg-orange-500/10",
  Medium: "text-amber-700 dark:text-amber-300 border-amber-500/30 bg-amber-500/10",
  Low: "text-emerald-700 dark:text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
};

const benchmarks = [
  { op: "diff_snapshots", t50: "41.0 µs", t200: "191.2 µs", w: 13 },
  { op: "evaluate_budget", t50: "56.2 µs", t200: "239.5 µs", w: 16 },
  { op: "scan_security", t50: "59.1 µs", t200: "265.6 µs", w: 18 },
  { op: "check_compatibility", t50: "95.2 µs", t200: "456.2 µs", w: 31 },
  { op: "canonicalize_and_digest", t50: "332.6 µs", t200: "1.22 ms", w: 83 },
  { op: "full_offline_audit", t50: "396.5 µs", t200: "1.47 ms", w: 100 },
];

const workflowSnippet = `permissions:
  contents: read
  security-events: write

steps:
  - uses: jrsimog/pactox@28ff099413666f8c85725e6107be06ca5b7fd16c # v0.2.0
    with:
      stdio: './target/release/my-mcp-server mcp'
      # o un endpoint remoto:
      # http: 'https://mcp.example.com/mcp'
      sarif-output: pactox.sarif
  - if: always()
    uses: github/codeql-action/upload-sarif@536ab0cf61cdc964bbc218ac93b5274e7c297b2c # v4
    with:
      sarif_file: pactox.sarif`;

const PactoxArticle = () => {
  const { lang } = useLanguage();
  const [familyId, setFamilyId] = useState("breaking");
  const isEs = lang === "es";

  const activeFamily =
    ruleFamilies.find((f) => f.id === familyId) || ruleFamilies[0];

  const title = isEs ? post.title : post.title_en;
  const description = isEs ? post.description : post.description_en;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-50 dark:bg-black transition-colors duration-300">
      <div
        className="absolute inset-0 z-0"
        style={{ background: "var(--bg-radial)" }}
      />

      <article className="relative z-10 mx-auto max-w-6xl px-6 py-12 slide-in-blurred-top max-sm:pb-24">
        <PageHeader back="/blog" backLabel="← Blog" />

        <Link
          to="/blog/model-context-protocol-mcp"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 px-3.5 py-1.5 text-xs text-muted hover:text-sub transition mb-6"
        >
          <FiArrowLeft className="text-[11px]" />
          {isEs
            ? "¿Nuevo en MCP? Lee primero la guía de estructura y ciclo de vida"
            : "New to MCP? Read the structure and lifecycle guide first"}
        </Link>

        <header className="mb-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted mb-3">
            <SiRust className="text-orange-500 text-sm" />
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
              ? <>Construir un servidor MCP es rápido; mantener su contrato estable entre PRs, proveedores de LLM y presupuestos de tokens es otra historia. <strong>Pactox</strong> nace para resolver exactamente eso en un único binario estático de Rust, 100% offline y serverless.</>
              : <>Building an MCP server is fast; keeping its contract reliable across PRs, LLM providers and token budgets is harder. <strong>Pactox</strong> solves that in a single static Rust binary, 100% offline and serverless.</>}
          </p>

          <div className="flex flex-wrap gap-2.5 mt-5">
            <a
              href="https://github.com/jrsimog/pactox"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/20 bg-slate-100 dark:bg-white/10 px-4 py-1.5 text-xs font-semibold text-slate-800 dark:text-white transition hover:bg-slate-200 dark:hover:bg-white/20"
            >
              <SiGithub /> github.com/jrsimog/pactox
            </a>
            <a
              href="https://jrsimog.github.io/pactox/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-orange-500/35 bg-orange-500/10 dark:bg-orange-500/15 px-4 py-1.5 text-xs font-semibold text-orange-800 dark:text-orange-200 transition hover:bg-orange-500/20"
            >
              {isEs ? "Documentación oficial" : "Official docs"}
              <FiExternalLink className="text-[11px]" />
            </a>
          </div>
        </header>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-3">
            {isEs ? "1. Por qué los tests unitarios no bastan" : "1. Why unit tests are not enough"}
          </SectionTitle>
          <p className="text-body text-sm leading-relaxed mb-3">
            {isEs
              ? "Un test unitario confirma que tu función devuelve el JSON esperado hoy. No detecta si un refactor borró una herramienta de tools/list, si agregaste un parámetro obligatorio que rompe agentes viejos, si colaste un $ref que Gemini rechaza, si una descripción sumó 400 tokens a cada turno o si alguien introdujo caracteres Unicode invisibles."
              : "A unit test confirms your handler returns expected JSON today. It does not catch a refactor that removed a tool from tools/list, a new required parameter breaking older agents, a $ref keyword rejected by Gemini, a description adding 400 tokens per turn or invisible Unicode smuggled into metadata."}
          </p>
          <p className="text-body text-sm leading-relaxed">
            {isEs
              ? <><strong>Pactox</strong> captura el catálogo real por stdio, lo canonicaliza en mcp.lock.json con hash SHA-256 y ejecuta 17 reglas deterministas sin llamar a ningún LLM ni depender de un servidor externo.</>
              : <><strong>Pactox</strong> captures the live catalog over stdio, canonicalizes it into mcp.lock.json with a SHA-256 digest and runs 17 deterministic rules with zero LLM calls and zero hosted backend.</>}
          </p>
        </section>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-3">
            {isEs ? "2. Cómo hace su trabajo en palabras simples" : "2. How it works in plain words"}
          </SectionTitle>
          <p className="text-body text-sm leading-relaxed mb-5">
            {isEs
              ? <>Piensa en <strong>Pactox</strong> como el inspector técnico que revisa tu servidor MCP antes de mezclar un Pull Request. No ejecuta acciones reales ni le pregunta nada a una IA: solo mira qué herramientas ofrece tu servidor, las compara con la última foto aprobada y decide en menos de un segundo si es seguro publicar.</>
              : <>Think of <strong>Pactox</strong> as the safety inspector that checks your MCP server before a Pull Request merges. It never runs real side-effect calls and never asks an AI model: it just reads what tools your server offers, compares them against the last approved snapshot and decides in under a second whether it is safe to ship.</>}
          </p>

          <figure className="mb-6 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-900 dark:bg-black/70 p-4 sm:p-5 overflow-x-auto">
            <svg
              viewBox="0 0 920 230"
              role="img"
              aria-labelledby="pactox-flow-title pactox-flow-desc"
              className="w-full min-w-[640px] h-auto block"
              xmlns="http://www.w3.org/2000/svg"
            >
              <title id="pactox-flow-title">
                {isEs ? "Cómo trabaja Pactox paso a paso" : "How Pactox works step by step"}
              </title>
              <desc id="pactox-flow-desc">
                {isEs
                  ? "Pactox toma la foto actual de tu servidor MCP y la foto aprobada en mcp.lock.json, revisa cambios, compatibilidad, tokens y seguridad, y luego aprueba con exit 0 o bloquea el PR con alertas SARIF."
                  : "Pactox takes your live MCP server catalog and the approved mcp.lock.json snapshot, checks diffs, compatibility, tokens and security, then passes with exit 0 or blocks the PR with SARIF alerts."}
              </desc>
              <defs>
                <marker id="px-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#fb923c" />
                </marker>
                <marker id="px-arr-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#34d399" />
                </marker>
                <marker id="px-arr-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#f87171" />
                </marker>
              </defs>

              <rect x="16" y="24" width="206" height="78" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
              <text x="119" y="53" textAnchor="middle" fill="#cbd5e1" fontFamily="ui-monospace,monospace" fontSize="11" fontWeight="700">
                {isEs ? "1. TU SERVIDOR HOY" : "1. YOUR SERVER NOW"}
              </text>
              <text x="119" y="75" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="13.5" fontWeight="700">
                {isEs ? "Lista sus herramientas" : "Lists its tools"}
              </text>
              <text x="119" y="92" textAnchor="middle" fill="#94a3b8" fontFamily="ui-monospace,monospace" fontSize="10.5">
                {isEs ? "Solo lectura por stdio" : "Read-only over stdio"}
              </text>

              <rect x="16" y="128" width="206" height="78" rx="12" fill="#0c1a17" stroke="#34d399" strokeWidth="1.5" />
              <text x="119" y="157" textAnchor="middle" fill="#6ee7b7" fontFamily="ui-monospace,monospace" fontSize="11" fontWeight="700">
                {isEs ? "2. FOTO APROBADA" : "2. APPROVED SNAPSHOT"}
              </text>
              <text x="119" y="179" textAnchor="middle" fill="#f8fafc" fontFamily="ui-monospace,monospace" fontSize="13" fontWeight="700">
                mcp.lock.json
              </text>
              <text x="119" y="196" textAnchor="middle" fill="#94a3b8" fontFamily="ui-monospace,monospace" fontSize="10.5">
                {isEs ? "Firmada con SHA-256" : "Signed with SHA-256"}
              </text>

              <rect x="292" y="24" width="320" height="182" rx="14" fill="#1b1411" stroke="#fb923c" strokeWidth="1.8" />
              <text x="452" y="54" textAnchor="middle" fill="#fdba74" fontFamily="ui-monospace,monospace" fontSize="12" fontWeight="700">
                {isEs ? "3. PACTOX REVISA 4 COSAS" : "3. PACTOX CHECKS 4 THINGS"}
              </text>

              <rect x="314" y="68" width="276" height="27" rx="6" fill="#0f172a" stroke="#334155" />
              <text x="452" y="86" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="12">
                {isEs ? "¿Borraste o rompiste una herramienta?" : "Did you remove or break a tool?"}
              </text>

              <rect x="314" y="102" width="276" height="27" rx="6" fill="#0f172a" stroke="#334155" />
              <text x="452" y="120" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="12">
                {isEs ? "¿La aceptan Claude, Gemini y OpenAI?" : "Do Claude, Gemini & OpenAI accept it?"}
              </text>

              <rect x="314" y="136" width="276" height="27" rx="6" fill="#0f172a" stroke="#334155" />
              <text x="452" y="154" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="12">
                {isEs ? "¿Se disparó el gasto de tokens?" : "Did token usage spike?"}
              </text>

              <rect x="314" y="170" width="276" height="27" rx="6" fill="#0f172a" stroke="#334155" />
              <text x="452" y="188" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="12">
                {isEs ? "¿Hay texto oculto o engañoso?" : "Any hidden or misleading metadata?"}
              </text>

              <rect x="682" y="24" width="222" height="78" rx="12" fill="#06281f" stroke="#34d399" strokeWidth="1.6" />
              <text x="793" y="55" textAnchor="middle" fill="#6ee7b7" fontFamily="ui-monospace,monospace" fontSize="11.5" fontWeight="700">
                {isEs ? "4A. TODO EN ORDEN" : "4A. ALL CLEAR"}
              </text>
              <text x="793" y="77" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="13.5" fontWeight="700">
                {isEs ? "PR aprobado (exit 0)" : "PR passes (exit 0)"}
              </text>
              <text x="793" y="94" textAnchor="middle" fill="#94a3b8" fontFamily="ui-monospace,monospace" fontSize="10.5">
                {isEs ? "Resumen limpio en CI" : "Clean CI summary"}
              </text>

              <rect x="682" y="128" width="222" height="78" rx="12" fill="#2a1114" stroke="#f87171" strokeWidth="1.6" />
              <text x="793" y="159" textAnchor="middle" fill="#fca5a5" fontFamily="ui-monospace,monospace" fontSize="11.5" fontWeight="700">
                {isEs ? "4B. HAY UN RIESGO" : "4B. ISSUE FOUND"}
              </text>
              <text x="793" y="181" textAnchor="middle" fill="#f8fafc" fontFamily="ui-sans-serif,system-ui" fontSize="13.5" fontWeight="700">
                {isEs ? "Frena el PR (exit 10-13)" : "Blocks PR (exit 10-13)"}
              </text>
              <text x="793" y="198" textAnchor="middle" fill="#cbd5e1" fontFamily="ui-monospace,monospace" fontSize="10.5">
                {isEs ? "Alerta exacta en SARIF" : "Exact SARIF alert"}
              </text>

              <line x1="222" y1="63" x2="286" y2="85" stroke="#fb923c" strokeWidth="2" markerEnd="url(#px-arr)" />
              <line x1="222" y1="167" x2="286" y2="145" stroke="#34d399" strokeWidth="2" markerEnd="url(#px-arr-g)" />
              <line x1="612" y1="85" x2="676" y2="63" stroke="#34d399" strokeWidth="2" markerEnd="url(#px-arr-g)" />
              <line x1="612" y1="145" x2="676" y2="167" stroke="#f87171" strokeWidth="2" markerEnd="url(#px-arr-r)" />
            </svg>
            <figcaption className="mt-2.5 text-[11px] font-mono text-slate-400">
              {isEs
                ? "Todo ocurre offline en milisegundos: sin servidores externos, sin API keys y sin llamar a ningún LLM."
                : "Everything runs offline in milliseconds: zero external servers, zero API keys and zero LLM calls."}
            </figcaption>
          </figure>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [
                "01",
                isEs ? "Abre tu servidor en modo seguro" : "Starts your server safely",
                isEs
                  ? "Solo pide el listado de herramientas, recursos y prompts. Nunca ejecuta acciones reales."
                  : "It only asks for the list of tools, resources and prompts. It never triggers real actions.",
              ],
              [
                "02",
                isEs ? "Compara con la última foto" : "Diffs against the snapshot",
                isEs
                  ? "Revisa si borraste algo, agregaste un campo obligatorio o cambiaste un tipo en mcp.lock.json."
                  : "Checks if anything was deleted, made required or changed type compared to mcp.lock.json.",
              ],
              [
                "03",
                isEs ? "Pasa las 17 reglas fijas" : "Runs 17 deterministic rules",
                isEs
                  ? "Mismo resultado siempre: compatibilidad multi-LLM, peso en tokens y seguridad contra texto oculto."
                  : "Same answer every run: multi-LLM compat, token weight and hidden-text security.",
              ],
              [
                "04",
                isEs ? "Avisa claro antes del merge" : "Reports clearly before merge",
                isEs
                  ? "Si todo pasa devuelve 0. Si algo falla frena el PR y te dice qué regla exacta se rompió."
                  : "Clean runs return 0. Failures block the PR and pinpoint the exact rule to fix.",
              ],
            ].map(([num, head, desc]) => (
              <div
                key={num}
                className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/40 dark:bg-white/5 p-4"
              >
                <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-300">
                  {num}
                </span>
                <h3 className="text-sub font-semibold text-sm mt-1 mb-1">{head}</h3>
                <p className="text-muted text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-4">
            {isEs ? "3. Arquitectura modular en Rust 2024" : "3. Modular Rust 2024 architecture"}
          </SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                name: "pactox-core",
                sourceLabel: "Cargo.toml",
                sourceUrl: "https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-core/Cargo.toml",
                desc_es:
                  "Núcleo puro de dominio sin I/O, sin tokio y sin clap: solo depende de serde, serde_json, sha2 y thiserror para canonicalización SHA-256, diff con inferencia SemVer, compatibilidad, tokens, seguridad, scorecard y SARIF 2.1.0.",
                desc_en:
                  "Pure domain crate with zero I/O, zero tokio and zero clap: depends only on serde, serde_json, sha2 and thiserror for SHA-256 canonicalization, SemVer diffing, compatibility, tokens, security, scorecard and SARIF 2.1.0.",
              },
              {
                name: "pactox-transport",
                sourceLabel: "Cargo.toml",
                sourceUrl: "https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-transport/Cargo.toml",
                desc_es:
                  "Aquí vive tokio (rt, process, io-util, time) junto con reqwest rustls para la captura async JSON-RPC 2.0 sobre stdio y Streamable HTTP o SSE legado, acotada a 16 MiB por frame y 100 páginas, timeouts con kill_on_drop(true), bloqueo de redirecciones, validación same-origin en SSE, redacción de secretos y smoke --execute solo lectura.",
                desc_en:
                  "This crate uses tokio (rt, process, io-util, time) and reqwest with rustls for async JSON-RPC 2.0 capture over stdio and Streamable HTTP or legacy SSE, capped at 16 MiB per frame and 100 pages, per-request timeouts with kill_on_drop(true), redirects disabled, same-origin SSE checks, secret redaction and read-only smoke --execute.",
              },
              {
                name: "pactox-cli",
                sourceLabel: "Cargo.toml",
                sourceUrl: "https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-cli/Cargo.toml",
                desc_es:
                  "Capa delgada con clap que no declara tokio directo, sino que compone pactox-core y pactox-transport. Añade lectura estricta de .pactox.toml con deny_unknown_fields, baseline_mode para adopción gradual, Step Summaries sanitizados y códigos de salida 0, 2 y 10 a 13.",
                desc_en:
                  "Thin clap wrapper that does not declare tokio directly and composes pactox-core and pactox-transport. Adds strict .pactox.toml parsing with deny_unknown_fields, gradual baseline_mode, sanitized Step Summaries and CI exit codes 0, 2 and 10 to 13.",
              },
            ].map((crate) => (
              <div
                key={crate.name}
                className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="text-sm font-mono font-bold text-orange-600 dark:text-orange-300">
                    {crate.name}
                  </code>
                  <a
                    href={crate.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[11px] text-accent hover:underline"
                  >
                    {crate.sourceLabel}
                  </a>
                </div>
                <p className="text-muted text-xs leading-relaxed mt-2">
                  {isEs ? crate.desc_es : crate.desc_en}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-12">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <SectionTitle className="text-sm">
              {isEs ? "4. Los 5 motores y las 17 reglas deterministas" : "4. The 5 engines and 17 deterministic rules"}
            </SectionTitle>
            <span className="font-mono text-xs text-muted">{activeFamily.exit}</span>
          </div>

          <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label={isEs ? "Familias de reglas Pactox" : "Pactox rule families"}>
            {ruleFamilies.map((fam) => (
              <button
                key={fam.id}
                type="button"
                role="tab"
                aria-selected={fam.id === familyId}
                onClick={() => setFamilyId(fam.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  fam.id === familyId
                    ? "border-orange-500/50 bg-orange-500/15 text-orange-800 dark:text-orange-200"
                    : "border-slate-200 dark:border-white/10 bg-white/40 dark:bg-white/5 text-muted hover:text-sub"
                }`}
              >
                {isEs ? fam.label_es : fam.label_en}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-muted">
                  <th scope="col" className="py-2.5 px-4">Rule ID</th>
                  <th scope="col" className="py-2.5 px-4">{isEs ? "Severidad" : "Severity"}</th>
                  <th scope="col" className="py-2.5 px-4">{isEs ? "Qué detecta" : "What it detects"}</th>
                </tr>
              </thead>
              <tbody>
                {activeFamily.rules.map(([id, sev, enDesc, esDesc]) => (
                  <tr key={id} className="border-b border-slate-200/60 dark:border-white/5 last:border-0">
                    <th scope="row" className="py-3 px-4 font-mono font-semibold text-orange-700 dark:text-orange-300 whitespace-nowrap">
                      {id}
                    </th>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${sevColor[sev]}`}>
                        {sev}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-body">
                      {isEs ? esDesc : enDesc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-12">
          <SectionTitle className="text-sm mb-4">
            {isEs ? "5. Uso en 30 segundos y evidencia real en CI" : "5. 30-second setup and live CI proof"}
          </SectionTitle>
          <p className="text-body text-sm leading-relaxed mb-4">
            {isEs
              ? <>Con pactox init --github-workflow y pactox snapshot --stdio o --http generas la configuración base en segundos. Desde <strong>Pactox</strong> v0.2.0, al pinear la Action por SHA completo el modo version: auto resuelve la versión leyendo el Cargo.toml del ref pineado y también soporta comment: &apos;true&apos; para dejar un comentario fijo y sanitizado por PR:</>
              : <>Run pactox init --github-workflow and pactox snapshot --stdio or --http to bootstrap config in seconds. Starting in <strong>Pactox</strong> v0.2.0, version: auto reads the pinned Action&apos;s Cargo.toml when pinned by commit SHA and also supports comment: &apos;true&apos; for a single sanitized sticky PR comment:</>}
          </p>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-900 dark:bg-black/75 overflow-hidden mb-6">
            <div className="px-4 py-2 border-b border-white/10 text-[11px] font-mono text-slate-300">
              .github/workflows/mcp-contract.yml
            </div>
            <pre role="region" aria-label="pactox GitHub Action YAML" tabIndex={0} className="p-4 text-xs leading-relaxed font-mono text-slate-100 overflow-x-auto">
              <code>{workflowSnippet}</code>
            </pre>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 dark:bg-emerald-500/12 p-5 mb-6">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm mb-3">
              <FiCheckCircle />
              <span>
                {isEs ? "Resultado real en " : "Live result on "}
                <a
                  href="https://github.com/jrsimog/whatsapp-mcp-rs/pull/9"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-emerald-900 dark:hover:text-emerald-100"
                >
                  jrsimog/whatsapp-mcp-rs PR #9
                </a>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                ["100/100", "Score · Grade A"],
                ["47 tools", isEs ? "Auditadas en vivo" : "Audited live"],
                ["26 ms", isEs ? "Duración total" : "Total runtime"],
                ["0 alerts", "Code Scanning SARIF"],
              ].map(([val, lbl]) => (
                <div key={val}>
                  <p className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {val}
                  </p>
                  <p className="text-[11px] text-muted">{lbl}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 p-5">
            <p className="text-xs font-mono uppercase tracking-wider text-muted mb-3">
              {isEs ? "Microbenchmarks Criterion: 50 / 200 herramientas" : "Criterion microbenchmarks: 50 / 200 tools"}
            </p>
            <div className="space-y-3">
              {benchmarks.map((b) => (
                <div key={b.op} className="grid grid-cols-[12rem_1fr_9.5rem] max-sm:grid-cols-1 items-center gap-2 text-xs">
                  <code className="font-mono text-sub font-semibold">{b.op}</code>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-orange-500"
                      style={{ width: `${b.w}%` }}
                    />
                  </div>
                  <span className="font-mono text-muted sm:text-right whitespace-nowrap">
                    {b.t50} / <strong className="text-sub">{b.t200}</strong>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-white/5 p-6">
          <h2 className="text-sub text-lg font-bold mb-2">
            {isEs ? <>Explora <strong>Pactox</strong> v0.2.0</> : <>Explore <strong>Pactox</strong> v0.2.0</>}
          </h2>
          <p className="text-body text-sm leading-relaxed mb-4">
            {isEs
              ? "Publicado con captura stdio y Streamable HTTP/SSE, smoke --execute de solo lectura, comentarios sticky en PRs, imagen distroless GHCR, plantilla Homebrew, metadatos cargo-binstall, binarios estáticos con SHA256SUMS y SLSA provenance para Linux, macOS y Windows bajo licencia dual MIT / Apache-2.0."
              : "Shipped with stdio and Streamable HTTP/SSE capture, read-only smoke --execute, sticky PR comments, distroless GHCR image, Homebrew formula template, cargo-binstall metadata, static binaries with SHA256SUMS and SLSA provenance for Linux, macOS and Windows under dual MIT / Apache-2.0 licensing."}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="https://github.com/jrsimog/pactox"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/20 bg-slate-100 dark:bg-white/10 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-white transition hover:bg-slate-200 dark:hover:bg-white/20"
            >
              <SiGithub /> {isEs ? "Ver repositorio" : "View repository"}
            </a>
            <a
              href="https://jrsimog.github.io/pactox/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-orange-500/35 bg-orange-500/15 px-4 py-2 text-xs font-semibold text-orange-800 dark:text-orange-200 transition hover:bg-orange-500/25"
            >
              {isEs ? "Sitio oficial" : "Official site"}
              <FiExternalLink className="text-[11px]" />
            </a>
            <Link
              to="/projects/pactox"
              className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 transition hover:bg-blue-500/20"
            >
              {isEs ? "Ver caso de estudio" : "Read case study"}
            </Link>
          </div>
        </section>

        <section className="mb-10" aria-labelledby="pactox-sources-heading">
          <SectionTitle id="pactox-sources-heading" className="text-sm mb-3">
            {isEs ? "Fuentes y referencias verificadas" : "Verified sources and references"}
          </SectionTitle>
          <ul className="space-y-2 text-xs text-muted leading-relaxed">
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/Cargo.toml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · Cargo.toml
              </a>{" "}
              {isEs
                ? "Define tokio con features rt, process, io-util y time, reqwest con rustls-tls-webpki-roots y unsafe_code = forbid."
                : "Declares tokio with rt, process, io-util and time features, reqwest with rustls-tls-webpki-roots and unsafe_code = forbid."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-core/Cargo.toml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · pactox-core/Cargo.toml
              </a>{" "}
              {isEs
                ? "Respalda que el núcleo no declara tokio ni clap; solo serde, serde_json, sha2 y thiserror."
                : "Confirms the core crate omits tokio and clap, depending only on serde, serde_json, sha2 and thiserror."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-transport/Cargo.toml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · pactox-transport/Cargo.toml
              </a>{" "}
              {isEs
                ? "Respalda que tokio y reqwest viven en la capa de transporte para captura async."
                : "Confirms tokio and reqwest live in the transport crate for async capture."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-cli/Cargo.toml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · pactox-cli/Cargo.toml
              </a>{" "}
              {isEs
                ? "Respalda que la CLI usa clap y compone pactox-core con pactox-transport sin declarar tokio directo."
                : "Confirms the CLI uses clap and composes pactox-core with pactox-transport without declaring tokio directly."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-core/src/rules.rs"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · rules.rs
              </a>{" "}
              {isEs
                ? "Define las 17 reglas PX-BRK, PX-CMP, PX-TOK, PX-SEC y PX-ANN con sus severidades."
                : "Defines all 17 PX-BRK, PX-CMP, PX-TOK, PX-SEC and PX-ANN rules and severities."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/crates/pactox-cli/src/exit_codes.rs"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · exit_codes.rs
              </a>{" "}
              {isEs
                ? "Declara EXIT_OK 0, EXIT_RUNTIME 2, EXIT_BREAKING 10, EXIT_COMPAT 11, EXIT_BUDGET 12 y EXIT_SECURITY 13."
                : "Declares EXIT_OK 0, EXIT_RUNTIME 2, EXIT_BREAKING 10, EXIT_COMPAT 11, EXIT_BUDGET 12 and EXIT_SECURITY 13."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/action.yml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · action.yml
              </a>{" "}
              {isEs
                ? "Declara inputs http, headers, comment y la resolución version: auto leyendo Cargo.toml."
                : "Declares inputs http, headers, comment and version: auto resolution reading Cargo.toml."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/pactox/blob/v0.2.0/README.md"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/pactox v0.2.0 · README.md
              </a>{" "}
              {isEs
                ? "Documenta los microbenchmarks Criterion de 50 y 200 herramientas y el empaquetado GHCR, Homebrew y cargo-binstall."
                : "Documents Criterion microbenchmarks for 50 and 200 tools plus GHCR, Homebrew and cargo-binstall packaging."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/whatsapp-mcp-rs/blob/main/.github/workflows/mcp-contract.yml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/whatsapp-mcp-rs · mcp-contract.yml
              </a>{" "}
              {isEs
                ? "Workflow real con jrsimog/pactox v0.1.0 pineado al SHA 527209c1 y subida de pactox.sarif."
                : "Live workflow pinning jrsimog/pactox v0.1.0 to SHA 527209c1 and uploading pactox.sarif."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/whatsapp-mcp-rs/blob/main/mcp.lock.json"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/whatsapp-mcp-rs · mcp.lock.json
              </a>{" "}
              {isEs
                ? "Snapshot real que respalda las 47 herramientas, 3 resources y 3 prompts auditados."
                : "Committed snapshot backing the 47 tools, 3 resources and 3 prompts audited."}
            </li>
            <li>
              <a
                href="https://github.com/jrsimog/whatsapp-mcp-rs/pull/9"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                jrsimog/whatsapp-mcp-rs · PR #9
              </a>{" "}
              {isEs
                ? "Ejecución real en CI con Score 100/100 Grade A y cero alertas nuevas en Code Scanning."
                : "Live CI run recording Score 100/100 Grade A and zero new Code Scanning alerts."}
            </li>
            <li>
              <a
                href="https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                OASIS SARIF 2.1.0 Specification
              </a>{" "}
              {isEs
                ? "Formato estándar para resultados de análisis estático."
                : "Standard interchange format for static analysis results."}
            </li>
            <li>
              <a
                href="https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/uploading-a-sarif-file-to-github"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                GitHub Docs · Uploading a SARIF file to GitHub
              </a>{" "}
              {isEs
                ? "Integración con GitHub Code Scanning."
                : "GitHub Code Scanning integration docs."}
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

export default PactoxArticle;
