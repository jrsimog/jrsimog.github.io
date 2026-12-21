export const projects = [
  {
    id: "pactox",
    name: "Pactox",
    description_es:
      "Auditor offline en Rust para contratos MCP: captura stdio y Streamable HTTP/SSE, diffs con SemVer, compatibilidad multi-LLM, tokens, seguridad y SARIF 2.1.0.",
    description_en:
      "Offline Rust auditor for MCP contracts: stdio and Streamable HTTP/SSE capture, SemVer diffs, multi-LLM compatibility, token budgets, security and SARIF 2.1.0.",
    problem_es:
      "Las pruebas unitarias verifican que el código de un servidor MCP responde bien en local, pero no detectan cambios silenciosos en tools/list, esquemas JSON incompatibles entre Claude, Gemini y OpenAI, crecimiento descontrolado de tokens en cada PR ni inyecciones ocultas con Unicode invisible o escapes ANSI.",
    problem_en:
      "Unit tests verify that an MCP server handler works locally, yet miss silent breaking drift in tools/list, JSON Schema incompatibilities across Claude, Gemini and OpenAI, PR token bloat and hidden prompt-injection vectors using invisible Unicode or raw ANSI escapes.",
    solution_es:
      "Un binario estático en Rust Edition 2024 dividido en tres crates: pactox-core con toda la lógica pura sin I/O, pactox-transport para captura stdio y Streamable HTTP o SSE legado acotada a 16 MiB y 100 páginas con redacción de credenciales y smoke --execute solo lectura, y pactox-cli con configuración estricta .pactox.toml. Ejecuta 17 reglas deterministas en 5 motores, genera lockfiles canónicos SHA-256, códigos de salida de CI del 0 al 13, comentarios sticky sanitizados en PRs, reportes SARIF 2.1.0 para GitHub Code Scanning y GitHub Action pineable por SHA con SHA256SUMS y SLSA provenance para 5 targets.",
    solution_en:
      "A single static Rust Edition 2024 binary split across three crates: pactox-core with pure I/O-free domain logic, pactox-transport for bounded stdio and Streamable HTTP or legacy SSE capture capped at 16 MiB and 100 pages with credential redaction and read-only smoke --execute, and pactox-cli with strict .pactox.toml parsing. It runs 17 deterministic rules across 5 engines, emits canonical SHA-256 lockfiles, CI exit codes 0 through 13, sanitized sticky PR comments, SARIF 2.1.0 reports for GitHub Code Scanning and a SHA-pinnable GitHub Action with SHA256SUMS and SLSA provenance across 5 release targets.",
    outcome_es:
      "Auditorías offline en 396.5 µs para 50 herramientas y 1.47 ms para 200 herramientas según Criterion. Validado en producción sobre whatsapp-mcp-rs PR #9 con Score 100/100 Grade A, 47 herramientas analizadas en 26 ms y cero alertas en GitHub Code Scanning.",
    outcome_en:
      "Offline audits completing in 396.5 µs for 50 tools and 1.47 ms for 200 tools in Criterion benchmarks. Validated in live CI on whatsapp-mcp-rs PR #9 with Score 100/100 Grade A, 47 tools audited in 26 ms and zero GitHub Code Scanning alerts.",
    date: "Dic 2026",
    stack: ["Rust", "MCP", "GitHub Actions"],
    screenshots: [
      "/projects/pactox-hero.png",
      "/projects/pactox-radar.png",
    ],
    repo: "https://github.com/jrsimog/pactox",
    demo: "https://jrsimog.github.io/pactox/",
  },
  {
    id: "whatsapp-mcp-rs",
    name: "whatsapp-mcp-rs",
    description_es:
      "Daemon y servidor MCP nativo en Rust para WhatsApp con SQLite WAL+FTS5, búsqueda en milisegundos, seguridad por capas, webhooks HMAC y telemetría.",
    description_en:
      "Native Rust WhatsApp daemon and MCP server with SQLite WAL+FTS5, millisecond search, layered security, HMAC webhooks and live telemetry.",
    problem_es:
      "Conectar asistentes de IA a mensajería personal exige límites de seguridad estrictos, bajo consumo de memoria, identidad consistente entre @lid y números telefónicos y búsqueda rápida sobre decenas de miles de mensajes sin depender de runtimes pesados de Node o Python.",
    problem_en:
      "Connecting AI assistants to personal messaging demands strict security boundaries, low memory usage, consistent @lid to phone identity mapping and fast search across tens of thousands of messages without heavy Node or Python runtimes.",
    solution_es:
      "Binario único compilado en Rust 1.96+ con arquitectura hexagonal sobre whatsapp-rust 0.9, SQLite WAL separado entre escritor y 2 a 6 lectores con índice FTS5 y normalización de acentos. Expone 47 herramientas anotadas por defecto, un perfil compacto lean de 14 herramientas, 68 en total con toolsets opcionales, Resources con suscripciones en vivo y Prompts. Incluye política fail-closed, fence anti prompt-injection con nonce aleatorio, webhooks HMAC-SHA256 con protección SSRF, actualizador staged con SHA-256 y UI local multi-navegador para emparejar QR.",
    solution_en:
      "Single compiled Rust 1.96+ binary built with hexagonal boundaries over whatsapp-rust 0.9, split SQLite WAL storage with one writer and 2 to 6 read-only readers plus accent-folded FTS5 search. Exposes 47 default annotated tools, a lean 14-tool profile, 68 total across opt-in toolsets, live-subscribed Resources and Prompts. Includes fail-closed security policies, random-nonce prompt-injection fencing, SSRF-guarded HMAC-SHA256 webhooks, a staged SHA-256 auto-updater and a multi-browser local UI for QR pairing.",
    outcome_es:
      "Binario v0.4.0 de 28 MB con 6.1 MB de RAM privada en el daemon, 0.0% de CPU en reposo, initialize MCP en frío en 5.70 ms y búsqueda FTS5 sobre 55,789 mensajes entre 15.4 y 38.3 ms. Publicado en GitHub Releases con .deb, tarballs multi-arquitectura, SLSA provenance e imagen Docker en GHCR.",
    outcome_en:
      "28 MB v0.4.0 binary running at 6.1 MB private daemon RAM, 0.0% idle CPU, 5.70 ms cold MCP initialize and 15.4 to 38.3 ms FTS5 search over 55,789 messages. Shipped on GitHub Releases with .deb packages, cross-platform archives, SLSA provenance and GHCR Docker images.",
    date: "Dic 2026",
    stack: ["Rust", "MCP", "SQLite", "Docker"],
    screenshots: [
      "/projects/whatsapp-mcp-overview.png",
      "/projects/whatsapp-mcp-arch.png",
    ],
    repo: "https://github.com/jrsimog/whatsapp-mcp-rs",
    demo: null,
  },
  {
    id: "instagram-mcp-rs",
    name: "instagram-mcp-rs",
    description_es:
      "Servidor MCP nativo en Rust para Instagram con login oficial multi-navegador, analítica SQLite WAL, pacing 0 a 100, watcher de DMs y Meta Graph API v26+.",
    description_en:
      "Pure-Rust Instagram MCP server with official multi-browser login, SQLite WAL analytics, 0 to 100 pacing, DM watching and optional Meta Graph API v26+.",
    problem_es:
      "Integrar Instagram con asistentes de IA suele exponer credenciales, provocar bloqueos de cuenta por automatización agresiva y carecer de trazabilidad o protección contra prompt injection en mensajes directos y metadatos externos.",
    problem_en:
      "Integrating Instagram with AI assistants often risks credential exposure, triggers action blocks from aggressive automation and lacks audit trails or prompt-injection defenses across direct messages and external metadata.",
    solution_es:
      "Binario único en Rust sin dependencias de Python, Node ni Playwright. Abre el navegador real en instagram.com para login oficial y 2FA guardando solo cookies con permisos 0600, nunca contraseñas. Gestiona snapshots de seguidores en SQLite WAL, importación offline desde exportaciones .zip oficiales, modo solo lectura por defecto que oculta las 22 herramientas mutantes, tokens de confirmación de un solo uso, pacing conservador 0 a 100 con enfriamiento automático de 24 h o 48 h ante 429 o challenge, watcher de DMs en segundo plano e Insights opcionales vía Meta Graph API v26+.",
    solution_en:
      "Single Rust binary with zero Python, Node or Playwright runtime dependencies. Opens a real browser on instagram.com for official login and 2FA while storing only 0600 session cookies and never passwords. Handles follower snapshots in SQLite WAL, zero-API official .zip export imports, strict read-only default hiding all 22 mutating tools, single-use confirmation tokens, conservative 0 to 100 pacing with automatic 24h or 48h cooldowns on 429 or challenge, background DM watching and optional Meta Graph API v26+ Insights.",
    outcome_es:
      "Binario v0.1.0 de 11 MB, initialize MCP en frío en 16.86 ms, tools/list de 46 herramientas solo lectura en 1.18 ms, 68 herramientas totales en 7 toolsets, 6 Resources, 4 Prompts, suite 51/51 en verde y cero warnings de Clippy.",
    outcome_en:
      "11 MB v0.1.0 binary, 16.86 ms cold MCP initialize, 1.18 ms tools/list for 46 read-only tools, 68 tools across 7 toolsets, 6 Resources, 4 Prompts, 51/51 passing tests and zero Clippy warnings.",
    date: "Dic 2026",
    stack: ["Rust", "MCP", "SQLite"],
    screenshots: [
      "/projects/instagram-mcp-overview.png",
      "/projects/instagram-mcp-arch.png",
    ],
    repo: "https://github.com/jrsimog/instagram-mcp-rs",
    demo: null,
  },
  {
    id: "progreso",
    name: "Sistema de Inventario",
    description_es:
      "Sistema de gestión de inventario, ventas y apartados con POS multidivisa (USD, VES, EUR), control de stock multi-ubicación y generación de QR / EAN13.",
    description_en:
      "Inventory, sales and layaway management system with multi-currency POS (USD, VES, EUR), multi-location stock control and QR / EAN13 generation.",
    problem_es:
      "Un comercio con inventario repartido en varias ubicaciones y precios en más de una divisa (USD, VES, EUR) que llevaba todo el control de forma muy simple, en hojas de cálculo y cuadernos: stock desactualizado y sin etiquetado, apartados sin seguimiento y referencias de productos que dependían de la memoria del propietario.",
    problem_en:
      "A business with inventory spread across several locations and prices in more than one currency (USD, VES, EUR) that kept track of everything in a very simple way, in spreadsheets and paper notebooks: outdated stock with no labeling, layaways with no follow-up and product references that relied on the owner's memory.",
    solution_es:
      "Aplicación web con POS integrado construida con Symfony, Twig y MySQL, empaquetada con Docker para poder desplegarse en cualquier entorno, desde un VPS hasta la nube. Cubre el ciclo completo del comercio: productos con categorías y proveedores, stock por ubicación con movimientos y traslados, ventas, apartados con abonos, devoluciones y registro de clientes. Las tasas de cambio se actualizan por divisa (BCV, Alcambio, Euro), las etiquetas QR y EAN13 se generan automáticamente, y un dashboard resume ventas, ingresos y alertas tempranas de stock mínimo, con seguimiento de eventos vía la API de Telegram. Incluye gestión de usuarios con roles y recuperación de contraseña.",
    solution_en:
      "Web application with an integrated POS built with Symfony, Twig and MySQL, packaged with Docker so it can run in any environment, from a VPS to the cloud. It covers the full retail cycle: products with categories and suppliers, per-location stock with movements and transfers, sales, layaways with partial payments, returns and customer records. Exchange rates update per currency (BCV, Alcambio, Euro), QR and EAN13 labels are generated automatically, and a dashboard summarizes sales, income and early minimum-stock alerts, with event tracking via the Telegram API. It includes user management with roles and password recovery.",
    outcome_es:
      "Inventario centralizado y trazable entre ubicaciones, ventas en tres divisas sin conversiones manuales y etiquetado de productos generado por el sistema.",
    outcome_en:
      "Centralized, traceable inventory across locations, sales in three currencies without manual conversions and product labeling generated by the system.",
    date: "Jun 2026",
    stack: ["Symfony", "Twig", "MySQL", "Docker"],
    screenshots: [
      "/projects/progreso-login.png",
      "/projects/progreso-dashboard.png",
      "/projects/progreso-config.png",
      "/projects/progreso-recovery.png",
    ],
    repo: null,
    demo: null,
  },
];
