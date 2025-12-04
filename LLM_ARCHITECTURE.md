# LLM Integration Architecture Recommendations

## Current State
- Pure frontend React app (Vite)
- No backend infrastructure
- MCP SDK available but Node.js only (requires backend)
- BigQuery can work via REST API from browser
- Rule-based chat agent (needs LLM upgrade)

## Architecture Options

### Option 1: Backend API Proxy (Recommended) ⭐

**Architecture:**
```
Frontend (React) 
  → Backend API (Node.js/Express/Fastify)
    → LLM Provider (OpenAI/Anthropic/etc.)
    → MCP Server (BigQuery tools)
```

**Implementation:**
- Create a lightweight Node.js backend
- Expose REST API endpoints for chat
- Handle LLM API calls server-side
- Integrate MCP server for tool calling
- Support streaming responses

**Pros:**
- ✅ Secure (API keys on server)
- ✅ Can use MCP tools natively
- ✅ Supports streaming responses
- ✅ Rate limiting & caching
- ✅ Better error handling
- ✅ Can add authentication
- ✅ Supports function/tool calling

**Cons:**
- ❌ Requires backend infrastructure
- ❌ Additional deployment complexity
- ❌ More code to maintain

**Tech Stack:**
- Backend: Node.js + Express/Fastify
- LLM: OpenAI API / Anthropic Claude
- MCP: @modelcontextprotocol/sdk
- Streaming: Server-Sent Events (SSE) or WebSocket

---

### Option 2: Direct Browser API Calls

**Architecture:**
```
Frontend (React)
  → LLM Provider API (OpenAI/Anthropic)
  → BigQuery REST API (already works)
```

**Implementation:**
- Call LLM APIs directly from frontend
- Use API keys stored in environment variables
- Handle tool calling in frontend
- Use BigQuery REST API for queries

**Pros:**
- ✅ Simple - no backend needed
- ✅ Fast development
- ✅ Works with existing BigQuery setup

**Cons:**
- ❌ API keys exposed in frontend (security risk)
- ❌ Can't use MCP tools directly
- ❌ Harder to implement streaming
- ❌ Rate limiting on client
- ❌ CORS issues possible
- ❌ No server-side caching

**Tech Stack:**
- LLM: OpenAI SDK / Anthropic SDK
- Tool calling: Manual function calling
- Streaming: Fetch API with ReadableStream

---

### Option 3: Serverless Functions (Vercel/Netlify/AWS Lambda)

**Architecture:**
```
Frontend (React)
  → Serverless Functions
    → LLM Provider API
    → MCP Server (if supported)
```

**Implementation:**
- Use Vercel/Netlify Functions or AWS Lambda
- Handle LLM calls in serverless functions
- MCP might be challenging (Node.js runtime limitations)

**Pros:**
- ✅ No server management
- ✅ Auto-scaling
- ✅ Pay-per-use
- ✅ Easy deployment

**Cons:**
- ❌ Cold start latency
- ❌ MCP integration may be limited
- ❌ Function timeout limits
- ❌ Streaming can be complex

**Tech Stack:**
- Platform: Vercel/Netlify/AWS Lambda
- LLM: OpenAI API / Anthropic API

---

### Option 4: Hybrid - Backend for LLM + Direct BigQuery

**Architecture:**
```
Frontend (React)
  → Backend API (LLM only)
  → BigQuery REST API (direct from frontend)
```

**Implementation:**
- Backend handles LLM calls and tool orchestration
- Frontend calls BigQuery REST API directly
- LLM returns tool calls, frontend executes them

**Pros:**
- ✅ Secure LLM API keys
- ✅ BigQuery auth already works
- ✅ Simpler backend (LLM only)
- ✅ Can use MCP for other tools

**Cons:**
- ❌ Tool execution split between frontend/backend
- ❌ More complex coordination
- ❌ State management complexity

---

## Recommended Architecture: Option 1 (Backend API Proxy)

### Why?
1. **Security**: API keys stay on server
2. **MCP Integration**: Can use MCP tools natively
3. **Tool Calling**: LLM can call functions seamlessly
4. **Streaming**: Better UX with streaming responses
5. **Scalability**: Can add caching, rate limiting, etc.
6. **Future-proof**: Easy to add more tools/features

### Implementation Plan

#### Phase 1: Basic Backend Setup
```
backend/
├── server.ts          # Express/Fastify server
├── routes/
│   └── chat.ts        # Chat API endpoint
├── services/
│   ├── llmService.ts  # LLM API wrapper
│   └── toolService.ts # Tool execution (BigQuery, widgets)
└── mcp/
    └── bigquery.ts    # MCP BigQuery server integration
```

#### Phase 2: LLM Integration
- Choose provider (OpenAI GPT-4 / Claude 3.5)
- Implement streaming support
- Add function/tool calling definitions
- Create system prompts

#### Phase 3: Tool Calling
- Define tools: `execute_bigquery_query`, `add_widget`, `update_widget`
- Implement tool execution handlers
- Integrate with MCP for BigQuery
- Connect to frontend state

#### Phase 4: Frontend Integration
- Create `LLMService` to call backend API
- Update `useChat` hook to use LLM
- Add streaming message display
- Handle tool call responses

### Tool Definitions

```typescript
const tools = [
  {
    type: "function",
    function: {
      name: "execute_bigquery_query",
      description: "Execute a BigQuery SQL query and return results",
      parameters: {
        type: "object",
        properties: {
          sql: {
            type: "string",
            description: "The SQL query to execute"
          },
          queryId: {
            type: "string",
            description: "Optional query ID for caching"
          }
        },
        required: ["sql"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "add_widget_to_report",
      description: "Add a visualization widget to the current report",
      parameters: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: ["grid", "chart"],
            description: "Widget type"
          },
          title: {
            type: "string",
            description: "Widget title"
          },
          chartType: {
            type: "string",
            enum: ["bar", "line", "pie", "area", "scatter"],
            description: "Chart type if type is 'chart'"
          },
          queryId: {
            type: "string",
            description: "Query ID to link widget to"
          },
          config: {
            type: "object",
            description: "Widget configuration (xAxis, yAxis, etc.)"
          }
        },
        required: ["type", "title"]
      }
    }
  }
];
```

### API Endpoints

```
POST /api/chat
  Request: { messages: ChatMessage[], tools?: boolean }
  Response: Streaming SSE or WebSocket

POST /api/chat/tools/execute
  Request: { tool: string, parameters: object }
  Response: { result: any }
```

### System Prompt

```
You are an AI assistant that helps users build data reports. You can:
1. Execute BigQuery SQL queries to fetch data
2. Create visualization widgets (tables, charts) from query results
3. Answer questions about the data and reports

When a user asks to see data, execute a query first, then optionally create a widget.
When a user asks to add a chart, use the most recent query results.
Always explain what you're doing in natural language.
```

---

## Alternative: Quick Start with Option 2

If you need to move fast and can accept the security trade-offs:

1. Use environment variables for API keys (still visible in bundle)
2. Implement direct OpenAI/Anthropic API calls
3. Manual function calling in frontend
4. Upgrade to Option 1 later

**Quick Implementation:**
- Add `openai` or `@anthropic-ai/sdk` package
- Create `LLMService` class
- Update `useChat` to call LLM
- Handle tool calls in frontend

---

## Recommendation Summary

**For Production**: **Option 1 (Backend API Proxy)**
- Best security
- Full MCP integration
- Best user experience
- Most scalable

**For MVP/Prototype**: **Option 2 (Direct API)**
- Fastest to implement
- Good for testing
- Can migrate to Option 1 later

**Migration Path:**
1. Start with Option 2 to validate
2. Build Option 1 backend in parallel
3. Migrate when ready for production

---

## Next Steps

1. **Decide on approach** (recommend Option 1)
2. **Choose LLM provider** (OpenAI GPT-4 or Claude 3.5)
3. **Set up backend** (if Option 1)
4. **Implement tool calling**
5. **Update frontend integration**
6. **Add streaming support**
7. **Test and iterate**

