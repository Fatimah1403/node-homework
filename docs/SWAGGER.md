# Swagger/OpenAPI Documentation

## 1. Overview

As an additional enhancement for the Code the Dream Node.js final project, I integrated Swagger UI using the OpenAPI 3.0.3 specification.

The enhancement provides interactive API documentation, allowing developers to explore and test REST API endpoints directly from a web browser without requiring an external API testing application.

## 2. Objectives

- Improve API discoverability and usability.
- Provide standardized API documentation.
- Document request bodies, response schemas, and HTTP status codes.
- Demonstrate authenticated API operations.
- Improve the developer experience without modifying the existing React frontend.

## 3. Technologies

| Technology | Purpose |
|---|---|
| OpenAPI 3.0.3 | API specification |
| Swagger UI | Interactive documentation interface |
| swagger-ui-express | Express integration |
| Node.js and Express | Backend application |
| Prisma ORM | Database operations |
| PostgreSQL | Data persistence |

## 4. Implementation

The OpenAPI specification is defined in `docs/openapi.js` and integrated into the Express application through `app.js`.

The specification contains:

- API metadata and server configuration.
- Endpoint paths and HTTP methods.
- Reusable request and response schemas.
- Authentication and authorization requirements.
- Request parameters and example responses.

Swagger UI automatically generates the graphical interface from this specification.

The integration does not replace or duplicate existing controllers, routes, middleware, or database operations.

## 5. Accessing the Documentation

### Local Environment

- Swagger UI: http://localhost:3000/api-docs/
- OpenAPI JSON: http://localhost:3000/api-docs.json

### Production Environment

The following endpoints are intended to become available after the final deployment:

- Swagger UI: https://node-homework-khze.onrender.com/api-docs/
- OpenAPI JSON: https://node-homework-khze.onrender.com/api-docs.json

## 6. Documented API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check application and database health |
| POST | `/api/users/register` | Register a new user |
| POST | `/api/users/logon` | Authenticate a user |
| POST | `/api/users/logoff` | Log out |
| GET | `/api/tasks` | Retrieve personal tasks |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks/{id}` | Retrieve a specific task |
| PATCH | `/api/tasks/{id}` | Update a task |
| DELETE | `/api/tasks/{id}` | Delete a task |
| POST | `/api/tasks/bulk` | Create multiple tasks |

Task retrieval also supports pagination, searching, and sorting.

## 7. Authentication and Security

The Swagger integration preserves the application's existing security mechanisms.

### JWT Cookie Authentication

The backend issues an HTTP-only JWT cookie after successful authentication. The browser automatically manages this cookie when interacting with the API.

### CSRF Protection

Protected write operations require an `X-CSRF-Token` header.

After logging in, users can copy the returned CSRF token into the `csrfAuth` field in Swagger's authorization dialog.

### reCAPTCHA Verification

Registration requires successful reCAPTCHA verification.

For authorized local development testing, the existing `X-Recaptcha-Test` header can be used. This header is documented in Swagger only outside the production environment.

Sensitive credentials must never be included in the OpenAPI specification or committed to version control.

## 8. Testing Instructions

1. Start the backend using `npm run dev`.
2. Open the Swagger UI in a browser.
3. Execute the health endpoint.
4. Register a test user or log in using an existing account.
5. Copy the returned CSRF token.
6. Configure `csrfAuth` through the Authorize dialog.
7. Execute task creation, retrieval, update, and deletion.
8. Test bulk task creation.
9. Log out.
10. Attempt to retrieve protected tasks and verify that the request is rejected.

## 9. Manual Testing Results

| Test | Expected Status | Result |
|---|---:|---|
| Health check | 200 | Passed |
| Invalid reCAPTCHA rejection | 400 | Passed |
| User registration | 201 | Passed |
| User login | 200 | Passed |
| Retrieve personal tasks | 200 | Passed |
| Create task | 201 | Passed |
| Retrieve individual task | 200 | Passed |
| Update task | 200 | Passed |
| Delete task | 200 | Passed |
| Bulk task creation | 201 | Passed |
| User logout | 200 | Passed |
| Unauthorized access after logout | 401 | Passed |

**Summary:** All 12 recorded manual checks passed through the local Swagger interface. Bulk creation successfully created all three requested tasks.

## 10. Benefits

- Interactive and standardized API documentation.
- Improved developer onboarding.
- Reduced dependency on external tools for manual API exploration.
- Clear documentation of authentication and authorization requirements.
- Reusable API schemas.
- Better maintainability and developer experience.

## 11. Limitations and Future Enhancements

- Extend OpenAPI coverage to the analytics endpoints.
- Introduce automated API contract validation.
- Implement a shared backlog with concurrency-safe task claiming.
- Introduce soft deletion and task restoration.

## 12. References

- [OpenAPI Specification](https://swagger.io/specification/)
- [Swagger UI](https://swagger.io/open-source/swagger-ui/)
- [swagger-ui-express](https://www.npmjs.com/package/swagger-ui-express)

[Return to the main project README](../README.md)