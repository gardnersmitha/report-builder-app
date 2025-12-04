import type { QueryResult } from '../types/query';
import type { BigQueryConfig } from '../types/bigquery';

/**
 * Service for authenticating with Google Cloud and executing BigQuery queries
 * using the BigQuery REST API.
 */
export class BigQueryAPIService {
  private config: BigQueryConfig | null = null;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  setConfig(config: BigQueryConfig | null) {
    this.config = config;
    this.accessToken = null; // Reset token when config changes
  }

  /**
   * Get an access token using the service account key
   */
  private async getAccessToken(): Promise<string> {
    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    // Check if we have a valid cached token
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    if (!this.config.serviceAccountKey) {
      throw new Error('Service account key is required for authentication');
    }

    try {
      const serviceAccount = JSON.parse(this.config.serviceAccountKey);
      
      // Create JWT for service account authentication
      const jwt = await this.createJWT(serviceAccount);
      
      // Exchange JWT for access token
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion: jwt,
        }),
      });

      if (!tokenResponse.ok) {
        const error = await tokenResponse.text();
        throw new Error(`Failed to get access token: ${error}`);
      }

      const tokenData = await tokenResponse.json();
      this.accessToken = tokenData.access_token;
      // Set expiry to 5 minutes before actual expiry for safety
      this.tokenExpiry = Date.now() + (tokenData.expires_in - 300) * 1000;
      
      return this.accessToken;
    } catch (error) {
      console.error('Error getting access token:', error);
      throw error;
    }
  }

  /**
   * Create a JWT for service account authentication
   */
  private async createJWT(serviceAccount: any): Promise<string> {
    const header = {
      alg: 'RS256',
      typ: 'JWT',
    };

    const now = Math.floor(Date.now() / 1000);
    const claim = {
      iss: serviceAccount.client_email,
      sub: serviceAccount.client_email,
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600, // 1 hour
      iat: now,
      scope: 'https://www.googleapis.com/auth/bigquery',
    };

    const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const encodedClaim = btoa(JSON.stringify(claim)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    
    const signatureInput = `${encodedHeader}.${encodedClaim}`;
    
    // Import the private key
    const privateKey = serviceAccount.private_key.replace(/\\n/g, '\n');
    const keyBuffer = this.pemToArrayBuffer(privateKey);
    
    // Try to determine if it's PKCS1 or PKCS8
    const isPKCS1 = privateKey.includes('BEGIN RSA PRIVATE KEY');
    
    let key: CryptoKey;
    try {
      // Try PKCS8 first (most common for service accounts)
      key = await crypto.subtle.importKey(
        'pkcs8',
        keyBuffer,
        {
          name: 'RSASSA-PKCS1-v1_5',
          hash: 'SHA-256',
        },
        false,
        ['sign']
      );
    } catch (error) {
      // If PKCS8 fails and it's PKCS1, we need to convert
      // For now, throw a helpful error message
      if (isPKCS1) {
        throw new Error(
          'PKCS1 format keys require conversion. Please use a PKCS8 format key, ' +
          'or consider using a library like jsrsasign for PKCS1 support in the browser.'
        );
      }
      throw new Error(`Failed to import private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Sign the JWT
    const signature = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      key,
      new TextEncoder().encode(signatureInput)
    );

    const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    return `${signatureInput}.${encodedSignature}`;
  }

  /**
   * Convert PEM format private key to ArrayBuffer for Web Crypto API
   * Handles both PKCS1 (RSA PRIVATE KEY) and PKCS8 (PRIVATE KEY) formats
   */
  private pemToArrayBuffer(pem: string): ArrayBuffer {
    // Remove headers and whitespace
    const base64 = pem
      .replace(/-----BEGIN (RSA )?PRIVATE KEY-----/, '')
      .replace(/-----END (RSA )?PRIVATE KEY-----/, '')
      .replace(/\s/g, '');
    
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // If it's PKCS1 format (RSA PRIVATE KEY), we need to convert to PKCS8
    // For now, try PKCS8 first, if that fails we'll need to convert
    return bytes.buffer;
  }
  
  /**
   * Convert PKCS1 RSA key to PKCS8 format
   * This is a simplified conversion - for production, consider using a library
   */
  private convertPKCS1ToPKCS8(pkcs1Key: ArrayBuffer): ArrayBuffer {
    // This is a complex conversion. For now, we'll try to use the key as-is
    // In production, you might want to use a library like 'node-forge' or 'jsrsasign'
    // For browser, we can try importing as PKCS1 if the browser supports it
    // Otherwise, we'll need to do the ASN.1 conversion
    return pkcs1Key;
  }

  /**
   * Execute a BigQuery query using the REST API
   * Uses synchronous query API for simplicity (works for most queries)
   * Handles pagination to fetch all rows
   */
  async executeQuery(sql: string, projectId: string): Promise<QueryResult> {
    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    const accessToken = await this.getAccessToken();
    const project = projectId || this.config.projectId;

    // Collect all rows across pages
    let allRows: any[] = [];
    let pageToken: string | undefined = undefined;
    let schema: any = null;
    let totalRows: number | undefined = undefined;
    let jobReference: any = null;

    do {
      // Use synchronous query API (jobs.query)
      // This is simpler and works for most queries
      // For very large queries, you might want to use async jobs
      const requestBody: any = {
        query: sql,
        useLegacySql: false,
        useQueryCache: true,
        maxResults: 10000, // Maximum rows per page (BigQuery limit is 10MB or 10k rows)
      };

      if (pageToken) {
        requestBody.pageToken = pageToken;
      }

      const queryResponse = await fetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/queries`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (!queryResponse.ok) {
        const errorText = await queryResponse.text();
        let errorMessage = `Failed to execute query: ${errorText}`;
        try {
          const errorJson = JSON.parse(errorText);
          if (errorJson.error?.message) {
            errorMessage = errorJson.error.message;
          }
        } catch {
          // Use the text as-is
        }
        throw new Error(errorMessage);
      }

      const queryResult = await queryResponse.json();
      
      // Check for query errors
      if (queryResult.errors && queryResult.errors.length > 0) {
        throw new Error(`Query failed: ${JSON.stringify(queryResult.errors)}`);
      }

      // If jobComplete is false, the query is still running (shouldn't happen with sync API)
      if (queryResult.jobComplete === false) {
        // Fallback to async job approach
        return this.executeQueryAsync(sql, project, accessToken);
      }

      // Store schema from first page
      if (!schema && queryResult.schema) {
        schema = queryResult.schema;
      }

      // Store totalRows from first page
      if (totalRows === undefined && queryResult.totalRows) {
        totalRows = parseInt(queryResult.totalRows);
      }

      // Store jobReference for potential async fallback
      if (!jobReference && queryResult.jobReference) {
        jobReference = queryResult.jobReference;
      }

      // Accumulate rows from this page
      if (queryResult.rows && Array.isArray(queryResult.rows)) {
        allRows = allRows.concat(queryResult.rows);
      }

      // Check if there are more pages
      pageToken = queryResult.pageToken;
    } while (pageToken);

    // Format the complete result with all rows
    const completeResult = {
      schema,
      rows: allRows,
      totalRows: totalRows?.toString() || allRows.length.toString(),
    };

    return this.formatResults(completeResult);
  }

  /**
   * Execute query asynchronously (for large queries)
   */
  private async executeQueryAsync(
    sql: string,
    project: string,
    accessToken: string
  ): Promise<QueryResult> {
    // Create an async job
    const jobResponse = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/jobs`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          configuration: {
            query: {
              query: sql,
              useLegacySql: false,
            },
          },
        }),
      }
    );

    if (!jobResponse.ok) {
      const error = await jobResponse.text();
      throw new Error(`Failed to create query job: ${error}`);
    }

    const job = await jobResponse.json();
    const jobId = job.jobReference.jobId;

    // Poll for job completion
    let jobComplete = false;
    let attempts = 0;
    const maxAttempts = 60; // 5 minutes max wait

    while (!jobComplete && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds

      const statusResponse = await fetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/jobs/${jobId}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (!statusResponse.ok) {
        const error = await statusResponse.text();
        throw new Error(`Failed to check job status: ${error}`);
      }

      const status = await statusResponse.json();
      
      if (status.status.state === 'DONE') {
        if (status.status.errorResult) {
          throw new Error(`Query failed: ${JSON.stringify(status.status.errorResult)}`);
        }
        jobComplete = true;

        // Get query results from the job
        return this.getResultsFromJob(project, jobId, accessToken);
      }

      attempts++;
    }

    if (!jobComplete) {
      throw new Error('Query timed out after 5 minutes');
    }

    throw new Error('Unexpected error executing query');
  }

  /**
   * Get results from a completed job
   */
  private async getResultsFromJob(
    project: string,
    jobId: string,
    accessToken: string
  ): Promise<QueryResult> {
    // Get the job to find the destination table
    const jobResponse = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/jobs/${jobId}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!jobResponse.ok) {
      const error = await jobResponse.text();
      throw new Error(`Failed to get job: ${error}`);
    }

    const job = await jobResponse.json();
    const destinationTable = job.configuration?.query?.destinationTable;
    
    if (destinationTable) {
      // Get results from destination table
      return this.getResultsFromTable(
        project,
        destinationTable.datasetId,
        destinationTable.tableId,
        accessToken
      );
    }

    throw new Error('Unable to find destination table for query results');
  }

  /**
   * Get results from a table
   */
  private async getResultsFromTable(
    project: string,
    datasetId: string,
    tableId: string,
    accessToken: string
  ): Promise<QueryResult> {
    const tableResponse = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/datasets/${datasetId}/tables/${tableId}/data`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!tableResponse.ok) {
      const error = await tableResponse.text();
      throw new Error(`Failed to get table data: ${error}`);
    }

    const tableData = await tableResponse.json();
    return this.formatTableResults(tableData);
  }

  /**
   * Format BigQuery API response to QueryResult
   */
  private formatResults(apiResponse: any): QueryResult {
    // Debug logging (can be removed in production)
    if (process.env.NODE_ENV === 'development') {
      console.log('BigQuery API Response structure:', {
        hasSchema: !!apiResponse.schema,
        hasRows: !!apiResponse.rows,
        rowsCount: apiResponse.rows?.length || 0,
        totalRows: apiResponse.totalRows,
        pageToken: apiResponse.pageToken,
      });
    }
    
    const schema = apiResponse.schema?.fields || [];
    const columns = schema.map((field: any) => field.name);
    
    if (columns.length === 0) {
      console.warn('No columns found in BigQuery response. Response structure:', apiResponse);
    }
    
    // BigQuery API returns rows in the format: rows[].f[].v
    const rows = (apiResponse.rows || []).map((row: any) => {
      if (!row.f || !Array.isArray(row.f)) {
        console.warn('Unexpected row format:', row);
        return [];
      }
      return row.f.map((cell: any) => {
        // Handle different value types
        if (cell.v === null || cell.v === undefined) return null;
        // Try to parse as number if possible
        const num = Number(cell.v);
        if (!isNaN(num) && cell.v !== '' && typeof cell.v !== 'boolean') {
          return num;
        }
        return cell.v;
      });
    });

    // Use totalRows from API if available, otherwise use actual rows length
    const totalRows = apiResponse.totalRows ? parseInt(apiResponse.totalRows) : rows.length;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`Formatted result: ${rows.length} rows extracted, ${columns.length} columns, totalRows: ${totalRows}`);
    }

    // Validate that we have data
    if (rows.length === 0 && totalRows > 0) {
      console.warn(`Warning: API reported ${totalRows} total rows but no rows were returned. This might indicate pagination issues.`);
    }

    return {
      columns,
      rows,
      rowCount: totalRows,
      executionTime: apiResponse.totalBytesProcessed ? undefined : undefined, // Could calculate from job stats
    };
  }

  /**
   * Format table data to QueryResult
   */
  private formatTableResults(tableData: any): QueryResult {
    const schema = tableData.schema?.fields || [];
    const columns = schema.map((field: any) => field.name);
    
    const rows = (tableData.rows || []).map((row: any) => {
      return row.f.map((cell: any) => {
        if (cell.v === null) return null;
        const num = Number(cell.v);
        if (!isNaN(num) && cell.v !== '') {
          return num;
        }
        return cell.v;
      });
    });

    return {
      columns,
      rows,
      rowCount: rows.length,
    };
  }

  /**
   * List all datasets in the project
   */
  async listDatasets(projectId?: string): Promise<Array<{ id: string; friendlyName?: string; location?: string }>> {
    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    const accessToken = await this.getAccessToken();
    const project = projectId || this.config.projectId;

    const response = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/datasets`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Failed to list datasets: ${errorText}`;
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error?.message) {
          errorMessage = errorJson.error.message;
        }
      } catch {
        // Use the text as-is
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return (data.datasets || []).map((dataset: any) => ({
      id: dataset.datasetReference.datasetId,
      friendlyName: dataset.friendlyName,
      location: dataset.location,
    }));
  }

  /**
   * List all tables in a dataset
   */
  async listTables(datasetId: string, projectId?: string): Promise<Array<{ id: string; friendlyName?: string; type?: string }>> {
    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    const accessToken = await this.getAccessToken();
    const project = projectId || this.config.projectId;

    const response = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/datasets/${datasetId}/tables`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Failed to list tables: ${errorText}`;
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error?.message) {
          errorMessage = errorJson.error.message;
        }
      } catch {
        // Use the text as-is
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return (data.tables || []).map((table: any) => ({
      id: table.tableReference.tableId,
      friendlyName: table.friendlyName,
      type: table.type,
    }));
  }

  /**
   * Get schema for a specific table
   */
  async getTableSchema(datasetId: string, tableId: string, projectId?: string): Promise<{
    tableId: string;
    datasetId: string;
    schema: Array<{
      name: string;
      type: string;
      mode?: string;
      description?: string;
    }>;
    numRows?: number;
    numBytes?: number;
  }> {
    if (!this.config) {
      throw new Error('BigQuery configuration not set');
    }

    const accessToken = await this.getAccessToken();
    const project = projectId || this.config.projectId;

    const response = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${project}/datasets/${datasetId}/tables/${tableId}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Failed to get table schema: ${errorText}`;
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error?.message) {
          errorMessage = errorJson.error.message;
        }
      } catch {
        // Use the text as-is
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    const schema = (data.schema?.fields || []).map((field: any) => ({
      name: field.name,
      type: field.type,
      mode: field.mode,
      description: field.description,
    }));

    return {
      tableId: data.tableReference.tableId,
      datasetId: data.tableReference.datasetId,
      schema,
      numRows: data.numRows ? parseInt(data.numRows) : undefined,
      numBytes: data.numBytes ? parseInt(data.numBytes) : undefined,
    };
  }
}

export const bigQueryAPIService = new BigQueryAPIService();

