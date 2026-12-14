
const ref = (name) => ({
  $ref: `#/components/schemas/${name}`,
});

const jsonResponse = (description, schema) => ({
  description,
  content: {
    "application/json": { schema },
  },
});

const jsonBody = (schema) => ({
  required: true,
  content: {
    "application/json": { schema },
  },
});

const errorResponse = (description) =>
  jsonResponse(description, ref("Error"));

const readSecurity = [{ cookieAuth: [] }];

const writeSecurity = [
  { cookieAuth: [], csrfAuth: [] },
];

const taskId = {
  name: "id",
  in: "path",
  required: true,
  description: "Unique task identifier",
  schema: {
    type: "integer",
    minimum: 1,
  },
};

const taskProperties = {
  title: {
    type: "string",
    minLength: 3,
    maxLength: 30,
    example: "Prepare final presentation",
  },
  isCompleted: {
    type: "boolean",
    example: false,
  },
  priority: {
    type: "string",
    enum: ["low", "medium", "high"],
    example: "high",
  },
};

const openapi = {
  openapi: "3.0.3",

  info: {
    title: "Task Management API",
    version: "1.0.0",
    description:
      "Code the Dream Node.js final project. " +
      "A secure task management API built with Express, " +
      "Prisma and PostgreSQL.",
  },

  servers: [
    {
      url: "/",
      description: "Current API server",
    },
  ],

  tags: [
    { name: "Health", description: "Application health" },
    { name: "Authentication", description: "User authentication" },
    { name: "Tasks", description: "Personal task management" },
  ],

  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "jwt",
        description:
          "JWT cookie automatically issued after registration or login.",
      },

      csrfAuth: {
        type: "apiKey",
        in: "header",
        name: "X-CSRF-Token",
        description:
          "CSRF token returned after registration or login.",
      },
    },

    schemas: {
      Error: {
        type: "object",
        properties: {
          message: { type: "string" },
        },
      },

      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: {
            type: "string",
            example: "Demo User",
          },
          email: {
            type: "string",
            format: "email",
            example: "demo@example.com",
          },
          password: {
            type: "string",
            format: "password",
            writeOnly: true,
          },
          recaptchaToken: {
            type: "string",
            description: "Valid Google reCAPTCHA token",
          },
        },
      },

      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: {
            type: "string",
            format: "email",
          },
          password: {
            type: "string",
            format: "password",
            writeOnly: true,
          },
        },
      },

      AuthResponse: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string", format: "email" },
          csrfToken: { type: "string" },
        },
      },

      TaskInput: {
        type: "object",
        required: ["title"],
        properties: taskProperties,
      },

      TaskUpdate: {
        type: "object",
        minProperties: 1,
        properties: taskProperties,
      },

      Task: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          ...taskProperties,
          createdAt: {
            type: "string",
            format: "date-time",
          },
          User: {
            type: "object",
            properties: {
              name: { type: "string" },
              email: { type: "string" },
            },
          },
        },
      },

      PaginatedTasks: {
        type: "object",
        properties: {
          tasks: {
            type: "array",
            items: ref("Task"),
          },
          pagination: {
            type: "object",
            properties: {
              page: { type: "integer" },
              limit: { type: "integer" },
              total: { type: "integer" },
              pages: { type: "integer" },
              hasNext: { type: "boolean" },
              hasPrev: { type: "boolean" },
            },
          },
        },
      },
    },
  },

  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Check server and database connectivity",
        responses: {
          200: jsonResponse("Application is healthy", {
            type: "object",
            properties: {
              status: { type: "string", example: "ok" },
              db: { type: "string", example: "connected" },
            },
          }),
          500: { description: "Database connection failed" },
        },
      },
    },

    "/api/users/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a new user",
        parameters:
            process.env.NODE_ENV !== "production"
                ? [
                    {
                    name: "X-Recaptcha-Test",
                    in: "header",
                    required: false,
                    description: "Local development testing only.",
                    schema: {
                        type: "string",
                        format: "password",
                    },
                    },
                ]
                : [],
        description:
          "Requires successful reCAPTCHA verification. " +
          "Creates the user and welcome tasks atomically.",
        requestBody: jsonBody(ref("RegisterRequest")),
        responses: {
          201: jsonResponse("User registered successfully", {
            allOf: [
              ref("AuthResponse"),
              {
                type: "object",
                properties: {
                  user: {
                    type: "object",
                    properties: {
                      id: { type: "integer" },
                      name: { type: "string" },
                      email: { type: "string" },
                    },
                  },
                  welcomeTasks: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "integer" },
                        ...taskProperties,
                        userId: { type: "integer" },
                      },
                    },
                  },
                  transactionStatus: {
                    type: "string",
                    example: "success",
                  },
                },
              },
            ],
          }),
          400: errorResponse("Validation or reCAPTCHA failed"),
        },
      },
    },

    "/api/users/logon": {
      post: {
        tags: ["Authentication"],
        summary: "Log in an existing user",
        description:
          "Sets an HTTP-only JWT cookie and returns a CSRF token.",
        requestBody: jsonBody(ref("LoginRequest")),
        responses: {
          200: jsonResponse("Login successful", ref("AuthResponse")),
          401: errorResponse("Invalid email or password"),
        },
      },
    },

    "/api/users/logoff": {
      post: {
        tags: ["Authentication"],
        summary: "Log out the authenticated user",
        security: writeSecurity,
        responses: {
          200: jsonResponse("Logout successful", {
            type: "object",
            properties: {
              message: {
                type: "string",
                example: "User logged off successfully.",
              },
            },
          }),
          401: errorResponse("Unauthorized"),
        },
      },
    },

    "/api/tasks": {
      get: {
        tags: ["Tasks"],
        summary: "Retrieve personal tasks",
        security: readSecurity,
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1, minimum: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10, minimum: 1 },
          },
          {
            name: "find",
            in: "query",
            description: "Search task titles",
            schema: { type: "string" },
          },
          {
            name: "sortBy",
            in: "query",
            schema: {
              type: "string",
              enum: [
                "id",
                "title",
                "priority",
                "createdAt",
                "isCompleted",
              ],
              default: "createdAt",
            },
          },
          {
            name: "sortDirection",
            in: "query",
            schema: {
              type: "string",
              enum: ["asc", "desc"],
              default: "desc",
            },
          },
        ],
        responses: {
          200: jsonResponse("Tasks retrieved", ref("PaginatedTasks")),
          401: errorResponse("Unauthorized"),
          404: errorResponse("No tasks found"),
        },
      },

      post: {
        tags: ["Tasks"],
        summary: "Create a personal task",
        security: writeSecurity,
        requestBody: jsonBody(ref("TaskInput")),
        responses: {
          201: jsonResponse("Task created", ref("Task")),
          400: errorResponse("Invalid task data"),
          401: errorResponse("Unauthorized"),
        },
      },
    },

    "/api/tasks/{id}": {
      parameters: [taskId],

      get: {
        tags: ["Tasks"],
        summary: "Retrieve one personal task",
        security: readSecurity,
        responses: {
          200: jsonResponse("Task retrieved", ref("Task")),
          400: errorResponse("Invalid task ID"),
          401: errorResponse("Unauthorized"),
          404: errorResponse("Task not found"),
        },
      },

      patch: {
        tags: ["Tasks"],
        summary: "Update a personal task",
        security: writeSecurity,
        requestBody: jsonBody(ref("TaskUpdate")),
        responses: {
          200: jsonResponse("Task updated", ref("Task")),
          400: errorResponse("Invalid request"),
          401: errorResponse("Unauthorized"),
          404: errorResponse("Task not found"),
        },
      },

      delete: {
        tags: ["Tasks"],
        summary: "Delete a personal task",
        security: writeSecurity,
        responses: {
          200: jsonResponse("Task deleted", ref("Task")),
          400: errorResponse("Invalid task ID"),
          401: errorResponse("Unauthorized"),
          404: errorResponse("Task not found"),
        },
      },
    },

    "/api/tasks/bulk": {
      post: {
        tags: ["Tasks"],
        summary: "Create multiple personal tasks",
        security: writeSecurity,
        requestBody: jsonBody({
          type: "object",
          required: ["tasks"],
          properties: {
            tasks: {
              type: "array",
              minItems: 1,
              items: ref("TaskInput"),
            },
          },
        }),
        responses: {
          201: jsonResponse("Tasks created successfully", {
            type: "object",
            properties: {
              message: { type: "string" },
              tasksCreated: { type: "integer" },
              totalRequested: { type: "integer" },
            },
          }),
          400: errorResponse("Invalid task data"),
          401: errorResponse("Unauthorized"),
        },
      },
    },
  },
};

module.exports = openapi;
