# Feature Request Management System (FSD-14)

A full-stack **Feature Request Management System** backend built with **Spring Boot**, **JWT Authentication & Role-Based Access Control (RBAC)**, and **MongoDB**, structured to match the `Java-FSD-Exercise` repository conventions.

## Project Overview

The system allows registered **USER** accounts to submit feature requests and track their own submissions, while **ADMIN** accounts can view all submitted feature requests, manage request status and visibility, and administer users.

Key capabilities:
- **JWT Authentication**: Stateless Bearer token authentication protecting all non-auth API endpoints.
- **Role-Based Access Control (`USER`, `ADMIN`)**: Enforced at both Spring Security filter/method level and service layer.
- **Backend Duplicate Title Prevention**: Duplicate feature request titles (case-insensitive and whitespace-normalized) are rejected with `409 Conflict` in the service layer and enforced via a MongoDB unique index on `normalizedTitle`.
- **MongoDB Persistence**: All users and feature requests persist in MongoDB (`users` and `feature_requests` collections).

## Tech Stack Used

- **Language**: Java 21
- **Framework**: Spring Boot 3.5.7 (Spring Web, Spring Security, Spring Validation, Spring Data MongoDB)
- **Database**: MongoDB 7+
- **Authentication**: JSON Web Tokens (`io.jsonwebtoken:jjwt` 0.12.6) + BCrypt password hashing
- **API Documentation**: `springdoc-openapi-starter-webmvc-ui` 2.8.9 (Swagger UI)
- **Build Tool**: Apache Maven 3.9+

## Folder Structure

```text
Feature-Request-Management/
├── README.md
└── backend/
    ├── .env.example
    ├── docker-compose.yml
    ├── pom.xml
    ├── mvnw / mvnw.cmd
    └── src/
        ├── main/
        │   ├── java/com/example/featurerequest/
        │   │   ├── FeatureRequestApplication.java
        │   │   ├── common/          # ApiResponse, ApiErrorResponse
        │   │   ├── config/          # SecurityConfig, PasswordConfig, OpenApiConfig, DataSeeder
        │   │   ├── controller/      # AuthController, UserController, FeatureRequestController
        │   │   ├── dto/             # Request & response records
        │   │   ├── enums/           # Role, FeatureStatus, Visibility
        │   │   ├── exception/       # Custom exceptions & GlobalExceptionHandler
        │   │   ├── model/           # MongoDB @Document models (User, FeatureRequest)
        │   │   ├── repository/      # Spring Data MongoRepository interfaces
        │   │   ├── security/        # JwtService, JwtAuthenticationFilter, UserPrincipal
        │   │   └── service/         # AuthService, UserService, FeatureRequestService, RequestNumberService
        │   └── resources/
        │       └── application.properties
        └── test/
            └── java/com/example/featurerequest/
```

## User Roles and Permissions

| Role | Capabilities |
|---|---|
| **USER** | Register (`POST /api/auth/register`), log in (`POST /api/auth/login`), view own profile, submit feature requests, view own submitted feature requests, view public feature requests, edit or delete own `PENDING` requests |
| **ADMIN** | Log in, view **all** feature requests (including `HIDDEN`), update feature request status (`PENDING`, `UNDER_REVIEW`, `PLANNED`, `IN_PROGRESS`, `COMPLETED`, `REJECTED`) and visibility (`PUBLIC`, `HIDDEN`), delete any request, view and activate/deactivate users |

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new `USER` and receive a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive a JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch the logged-in user profile |

### Feature Requests (`/api/feature-requests`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/feature-requests` | Authenticated | Submit a new feature request (enforces unique title) |
| `GET` | `/api/feature-requests` | Authenticated | `USER`: own requests; `ADMIN`: all requests (supports `status`, `visibility`, `page`, `size`) |
| `GET` | `/api/feature-requests/public` | Authenticated | List `PUBLIC` feature requests |
| `GET` | `/api/feature-requests/{id}` | Owner or `ADMIN` | Get a single feature request |
| `PUT` | `/api/feature-requests/{id}` | Owner (`PENDING` only) | Update title/description (enforces unique title) |
| `PATCH` | `/api/feature-requests/{id}/status` | `ADMIN` only | Update `status` and optional `adminRemarks` |
| `PATCH` | `/api/feature-requests/{id}/visibility` | `ADMIN` only | Update `visibility` (`PUBLIC` / `HIDDEN`) and optional `adminRemarks` |
| `PATCH` | `/api/feature-requests/{id}/manage` | `ADMIN` only | Update `status`, `visibility`, and/or `adminRemarks` |
| `DELETE` | `/api/feature-requests/{id}` | Owner (`PENDING`) or `ADMIN` | Delete a feature request |

### Admin User Management (`/api/users`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/users` | `ADMIN` only | List all users |
| `GET` | `/api/users/{id}` | `ADMIN` only | Get user by ID |
| `PATCH` | `/api/users/{id}/active` | `ADMIN` only | Activate or deactivate a user |

## Database Schema / MongoDB Collections

### `users` collection

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | `ObjectId` / `String` | Primary key |
| `name` | `String` | Display name |
| `email` | `String` | Unique index, lowercased |
| `passwordHash` | `String` | BCrypt hash (never returned in DTOs) |
| `role` | `String` | `USER` or `ADMIN` |
| `active` | `Boolean` | Account enabled flag |
| `lastLoginAt` | `Date` | Last login timestamp |
| `createdAt`, `updatedAt` | `Date` | Audit timestamps |
| `version` | `Integer` | Document version |

### `feature_requests` collection

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | `ObjectId` / `String` | Primary key |
| `requestNo` | `String` | Unique generated code (e.g. `FR-2026-A1B2C3`) |
| `title` | `String` | Feature request title |
| `normalizedTitle` | `String` | Unique index (trimmed, whitespace-collapsed, lowercased title) |
| `description` | `String` | Detailed description |
| `status` | `String` | `PENDING`, `UNDER_REVIEW`, `PLANNED`, `IN_PROGRESS`, `COMPLETED`, `REJECTED` |
| `visibility` | `String` | `PUBLIC` or `HIDDEN` |
| `adminRemarks` | `String` | Optional remarks from admin |
| `createdBy` | `Object` | Embedded snapshot `{ userId, name, email }` |
| `updatedBy` | `Object` | Embedded snapshot `{ userId, name, email }` |
| `createdAt`, `updatedAt` | `Date` | Audit timestamps |
| `version` | `Integer` | Document version |

## Steps to Run Locally

1. **Start MongoDB** (either a local MongoDB instance on port `27017` or via Docker Compose):
   ```bash
   cd backend
   docker compose up -d
   ```

2. **Configure environment variables** (copy `backend/.env.example` or export in your shell):
   - `MONGODB_URI` (e.g. `mongodb://localhost:27017/feature_request_db`)
   - `JWT_SECRET` (256-bit secret key, minimum 32 characters)
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (optional bootstrap admin seeded into MongoDB on startup)

3. **Run tests**:
   ```bash
   cd backend
   mvn test
   ```

4. **Start the backend server**:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   - API base URL: `http://localhost:8080`
   - Swagger UI: `http://localhost:8080/swagger-ui/index.html`

## Live Deployment Links

- **Backend**: _Not deployed yet (local setup verified; ready for cloud deployment with `MONGODB_URI` and `JWT_SECRET` env vars)_
- **Frontend**: _Not included in this backend-only setup_
