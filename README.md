# Report Builder App

A three-panel React application for creating and manipulating reports with AG Grid/Charts visualization, a chat-based agent interface, and BigQuery data preview.

## Features

- **Left Panel**: Report artifact display using AG Grid and AG Charts
- **Center Panel**: Source data preview from BigQuery queries
- **Right Panel**: Chat-based agent interface for natural language report building

## Tech Stack

- React 18+ with TypeScript
- AG Grid Community for tables
- AG Charts for visualizations
- Zustand for state management
- React Resizable Panels for layout
- OpenAI GPT-4 for natural language understanding
- Google Cloud BigQuery for data queries
- Mock data service for development

## Getting Started

### Installation

```bash
npm install
```

### LLM Setup (Required for Chat Agent)

The chat agent uses OpenAI's GPT models. You need to configure an API key:

1. Get an API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create a `.env` file in the project root:
   ```
   VITE_OPENAI_API_KEY=your-api-key-here
   ```
3. Restart the dev server

See [LLM_SETUP.md](./LLM_SETUP.md) for detailed setup instructions.

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

## Usage

### Chat Interface

The agent uses OpenAI GPT-4 to understand natural language and execute actions:

- **Query Data**: "show sales data by month", "get user analytics", "query products"
- **Add Widgets**: "add a bar chart", "create a table", "add a line chart", "add a pie chart"
- **Combined**: "show sales data and add a bar chart"
- **Natural Language**: The agent understands context and can handle complex requests

The agent has access to two tools:
1. **BigQuery Query Execution** - Runs SQL queries against your data
2. **Widget Creation** - Creates tables and charts from query results

### Mock Data Mode

By default, the app runs in mock data mode. The mock data service generates sample data based on query keywords:
- Sales/Revenue queries → Monthly sales data
- User/Customer queries → Regional user data
- Product queries → Product inventory data

### BigQuery Integration

To use real BigQuery queries:

1. Configure the Google Cloud MCP server
2. Update `BigQueryService` to set `useMockData: false`
3. Ensure proper authentication is set up

## Project Structure

```
src/
├── components/
│   ├── layout/          # Layout components (panels, resizable)
│   ├── report/          # Report viewer and widgets
│   ├── data/            # Data preview components
│   └── chat/            # Chat interface components
├── services/            # BigQuery, MCP, and mock data services
├── store/               # Zustand state management
├── hooks/               # Custom React hooks
├── types/               # TypeScript type definitions
└── utils/               # Utility functions
```

## State Management

The app uses Zustand for global state management, tracking:
- Current report and widgets
- Active queries and results
- Chat messages
- BigQuery connection status

## Report Templates

Predefined report templates are available in `src/components/report/templates/reportTemplates.ts`:
- Sales Dashboard
- User Analytics
- Product Overview

## Development Notes

- Reports are saved to localStorage
- Mock data is generated based on SQL query keywords
- The agent uses OpenAI GPT-4 with function calling for intelligent responses
- Widgets are linked to queries via queryId
- API keys are stored in `.env` file (not committed to git)

## Architecture

The app uses **Option 2: Direct Browser API Calls** architecture:
- LLM API calls made directly from the browser
- BigQuery queries via REST API
- Tool execution handled in the frontend

⚠️ **Security Note**: API keys are visible in the browser bundle. For production, consider migrating to a backend proxy (see [LLM_ARCHITECTURE.md](./LLM_ARCHITECTURE.md)).

## Future Enhancements

- Streaming responses for better UX
- Backend API proxy for production security
- More tools (update widget, delete widget, etc.)
- Report export functionality
- More chart types and customization options
- Drag-and-drop widget reordering
