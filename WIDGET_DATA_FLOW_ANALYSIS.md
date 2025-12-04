# Widget Data Flow Analysis

## Current Flow

### 1. Query Execution Flow ✅

```
Agent calls execute_bigquery_query tool
  ↓
useChat.ts: executeToolCall('execute_bigquery_query')
  ↓
useBigQuery.executeQuery(sql, queryId?)
  ↓
  - Creates Query object with id = queryId || `query-${Date.now()}`
  - Calls setActiveQuery(query) 
  - Calls addQuery(query) → stores in queries array
  - Executes query via bigQueryService
  - Updates query with result: updateQuery(id, { result, status: 'success' })
  - Calls setActiveQuery(successQuery)
  ↓
Returns result to LLM
```

**Status:** ✅ Working - Query is executed and stored correctly

### 2. Widget Creation Flow ⚠️

```
Agent calls add_widget_to_report tool
  ↓
useChat.ts: executeToolCall('add_widget_to_report')
  ↓
  - Extracts queryId from args (optional)
  - Uses: queryId || activeQuery?.id || `query-${Date.now()}`
  ↓
useReport.addWidget(widget)
  ↓
  - Creates widget with queryId
  - Adds widget to currentReport.widgets
```

**Status:** ⚠️ **PROBLEM IDENTIFIED** - Query ID might not match

### 3. Widget Display Flow ✅

```
ReportWidget component renders
  ↓
Looks up query: queries.find(q => q.id === widget.queryId) || activeQuery
  ↓
Extracts data from widgetQuery.result
  ↓
Displays in grid or chart
```

**Status:** ✅ Logic is correct, but depends on queryId matching

## Problems Identified

### Problem 1: Query ID Mismatch 🔴

**Issue:** When the agent creates a widget, it doesn't know the exact query ID that was generated.

**Scenario:**
1. Agent calls `execute_bigquery_query` with `sql` but no `queryId`
2. System generates: `query-1234567890`
3. Query is stored with this ID
4. Agent calls `add_widget_to_report` with `queryId: undefined`
5. System uses: `activeQuery?.id` (should work) OR generates new ID (WRONG!)

**Code Location:**
- `useChat.ts` line 226: `const widgetQueryId = queryId || activeQuery?.id;`
- `useChat.ts` line 234: `queryId: widgetQueryId || `query-${Date.now()}`;`

**The Fallback Problem:**
If `activeQuery` is null or doesn't match, a NEW query ID is generated, which won't exist in the queries array!

### Problem 2: LLM Doesn't Know Query IDs 🔴

**Issue:** The LLM response doesn't include the query ID that was created.

**Current Response:**
```typescript
return {
  success: true,
  rowCount: result.rowCount,
  columns: result.columns,
  message: `Query returned ${result.rowCount} rows`,
};
```

**Missing:** The actual `queryId` that was used/created!

### Problem 3: Race Condition (Potential) ⚠️

**Issue:** If widget is created before query is fully stored, lookup might fail.

**Unlikely but possible:** The `addQuery` and `updateQuery` are synchronous, so this should be fine.

## Root Cause

The **primary issue** is that when `add_widget_to_report` is called:
1. If the agent doesn't provide `queryId` (which it often won't know)
2. And `activeQuery` is somehow not set or doesn't match
3. A new query ID is generated that doesn't exist in the queries array
4. Widget is created with a non-existent queryId
5. `ReportWidget` can't find the query → shows empty

## Solutions

### Solution 1: Return Query ID to LLM ✅ (Recommended)

**Fix:** Make sure the LLM knows the query ID after execution.

**Changes needed:**
1. Return `queryId` in the tool response
2. Update system prompt to use the returned queryId
3. Ensure widget creation uses the correct queryId

### Solution 2: Always Use activeQuery ✅ (Quick Fix)

**Fix:** Don't generate a new queryId if activeQuery exists.

**Changes needed:**
- Remove the fallback `query-${Date.now()}` generation
- Throw error if no queryId and no activeQuery

### Solution 3: Pass Query ID in Tool Response ✅ (Best)

**Fix:** Return the actual query ID from execute_bigquery_query.

**Changes needed:**
- Return `queryId` in the tool response
- Update LLM to use this queryId when creating widgets

## Recommended Fix

**Combine Solutions 1 & 3:**

1. **Return queryId from execute_bigquery_query:**
   ```typescript
   return {
     success: true,
     queryId: id, // The actual query ID used
     rowCount: result.rowCount,
     columns: result.columns,
     message: `Query returned ${result.rowCount} rows`,
   };
   ```

2. **Update add_widget_to_report to require queryId:**
   ```typescript
   const widgetQueryId = queryId || activeQuery?.id;
   if (!widgetQueryId) {
     throw new Error('No query available. Please execute a query first.');
   }
   // Remove the fallback generation
   ```

3. **Update system prompt:**
   - Tell agent to use the queryId returned from execute_bigquery_query
   - Or use the most recent query if not specified

