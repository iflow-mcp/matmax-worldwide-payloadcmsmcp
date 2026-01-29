#!/usr/bin/env node

const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { 
  validatePayloadCode, 
  queryValidationRules, 
  executeSqlQuery, 
  FileType,
  generateTemplate,
  TemplateType,
  scaffoldProject,
  validateScaffoldOptions,
  ScaffoldOptions
} = require("./dist/lib/payload/index.js");

async function main() {
  const server = new McpServer(
    {
      name: "payload-cms-mcp",
      version: "1.0.2",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Echo tool for testing
  server.tool("echo", { message: { type: "string", description: "Message to echo" } }, async ({ message }) => ({
    content: [{ type: "text", text: `Tool echo: ${message}` }],
  }));

  // Validate Payload CMS code
  server.tool(
    "validate",
    {
      code: { type: "string", description: "The code to validate" },
      fileType: { type: "string", enum: ["collection", "field", "global", "config"], description: "Type of file" },
    },
    async ({ code, fileType }) => {
      const result = validatePayloadCode(code, fileType);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }
  );

  // Query validation rules
  server.tool(
    "query",
    {
      query: { type: "string", description: "The query string" },
      fileType: { type: "string", enum: ["collection", "field", "global", "config"], description: "Type of file" },
    },
    async ({ query, fileType }) => {
      const rules = queryValidationRules(query, fileType);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ rules }, null, 2),
          },
        ],
      };
    }
  );

  // Execute SQL-like query
  server.tool(
    "mcp_query",
    {
      sql: { type: "string", description: "SQL-like query string" },
    },
    async ({ sql }) => {
      try {
        const results = executeSqlQuery(sql);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ results }, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: error.message }, null, 2),
            },
          ],
        };
      }
    }
  );

  // Generate Payload CMS 3 code templates
  server.tool(
    "generate_template",
    {
      templateType: { 
        type: "string", 
        enum: [
          "collection", 
          "field", 
          "global", 
          "config", 
          "access-control",
          "hook",
          "endpoint",
          "plugin",
          "block",
          "migration"
        ],
        description: "Type of template to generate"
      },
      options: { type: "object", description: "Configuration options for the template" },
    },
    async ({ templateType, options }) => {
      try {
        const code = generateTemplate(templateType, options);
        return {
          content: [
            {
              type: "text",
              text: code,
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: error.message }, null, 2),
            },
          ],
        };
      }
    }
  );

  // Generate a complete Payload CMS 3 collection
  server.tool(
    "generate_collection",
    {
      slug: { type: "string", description: "Collection slug" },
      fields: { 
        type: "array", 
        items: { type: "object" },
        description: "Array of field objects"
      },
      auth: { type: "boolean", description: "Whether this is an auth collection" },
      timestamps: { type: "boolean", description: "Whether to include timestamps" },
      admin: { type: "object", description: "Admin panel configuration" },
      hooks: { type: "boolean", description: "Whether to include hooks" },
      access: { type: "boolean", description: "Whether to include access control" },
      versions: { type: "boolean", description: "Whether to enable versioning" },
    },
    async (options) => {
      try {
        const code = generateTemplate('collection', options);
        return {
          content: [
            {
              type: "text",
              text: code,
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: error.message }, null, 2),
            },
          ],
        };
      }
    }
  );

  // Generate a Payload CMS 3 field
  server.tool(
    "generate_field",
    {
      name: { type: "string", description: "Field name" },
      type: { type: "string", description: "Field type" },
      required: { type: "boolean", description: "Whether the field is required" },
      unique: { type: "boolean", description: "Whether the field should be unique" },
      localized: { type: "boolean", description: "Whether the field should be localized" },
      access: { type: "boolean", description: "Whether to include access control" },
      admin: { type: "object", description: "Admin panel configuration" },
      validation: { type: "boolean", description: "Whether to include validation" },
      defaultValue: { type: "any", description: "Default value for the field" },
    },
    async (options) => {
      try {
        const code = generateTemplate('field', options);
        return {
          content: [
            {
              type: "text",
              text: code,
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: error.message }, null, 2),
            },
          ],
        };
      }
    }
  );

  // Scaffold a complete Payload CMS 3 project
  server.tool(
    "scaffold_project",
    {
      projectName: { type: "string", description: "Name of the project" },
      description: { type: "string", description: "Project description" },
      serverUrl: { type: "string", description: "Server URL" },
      database: { type: "string", enum: ['mongodb', 'postgres'], description: "Database type" },
      auth: { type: "boolean", description: "Whether to include authentication" },
      admin: { type: "object", description: "Admin panel configuration" },
      collections: { 
        type: "array", 
        items: { type: "object" },
        description: "Array of collection objects"
      },
      globals: { 
        type: "array", 
        items: { type: "object" },
        description: "Array of global objects"
      },
      blocks: { 
        type: "array", 
        items: { type: "object" },
        description: "Array of block objects"
      },
      plugins: { 
        type: "array", 
        items: { type: "string" },
        description: "Array of plugin strings"
      },
      typescript: { type: "boolean", description: "Whether to use TypeScript" },
    },
    async (options) => {
      try {
        // Validate options
        const validation = validateScaffoldOptions(options);
        if (!validation.isValid) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ 
                  error: "Invalid scaffold options", 
                  details: validation.errors 
                }, null, 2),
              },
            ],
          };
        }
        
        // Generate project scaffold
        const fileStructure = scaffoldProject(options);
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ 
                message: `Successfully scaffolded Payload CMS 3 project: ${options.projectName}`,
                fileStructure
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: error.message }, null, 2),
            },
          ],
        };
      }
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});