# CivilERP — Karya Setu: Complete Specification & Rebuild Guide

> **Purpose of this document.** Describe the existing system precisely enough that a team can **rebuild it on a different stack
> (e.g. Python/FastAPI + PostgreSQL + a web SPA + Flutter/React Native)** and make it better. It captures the *business goal*,
> *domain model*, *every API contract and business rule*, *client behaviour*, *infrastructure*, and — in §16 — a candid list of
> **what is wrong or weak today and what to change**.
>
> It was derived by reading the source (API, web, mobile, SQL, infra, CI). Facts are tagged by origin where it matters:
> **[code]** = verified in source, **[doc]** = only claimed in older docs, **[rec]** = recommendation for the rebuild.
> Statements in the old `README.md` / `docs/*.md` that contradict the code are listed in §16.9.

---

## Table of contents

**Part A – Product**
1. [Overview](#1-overview)
2. [Business use case](#2-business-use-case)
3. [Personas, roles, permissions](#3-personas-roles-permissions)
4. [Feature catalogue](#4-feature-catalogue)

**Part B – System design**
5. [Architecture](#5-architecture)
6. [Current technology stack & repository layout](#6-current-technology-stack--repository-layout)
7. [Data model (full)](#7-data-model-full)
8. [Authentication, sessions & authorization (full spec)](#8-authentication-sessions--authorization-full-spec)
9. [API contract (every endpoint)](#9-api-contract-every-endpoint)
10. [Business rules by module](#10-business-rules-by-module)
11. [End-to-end code flows](#11-end-to-end-code-flows)

**Part C – Clients**
12. [Web portal spec](#12-web-portal-spec)
13. [Mobile app spec](#13-mobile-app-spec)

**Part D – Delivery**
14. [Configuration, infrastructure, deployment, CI/CD, testing](#14-configuration-infrastructure-deployment-cicd-testing)
15. [Rebuild blueprint (Python-oriented)](#15-rebuild-blueprint-python-oriented)
16. [What is not good — and what to change](#16-what-is-not-good--and-what-to-change)
17. [Seed data & acceptance checklist](#17-seed-data--acceptance-checklist)

---

# Part A – Product

## 1. Overview

**CivilERP** (app name **Karya Setu – Site Reports**, v1.0.0) is a **multi-tenant SaaS** for civil-construction companies,
built for **YEC India**. It digitises the daily reporting loop of **linear infrastructure projects** (roads, pipelines, canals —
anything located by *chainage*, i.e. distance along an alignment).

| Component | Audience | Role |
|---|---|---|
| Mobile app (Flutter) | Site supervisors | Punch in/out, submit GPS-stamped, photo-backed progress reports (works offline) |
| Web "Control Center" (Next.js) | Company office staff / owners | Set up projects & work breakdown, manage staff, review field evidence, attendance, audit |
| Platform console (same web app, `/platform`) | Vendor operators ("superadmins") | Onboard client companies, manage platform admins |
| REST API (NestJS) | All of the above | Tenancy, RBAC, business rules, storage, audit |

## 2. Business use case

**Problem.** Supervisors are on remote stretches of a project. Progress is reported over WhatsApp/phone/paper, so:
no trustworthy proof of *where/when* work happened; attendance is unverifiable; reports aren't tied to the contractual
work breakdown or a chainage range; management can't search, audit or export evidence.

**Solution loop.**
1. Office creates a **Project** (code, client, chainage range, GPS anchors, budget, dates) and a **two-level Activity WBS**
   (e.g. `EW` Earthwork → `EW-01` Subgrade). Optionally assigns activities to supervisors.
2. Supervisor **punches in** (GPS), travels to a stretch, and files a **Site Submission**: project, start/end chainage,
   activities worked, remarks, 1–5 **stamped photos** (timestamp, GPS ±accuracy, chainage, project). Offline → queued, auto-synced.
3. Supervisor **punches out**.
4. Office reviews submissions + photos in an **inspection dossier**, searches/filters, exports CSV, checks attendance, reads the **audit trail**.
5. Vendor operators onboard/suspend client companies.

**Business value.** Evidence integrity, accountability, searchable history, field-resilience (offline), SaaS multi-tenancy
with per-tenant roles. **Not yet delivered (important for an "ERP")**: quantities/BOQ measurement, billing/RA bills,
cost tracking from field data, approvals of field reports, material/equipment inventory, payroll from attendance (see §16).

**Glossary.** *Tenant* = client company. *Membership* = a user's seat in a tenant. *Chainage* = position along the alignment
(e.g. `1450` m or `CH 1+450`). *WBS/Activity* = unit of work. *DPR* = Daily Progress Report (formal, reviewed document).
*Site Submission* = lightweight GPS+photo field report from the mobile app. *Platform admin* = vendor staff.

## 3. Personas, roles, permissions

| Persona | Surface | Typical rights |
|---|---|---|
| Platform admin (`users.is_platform_admin`) | Web `/platform` | All tenants (list/detail/suspend), onboard tenant, create tenant users, reset passwords, manage other platform admins, platform audit & stats |
| `OWNER` | Web (+mobile) | **Bypasses all permission checks** inside own tenant; sees all submissions; cannot be deactivated if last owner |
| `PROJECT_MANAGER` | Web (+mobile) | Supervisor set + `projects.create/update`, `dprs.update/review`, `users.create/update` |
| `SUPERVISOR` | Mobile | `projects.view`, `activities.view/create/update`, `submissions.view/create`, `dprs.view/create/submit`, `reports.view`, `users.view` |
| Custom roles | — | Tenant creates role, picks permission keys; `roles.manage` required |

**Permission catalogue (global table).** Keys referenced by controllers:
`projects.view|create|update|delete`, `activities.view|create|update|delete`, `submissions.view|create`,
`dprs.view|create|update|submit|review`, `users.view|create|update|delete`, `roles.view|manage`; plus `reports.view` (assigned in seed/onboarding, not enforced anywhere).
Role names are upper-cased, ≤80 chars, unique per tenant; `isSystemRole` roles can't be edited/deleted; `OWNER` can't be assigned/revoked via API.

## 4. Feature catalogue

**Platform/SaaS** – tenant onboarding (tenant + admin + 3 default roles + permissions in one transaction); tenant status (`ACTIVE/SUSPENDED/CLOSED`); rename/slug change; add users to a tenant; reset any tenant user's password; platform-admin CRUD (cannot delete self or last admin; cannot delete admin with memberships); platform stats; platform-wide audit with tenant/action filters.

**Identity** – login by email *or* username; argon2id; lockout (5 failures → 15 min); timing-safe unknown-user path; access+refresh JWT; global token revocation via `token_version`; forced password change; self-service change; email-OTP forgot/reset; profile (name/phones/avatar); optional self-registration (off by default).

**Access control** – per-tenant roles; permission assignment; role↔member assignment; activate/deactivate membership; protect last OWNER.

**Projects & WBS** – CRUD (archive = soft delete); duplicate with activity tree; chainage + GPS anchors; budget; status lifecycle (`PLANNING, ACTIVE, ON_HOLD, COMPLETED, CANCELLED, ARCHIVED`); two-level activities with code/unit/priority/status/progress/cost/dates; assignments of activities to memberships.

**Field ops** – attendance sessions (GPS in/out, duration, auto-close, history); site submissions (chainage range, activities, GPS+accuracy, remarks, ≤5 photos); stamped photos; offline queue + auto-sync; history/detail/photo viewer; supervisor ID/profile.

**Review/reporting** – searchable submissions list + dossier drawer + CSV; attendance log; dashboard KPIs; tenant audit trail; DPR API (draft→submitted→approved/rejected) with JSON sections *(no UI yet)*.

**Ops** – rate limiting, helmet/CSP/HSTS, health endpoints, Docker/nginx/cPanel deploy, CI, APK pipeline.

---

# Part B – System design

## 5. Architecture

```
 Flutter app (supervisors)             Next.js portal (office + platform)
 GPS · camera · watermark · offline     org/* and platform/* · CSV · drawers
        │ HTTPS, Bearer JWT                 │ HTTPS, Bearer JWT + httpOnly refresh cookie
        └───────────────┬───────────────────┘
                        ▼
        Reverse proxy (nginx | LiteSpeed+Passenger)   /api/v1/* → API, other → Web
                        ▼
 ┌──────────────────────────── API (modular monolith) ────────────────────────────┐
 │ helmet · CORS allow-list · throttler · global validation · prefix-rewrite mw   │
 │ Guards: Jwt (authN + revocation) → Permissions (RBAC) | Platform (superadmin)   │
 │ Modules: auth users roles/rbac projects activities dprs site-submissions       │
 │          attendance audit platform storage mail image-processing               │
 └───────────────┬───────────────────────────────┬────────────────────────────────┘
                 ▼                               ▼
        Relational DB (tenant_id on         File storage (local disk now)
        every business table)               storage/site-submissions, storage/avatars
                                            SMTP (optional) → OTP e-mails
```

**Principles to keep:** modular monolith; **tenant isolation at every query *and* composite FK**; stateless JWT + server-side revocation;
files outside DB behind a storage interface; photos only via authenticated endpoint; audit everything sensitive.

## 6. Current technology stack & repository layout

| Layer | Current | Notes |
|---|---|---|
| API | NestJS 12, TS 6, Prisma 7 (MariaDB adapter), class-validator, @nestjs/jwt, throttler, helmet, multer, sharp, @node-rs/argon2, nodemailer, @nestjs/observe | |
| DB | **MySQL/MariaDB** (schema + SQL files) — docs/compose wrongly say PostgreSQL | see §16.9 |
| Web | Next.js 16 (App Router, webpack), React 19, Tailwind 4, lucide-react | no data-fetch/state lib; all pages `'use client'` |
| Mobile | Flutter (Dart ^3.14), Riverpod 3, go_router 18, dio, geolocator, camera, image_picker, `image`, flutter_secure_storage, connectivity_plus, intl | package `com.vyhir.civil_erp` |
| Infra | Docker/compose, nginx, cPanel Passenger, GitHub Actions | |

```
apperp/
├── apps/api/      prisma/{schema.prisma,migrations×7}  src/{auth,users,roles,rbac,platform,projects,activities,dprs,
│                  site-submissions,attendance,audit,storage,common,database}  test/  server.js(Passenger)
├── apps/web/      src/{app/(login,change-password,org/*,platform),components/*,context/auth-context.tsx,lib/*,middleware.ts}
├── apps/mobile/   lib/{core(config,network,offline,services,storage,theme),features/*,shared}  test/
├── infrastructure/docker/{Dockerfile.api,Dockerfile.web,docker-compose(.prod).yml,nginx.conf}
├── scripts/cpanel-deploy.sh, .cpanel.yml   database/upgrades/*.sql   mysql_schema.sql   seed.sql
├── docs/{api.md,mobile_app.md,superpowers/{plans,specs}}   .github/workflows/{ci,build-apk,deploy-build}.yml
└── test_mvp_suite.py, test_site_submissions_api.py   (live-server Python API tests)
```

## 7. Data model (full)

Conventions: IDs `VARCHAR(36)` (UUID v4; seed uses readable ids ≤36 chars); timestamps `DATETIME(6)` UTC; snake_case columns;
every business table has `tenant_id`; **child FKs are composite `(tenant_id, parent_id)` → parent `UNIQUE(tenant_id,id)`** so cross-tenant references are impossible. `ON DELETE RESTRICT` unless stated.

### 7.1 Tables

**tenants** — `id PK`, `name(160)`, `slug(80) UNIQUE`, `status(20)='ACTIVE'` (ACTIVE/SUSPENDED/CLOSED), `created_at`, `updated_at`.

**users** *(global identity)* — `id`, `full_name(160)`, `username(60) UNIQUE NULL`, `email(254) NULL` *(not unique at DB level; uniqueness enforced in code)*, `phone(32)`, `emergency_phone(32)`, `avatar_url TEXT`, `password_hash TEXT`, `status(20)='ACTIVE'`, `is_platform_admin BOOL=false`, `token_version INT=0`, `must_change_password BOOL=false`, `failed_login_count INT=0`, `locked_until DATETIME NULL`, timestamps. Index `(status)`.

**tenant_memberships** — `id`, `tenant_id→tenants`, `user_id→users`, `membership_status(20)='ACTIVE'` (ACTIVE/INACTIVE), `joined_at`, timestamps. `UNIQUE(tenant_id,user_id)`, `UNIQUE(tenant_id,id)`, idx `(user_id)`, `(tenant_id,membership_status)`.

**permissions** *(global)* — `id`, `permission_key(120) UNIQUE`, `description(255)`.

**roles** — `id`, `tenant_id`, `name(80)`, `description(255)`, `is_system_role BOOL`, `created_at`. `UNIQUE(tenant_id,id)`, idx `(tenant_id)`. *(Name uniqueness per tenant is enforced only in code — add `UNIQUE(tenant_id,name)`.)*

**role_permissions** — PK `(tenant_id,role_id,permission_id)`, FK `(tenant_id,role_id)→roles ON DELETE CASCADE`, `permission_id→permissions`.

**membership_roles** — PK `(tenant_id,tenant_membership_id,role_id)`, composite FKs to memberships and roles, both `ON DELETE CASCADE`, `assigned_at`.

**audit_logs** — `id`, `tenant_id`, `actor_membership_id NULL` (composite FK), `action(120)`, `entity_type(80)`, `entity_id(36) NULL`, `occurred_at`, `correlation_id(36) NULL` *(never populated)*, `metadata JSON='{}'`. Idx `(tenant_id, occurred_at DESC)`, `(tenant_id, entity_type, entity_id)`.

**projects** — `id`, `tenant_id`, `project_code(40)`, `name(160)`, `description TEXT`, `client_name(160)`, `site_address TEXT`, `start_chainage(50)`, `end_chainage(50)` *(strings)*, `start/end_latitude DECIMAL(10,7)`, `start/end_longitude DECIMAL(10,7)`, `status(30)='PLANNING'`, `budget DECIMAL(14,2)`, `start_date DATE`, `end_date DATE`, timestamps. `UNIQUE(tenant_id,id)`, `UNIQUE(tenant_id,project_code)`, idx `(tenant_id,status)`, `(tenant_id,created_at DESC)`.

**activities** — `id`, `tenant_id`, `project_id` (composite FK), `parent_id NULL → activities.id ON DELETE CASCADE` *(non-composite — gap)*, `activity_code(40)`, `name(160)`, `description`, `unit(30)`, `status(30)='NOT_STARTED'` (NOT_STARTED/IN_PROGRESS/ON_HOLD/COMPLETED), `priority(20)='MEDIUM'` (LOW/MEDIUM/HIGH/CRITICAL), `progress INT=0 (0–100)`, `start_date`, `due_date`, `completed_at`, `estimated_cost`, `actual_cost DECIMAL(14,2)`, timestamps. `UNIQUE(tenant_id,id)`, `UNIQUE(tenant_id,project_id,activity_code)`, idx `(tenant,project,status)`, `(tenant,status)`, `(tenant,due_date)`.

**activity_assignments** — PK `(tenant_id,activity_id,tenant_membership_id)`, FK activity `CASCADE`, FK membership `RESTRICT`, `assigned_at`.

**daily_progress_reports (DPR)** — `id`, `tenant_id`, `project_id`, `report_date DATE`, `status(20)='DRAFT'` (DRAFT/SUBMITTED/APPROVED/REJECTED), `weather(120)`, `site_conditions TEXT`, `workforce_count INT=0`, JSON arrays `labour, equipment, materials, work_progress, attachments` (default `[]`), `delays, issues, remarks TEXT`, `prepared_by_membership_id`, `reviewed_by_membership_id NULL`, `review_remarks TEXT`, `submitted_at`, `reviewed_at`, timestamps. `UNIQUE(tenant,project,report_date)`, idx `(tenant,project,report_date DESC)`, `(tenant,status)`.

**site_submissions** — `id`, `tenant_id`, `project_id`, `supervisor_membership_id`, `start_chainage(50)`, `end_chainage(50)`, `latitude/longitude DECIMAL(10,7)`, `location_accuracy_m DECIMAL(8,2) NULL`, `location_captured_at NULL`, `remarks TEXT`, `submitted_at`, `created_at`. Idx `(tenant,project,submitted_at DESC)`, `(tenant,supervisor,submitted_at DESC)`.

**site_submission_activities** — PK `(tenant,submission,activity)`; submission FK `CASCADE`; activity FK `RESTRICT`.

**site_submission_photos** — `id`, `tenant_id`, `submission_id` (CASCADE), `storage_key(500)`, `mime_type(100)`, `file_size INT`, `captured_at NULL` *(never set)*, `uploaded_at`. Idx `(tenant,submission)`.

**attendance_sessions** — `id`, `tenant_id`, `supervisor_membership_id`, `project_id`, `check_in_at`, `check_out_at NULL`, `latitude/longitude/location_accuracy_m` (in), `checkout_latitude/checkout_longitude/checkout_accuracy_m` (out), `status(20)='OPEN'` (OPEN/CLOSED), `remarks TEXT`, timestamps. Idx `(tenant,supervisor,status)`, `(tenant,project,check_in_at DESC)`.

**password_reset_codes** — `id`, `user_id→users CASCADE`, `code_hash TEXT`, `attempts INT=0`, `expires_at`, `used_at NULL`, `created_at`. Idx `(user_id,created_at)`.

### 7.2 Relationships
```
Tenant 1─* Membership *─1 User ;  Membership *─* Role (membership_roles) ; Role *─* Permission (role_permissions)
Tenant 1─* Project 1─* Activity (self-tree) ; Activity *─* Membership (assignments)
Project 1─* DPR ; Project 1─* SiteSubmission *─* Activity ; SiteSubmission 1─* Photo(≤5)
Project 1─* AttendanceSession *─1 Membership ; Tenant 1─* AuditLog ; User 1─* PasswordResetCode
```

## 8. Authentication, sessions & authorization (full spec)

**Constants [code]:** access TTL **15 min**, refresh TTL **7 days**, min password **10** chars with ≥1 letter & ≥1 digit (self-change/reset), lockout **5 failures → 15 min**, reset code **6 digits, 15 min, ≤5 attempts**, status cache **30 s** (max 5000 entries), `PLATFORM_CONTEXT_ID = 00000000-0000-0000-0000-000000000000`.

**Token claims (JWT HS256):** `sub, tenantId, membershipId, roles[] (access only), isPlatformAdmin, tokenType: 'access'|'refresh', tv (token_version)`.
Access signed with `JWT_SECRET` (≥32 chars, startup fails otherwise). Refresh signed with `JWT_REFRESH_SECRET` or `HMAC-SHA256(JWT_SECRET,"vyhir-refresh-token-v1")`.

**Login** `identifier|email|username` + `password` (+ optional `tenantId`):
1. Find ACTIVE user by email or username. Not found → verify against a dummy hash (constant-time), `401 Invalid credentials`.
2. `locked_until > now` → `429`.
3. argon2 verify; failure → `failed_login_count++`; at 5 → set `locked_until=now+15m`, counter reset; `401`.
4. Success → reset counters; load ACTIVE memberships whose tenant is ACTIVE (filter by `tenantId` if supplied).
5. None: platform admin → platform session (`tenantId=membershipId=PLATFORM_CONTEXT_ID`, roles `['PLATFORM_ADMIN']`); else `401`.
6. Else use **first** membership; return `{accessToken, refreshToken, tokenType:'Bearer', expiresIn, user, tenant, roles, availableTenants[]}`.
   *(Web: server also sets httpOnly refresh cookie when header `X-Session-Mode: cookie`; refresh token then omitted from body.)*

**Per-request guard (`JwtAuthGuard`):** Bearer header only → verify → require `tokenType==='access'`, `sub`, numeric `tv` → non-platform tokens need tenant+membership ids → **account check** (cached 30 s per `sub|membershipId|tv`): user ACTIVE, `user.token_version==tv`, platform flag consistent, membership ACTIVE and tenant ACTIVE. Sets `req.user={sub,tenantId,membershipId,roles,isPlatformAdmin}`. `invalidateUser(userId)` clears the cache after password change/reset/deactivation.

**Refresh:** verify with refresh secret, `tokenType==='refresh'`, user ACTIVE, `tv` matches → new pair (no rotation tracking). **Logout:** clears cookie only (no server-side revoke).

**Password flows:** *change* (needs current; bumps `token_version`, clears `must_change_password`, re-issues session); *admin/platform reset* (random 14-char password or supplied ≥10, sets `must_change_password=true`, bumps version, clears lockout, returns the temporary password **in the response**); *forgot* (needs SMTP; always returns generic success; deletes older codes; stores argon2 hash; e-mails code); *reset* (≤5 attempts; marks used; bumps version).

**Authorization (`PermissionsGuard` + `@RequirePermissions(keys…)`):** no keys → allow; else reload membership+roles+permissions from DB (membership, tenant and user must be ACTIVE); **role `OWNER` ⇒ allow all**; else all required keys must be present or `403 Missing permissions: …`. **`PlatformGuard`:** `req.user.isPlatformAdmin` else 403. Controllers with only `JwtAuthGuard` (attendance, auth/me…) additionally verify an active membership inside the service.

**Row-level access beyond RBAC [code]:** submissions & activities use *assignment-scoped visibility* (see §10.5).

## 9. API contract (every endpoint)

Base URL `…/api/v1` (the server strips `/api/v1`, `/api`, and duplicate `/api/api` prefixes, so routes are physically at root). JSON in/out. Errors: Nest style `{statusCode, message(string|string[]), error}`. IDs in params validated as `^[A-Za-z0-9-]{1,36}$`. Default throttle **120 req/min/IP**; overrides noted.

Legend: 🔓 public · 🔑 JWT only · 🛡 permission · 👑 platform admin.

### 9.1 Health
| | Path | Notes |
|---|---|---|
| 🔓 | `GET /` | hello/health |
| 🔓 | `GET /health/database` | DB connectivity |

### 9.2 Auth (`/auth`)
| | Endpoint | Body → Response / rules |
|---|---|---|
| 🔓 | `POST /register` (5/min) | `{fullName,email,password≥10,tenantName}` → session. **403 unless `ALLOW_REGISTRATION=true`**. Creates tenant (slug=`slugified-name-<8 hex>`), user, `OWNER` role (no permissions rows), membership. 409 if email exists |
| 🔓 | `POST /login` (10/min) | see §8 |
| 🔓 | `POST /refresh` (30/min) | `{refreshToken?}` or cookie → new session |
| 🔑 | `POST /logout` | clears refresh cookie; `{success:true}` |
| 🔑 | `POST /change-password` (5/min) | `{currentPassword,newPassword}` → new session + `message` |
| 🔓 | `POST /forgot-password` (5/min) | `{email}` → generic `{success,message}`; 503 if SMTP not configured |
| 🔓 | `POST /reset-password` (5/min) | `{email,token,newPassword}` → `{success,message}`; 400 on bad/expired/over-attempted code |
| 🔑 | `GET /me` | `{user,tenant,membershipId,roles[],permissions[]}` |
| 🔑 | `PATCH /profile` | `{fullName?,phone?,emergencyPhone?,avatarUrl?}` → `{message,user}` |
| 🔑 | `POST /avatar` | multipart `file` ≤5 MB, JPEG/PNG/WEBP + magic-byte check; re-encoded to 512×512 JPEG q85; stored `avatars/<uuid>.jpg`; sets `avatarUrl=/auth/avatar/<file>` |
| 🔓 | `GET /avatar/:filename` | serves file, `X-Content-Type-Options: nosniff` |

Session response shape: `{accessToken, refreshToken?, tokenType:'Bearer', expiresIn:900, user:{id,fullName,email,username,phone,emergencyPhone,avatarUrl,isPlatformAdmin,mustChangePassword}, tenant:{id,name,slug}, roles:[…], availableTenants?:[{id,name,slug}]}`.

### 9.3 Users (`/users`, tenant members)
| Perm | Endpoint | Behaviour |
|---|---|---|
| 🔑 | `GET /me` | profile of current membership |
| `users.view` | `GET /` | all memberships of tenant: `{id,membershipStatus,joinedAt,createdAt,user{id,fullName,username,email,phone,status},membershipRoles[{role{id,name}}]}` (no pagination) |
| `users.view` | `GET /:membershipId` | + roles with permissions |
| `users.create` | `POST /provision` | `{fullName,username,email,phone,password?,roleName?='SUPERVISOR'}` → creates **new user** + membership + role (role auto-created if missing). Default password `VyhirEmp@2026` if omitted (min 8). 409 on duplicate username/email. Returns `temporaryPassword` |
| `users.create` | `POST /` | `{email,roleIds[]}` attach an **existing** user; 404 if unknown; 409 if already member; forbids `OWNER` role |
| `users.update` | `POST /:id/reset-password` | `{newPassword?}` → temp password, force change |
| `users.update` | `POST /:id/deactivate` · `/activate` | toggle membership status; cannot deactivate last active OWNER; invalidates caches |
| `users.delete` | `DELETE /:id` | **same as deactivate** (no hard delete) |
Audit actions: `MEMBER_ADDED`, `MEMBER_STATUS_UPDATED`, `USER_PROVISIONED`, `USER_PASSWORD_RESET`.

### 9.4 Roles (`/roles`)
`roles.view`: `GET /` (with permissions + member count), `GET /permissions` (catalogue), `GET /:id`.
`roles.manage`: `POST /` `{name,description?}` (409 duplicate), `PATCH /:id`, `DELETE /:id` (409 if members assigned), `PUT /:id/permissions` `{permissionKeys[]}` (replace-all, validates keys), `POST|DELETE /:id/members/:membershipId`. System roles/OWNER immutable (403).

### 9.5 Projects (`/projects`)
| Perm | Endpoint | Rules |
|---|---|---|
| `projects.create` | `POST /` | DTO: `projectCode≤40*, name≤160*, description≤1000, clientName≤160, siteAddress≤255, start/endChainage≤40, start/end Lat/Long (numbers), status∈{PLANNING,ACTIVE,ON_HOLD,COMPLETED,ARCHIVED}, budget≥0, startDate,endDate`. 409 on duplicate code. Audit `PROJECT_CREATED` |
| `projects.view` | `GET /` | non-archived, newest first, `_count{activities,siteSubmissions}` |
| `projects.view` | `GET /:id` | 404 if archived |
| `projects.update` | `PATCH /:id` | same fields; tenant/id stripped; 409 dup code |
| `projects.delete` | `DELETE /:id` | **archive** (status=ARCHIVED) |
| `projects.create` | `POST /:id/duplicate` | `{projectCode?,name?}`; default code `<code>-COPY-<4 digits>`, name `<name> (Copy)`; copies fields, status=PLANNING, startDate=now; clones activities (parents then children; status NOT_STARTED, progress 0; **costs/dates not copied**) in one transaction. Audit `PROJECT_DUPLICATED` |

### 9.6 Activities
`activities.create` `POST /projects/:pid/activities` `{activityCode≤40*, name≤160*, parentId?, description?, unit?, status?, priority?, progress 0–100 int, startDate?, dueDate?, estimatedCost≥0?, actualCost≥0?}` (409 duplicate code per project).
`activities.view`: `GET /projects/:pid/activities` (flat; **assignment-filtered**), `GET /projects/:pid/activities/tree` (roots + `subactivities`), `GET /activities/:id` (+assignments).
`activities.update`: `PATCH /activities/:id`; `GET|PUT /activities/:id/assignments` (`PUT {membershipIds[]}` replace-all, members must be ACTIVE).
`activities.delete`: `DELETE /activities/:id` — **hard delete** of the activity + direct children, their assignments and their `site_submission_activities` rows.
Audit: `ACTIVITY_CREATED|UPDATED|DELETED|ASSIGNMENTS_UPDATED`.

### 9.7 DPRs
`dprs.create` `POST /projects/:pid/dprs` — `{reportDate 'YYYY-MM-DD'*, workforceCount?, weather≤120?, siteConditions?, labour[],equipment[],materials[],workProgress[],attachments[], delays?,issues?,remarks?}`; one per project/date (409). `dprs.view` `GET /projects/:pid/dprs`, `GET /dprs/:id`. `dprs.update` `PATCH /dprs/:id` (only DRAFT/REJECTED; resets review fields). `dprs.submit` `POST /dprs/:id/submit` (DRAFT|REJECTED→SUBMITTED). `dprs.review` `POST /dprs/:id/approve {reviewRemarks?}` (SUBMITTED→APPROVED) and `/reject {reviewRemarks*}` (SUBMITTED→REJECTED). Transitions use conditional `UPDATE … WHERE status IN (…)` (optimistic concurrency) → 409 on race.

### 9.8 Site submissions
| Perm | Endpoint | Rules |
|---|---|---|
| `submissions.create` | `POST /projects/:pid/submissions` | body `{startChainage≤50*, endChainage≤50*, activityIds[]* (unique, ≥1, all belong to project), latitude*(−90..90), longitude*(−180..180), locationAccuracyM≥0?, locationCapturedAt ISO?, remarks≤2000?}`. Project must be non-archived. Creates submission + links in a transaction; supervisor = caller's membership. Returns submission with `activities[{activity{id,parentId,activityCode,name,unit}}], photos[], supervisor{user}` |
| `submissions.view` | `GET /projects/:pid/submissions` | visibility rules §10.5 |
| `submissions.view` | `GET /submissions?projectId&search&limit(50)&offset(0)` | `{total,limit,offset,items[]}`; non-OWNER sees **only own**; `search` LIKE on chainages/remarks/project name/code |
| `submissions.view` | `GET /submissions/:id` | full detail (+project, supervisor email) |
| `submissions.create` | `POST /submissions/:id/photos` | multipart `file` ≤15 MB; MIME ∈ jpeg/png/webp **and** magic bytes; only the submitting supervisor; max **5** (409); processed per §10.6; returns photo row |
| `submissions.view` | `GET /submissions/:id/photos/:photoId` | streams file, `Cache-Control: private, max-age=86400` |

### 9.9 Attendance (JWT + active membership; no RBAC keys)
`POST /attendance/check-in {projectId?,latitude?,longitude?,locationAccuracyM?,remarks?}` → `{message,session}` (defaults to first non-archived project; auto-closes an existing OPEN session with remark "Auto-closed on subsequent check-in").
`POST /attendance/check-out {sessionId?,latitude?,longitude?,locationAccuracyM?,remarks?}` → `{message,durationMinutes(≥1),session}`; 400 if no open session.
`GET /attendance/current` → `{active:true,elapsedMinutes,session}` or last session with `active:false`.
`GET /attendance/history?limit=50&offset&projectId` → `{total,items[]}`; managers (`OWNER|ADMIN|ORG_ADMIN|PROJECT_MANAGER` by **role name**) see all, others only their own.

### 9.10 Audit
`GET /audit?limit=50&offset&action` — permission **`projects.view`** (!) → `{items[{…,actorMembership{user}}],total,limit,offset}`.

### 9.11 Platform (`/platform`, 👑)
`GET /stats` `{clientOrgsCount,activeSitesCount,fieldTerminalsCount,systemHealth,syncLatencyMs,activeRTKStreams}` (last three hard-coded) · `GET /audit?tenantId&action&limit&offset` · `GET|POST /admins`, `PATCH|DELETE /admins/:id` · `GET /tenants`, `GET /tenants/:id` (users, projects, counts), `POST /tenants` `{name,slug?,adminFullName,adminUsername,adminEmail,adminPhone,adminPassword?}` (default password `VyhirPass@2026`; `taxId`,`tier` accepted but unused), `PATCH /tenants/:id {name?,slug?,status?}`, `POST /tenants/:id/users {fullName,username,email,phone,roleName?,password?}`, `POST /tenants/:id/users/:userId/reset-password {newPassword?}`.

## 10. Business rules by module

### 10.1 Tenant onboarding transaction
Create tenant (slug `<base≤50>-<6 hex>`) → admin user → roles `OWNER`, `PROJECT_MANAGER`, `SUPERVISOR` (`isSystemRole=true`) → insert `role_permissions` (supervisor & PM sets per §3; OWNER has none since it bypasses) → membership(joined now) → membership_role(OWNER) → audit `TENANT_ONBOARDED`. Returns admin's temporary password.

### 10.2 Projects
Archive instead of delete; archived projects are invisible (404) and rejected for submissions/DPRs/attendance; `projectCode` unique per tenant; budget non-negative; dates parsed with `new Date()`.

### 10.3 Activities
Unique `activityCode` per project; `progress` int 0–100; status & priority enums; parent is **not validated** (any id accepted; UI only builds 2 levels); deletion removes children one level deep.

### 10.4 DPR state machine
`DRAFT → SUBMITTED → APPROVED` / `SUBMITTED → REJECTED → (edit) → SUBMITTED`. Editing resets `submittedAt/review*`. `reviewRemarks` mandatory on reject.

### 10.5 Visibility of field data (assignment-scoped, **fail-open**)
- Let *hasAssignments* = caller has ≥1 row in `activity_assignments`.
- Activities list: OWNER or `!hasAssignments` → all; else only assigned activities.
- Project submissions list / single submission: OWNER or own → allowed; if `!hasAssignments` → everything in tenant; if `hasAssignments` → only submissions whose activities are **all** assigned to caller (single) / **any** assigned (list).
- `GET /submissions` (global list) is stricter: OWNER all, others **own only** (inconsistent with above).

### 10.6 Photo pipeline
Upload to temp `<uuid>.upload` → read bytes, **magic-byte check** (JPEG/PNG/WebP) → size ≤15 MB → sharp: auto-rotate (EXIF), fit inside 1920×1920 without enlarging, progressive JPEG q82 mozjpeg → `<uuid>.jpg` → temp deleted → DB row `{storageKey,mimeType:'image/jpeg',fileSize}`. Errors delete temp files. Serve only via authorised route.

### 10.7 Attendance
One OPEN session per supervisor (new check-in auto-closes previous without GPS); duration = round minutes, min 1; GPS optional server-side; no geofence check.

### 10.8 Audit
`AuditService.log(auth, action, entityType, entityId, metadata)`; swallow-errors; ignored for platform context (no tenant). Actions emitted today: project/activity/member/user/tenant onboarding only (**not** submissions, attendance, roles, auth events, platform actions).

## 11. End-to-end code flows

**11.1 Login & silent refresh** — client posts credentials → API per §8 → client stores access token (web: localStorage + marker cookie `vyhir_token=1`; mobile: secure storage) → every call adds `Authorization` → on `401` (not login/refresh) the client calls `/auth/refresh` (web: cookie; mobile: body token), stores the new token, **replays** the request once; if refresh fails, clear session and go to login.

**11.2 Permission check** — `JwtAuthGuard` → `PermissionsGuard` → handler → service adds `tenantId=auth.tenantId` to every query.

**11.3 Field submission (core)**
```
[Mobile] punch-in → POST /attendance/check-in
[Mobile] GET /projects → GET /projects/:id/activities (assignment-filtered)
[Mobile] user picks project, start/end chainage, ≥1 activity, remarks; captures GPS (high accuracy, 10 s timeout)
[Mobile] each photo → PhotoOverlayService.stampPhoto() (HUD burned top of image, JPEG q85, saved in temp dir)
[Mobile] POST /projects/:id/submissions (JSON) → 201 {id}
[Mobile] for each photo: POST /submissions/:id/photos (multipart)  — failures are logged and skipped
[Mobile] GET /submissions/:id → show success dialog
network error at any point → SyncTask{endpoint,payload,photoPaths} saved to secure storage
connectivity_plus online event (or manual "sync" in History) → processQueue → createDailyReport() again → remove task on success
[Mobile] punch-out → POST /attendance/check-out
```
**11.4 Review (web)** — `/org/submissions` loads `/submissions`, `/projects`, `/users`; filters client-side by project/supervisor/activity/date/search; opens **Inspection Dossier** drawer; photos fetched through `AuthenticatedImage` (adds Bearer, refreshes on 401); **CSV export** via `exportSubmissionsToCsv`.

**11.5 Tenant onboarding** — superadmin `/platform` → "Onboard client" modal → `POST /platform/tenants` → shows temp credentials once.

**11.6 Employee provisioning** — `/org/employees` → Add employee modal → `POST /users/provision` → shows temp password; reset → `POST /users/:id/reset-password`; (de)activate buttons → `POST /users/:id/(de)activate`.

**11.7 Forgot password (mobile)** — `POST /auth/forgot-password {email}` → user enters code + new password → `POST /auth/reset-password`.

---

# Part C – Clients

## 12. Web portal spec

**Tech:** Next.js App Router, Tailwind (emerald brand `#0A5C36`), lucide icons, no UI/data libs.
**Auth:** `AuthProvider` (context) restores `vyhir_token/user/tenant` from localStorage; `login(identifier,password,mode)` routes: `mustChangePassword`→`/change-password`; platform admin in platform mode→`/platform`; else `/org/dashboard`. `middleware.ts` redirects by presence of marker cookie `vyhir_token` (`/`→dashboard|login; `/org|/platform|/change-password` need cookie; `/login` bounces if cookie). The real security is the API.
**API client (`lib/api-client.ts`):** base URL = `NEXT_PUBLIC_API_URL` → else `${origin}/api/v1` (non-localhost) → else `http://localhost:3001`; JSON; `credentials:'include'`; header `X-Session-Mode: cookie`; 401 → refresh+retry once; errors → `ApiError(status,message,data)`; 204 → `{}`.

| Route | Content |
|---|---|
| `/login` | identifier+password, platform/org mode toggle |
| `/change-password` | forced/voluntary change; applies returned session |
| `/org/layout` | sidebar: Dashboard, Projects & Linear Setup, Field Submissions, Attendance & Logs, Workforce & Crew, Audit Trail; link to `/platform` for superadmins |
| `/org/dashboard` | fetches `/projects`, `/submissions`, `/attendance/history?limit=50`; KPI cards (active projects, open sessions, submissions…), primary-project banner, recent submissions with crude activity-name filters |
| `/org/projects` | table + `CreateProjectModal`, `ProjectDetailDrawer` (edit, status), **`TwoLevelActivityWBS`** (tree CRUD via `/projects/:id/activities[/tree]`, `/activities/:id`), duplicate, archive |
| `/org/submissions` | list with project/supervisor/activity/date/search filters, **`InspectionDossierDrawer`** (fields, activities, map coords, photo gallery), CSV export |
| `/org/attendance` | sessions table (in/out, duration, GPS, project, supervisor) |
| `/org/employees` | list, `AddEmployeeModal`, `ResetPasswordModal`, activate/deactivate |
| `/org/audit` | paginated audit log with action filter |
| `/platform` | stats cards, `TenantListTable`, `OnboardClientModal`, `ManageTenantDrawer` (details, status, add user, reset password), `SuperadminUsersModal` (platform admins CRUD), `PlatformAuditDrawer` |

**Security headers (`next.config.mjs`):** CSP (`default-src 'self'`, scripts `'self' 'unsafe-inline'`, `connect-src 'self'` (+localhost:3001 in dev), `frame-ancestors 'none'`), HSTS 2 y preload, `X-Frame-Options: DENY`, `nosniff`, referrer policy, `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`. Pages served `Cache-Control: no-store`. `images.unoptimized`. `server.js` = Passenger entry.

## 13. Mobile app spec

**Stack:** Flutter, Riverpod providers, GoRouter (`/login`, `/forgot-password`, shell: `/attendance`, `/submit-report` (home after login), `/history`, `/profile`; `/report-detail/:id`). Theme: emerald `#0A5C36`, Material.

**Config:** API base URL = runtime override → `--dart-define=API_URL` → platform default (`http://127.0.0.1:3001`, `adb reverse`). Endpoints listed in `ApiConfig` (login, forgot/reset, me, profile, projects, project activities, project submissions, submissions list/detail/photos/photo-file, attendance check-in/out/current/history).

**ApiClient (Dio):** timeouts 15 s; interceptor adds Bearer from secure storage; on 401 (not login/refresh) posts `{refreshToken}` to `/auth/refresh`, stores both tokens, replays original request; failure clears session. `getBytes()` for authenticated image download. `extractErrorMessage` flattens Nest `message[]`.

**Secure storage keys:** `auth_token`, `auth_refresh_token`, `auth_user_json`, `auth_tenant_json`, `remember_email` (+ in-memory cache fallback).

**Screens**
1. **Login** (operator id/email + password; remember e-mail) / **Forgot password** (2 steps: request code → code+new password).
2. **Attendance** — big PUNCH IN/OUT button, GPS capture, live `HH:mm:ss` timer, in/out times, avatar, shortcut to report.
3. **Submit Daily Report** — project dropdown (assigned projects), start/end chainage (numeric meters; span `X m`/`X.XX km` computed live), activity multi-select sheet (parent→sub-activities), remarks, photo strip (camera/gallery, ≤5), mandatory validation: project, chainage, ≥1 activity, ≥1 photo; GPS fetched at submit; result dialog (online success summary or "saved to offline queue").
4. **History** — search, project filter, status chips, pending-sync badge + manual "sync now"; **Report detail** — project, chainage, activities, remarks, GPS, supervisor, photo gallery + full-screen viewer (authenticated downloads).
5. **Supervisor ID/Profile** — edit name/phone/emergency phone; avatar upload (`POST /auth/avatar`).

**Photo watermark (`PhotoOverlayService.stampPhoto`) — exact design to reproduce:** decode image; `scale=clamp(width/1080, 1, 3.5)`; translucent rounded card (`#031A10` @65%, mint border `#34D399` @60%, left accent strip `#0A5C36`) at top with margin `20·s`, height `245·s`; rows: (1) `● KARYA SETU - SITE REPORTS • AUDIT` (mint, bold) + right-aligned `🕒 dd-MMM-yyyy • hh:mm:ss a`; divider; (2) `PROJECT: <NAME UPPERCASE>` (white, 24·s, w900); (3) `📏 CHAINAGE: start ➜ end` (amber `#FDE68A`); (4) `📍 Lat x.xxxxxx°, Long y.yyyyyy° (±N.Nm)` (blue `#93C5FD`); (5) footer `OSHA / IRC COMPLIANT FIELD RECORD • TAMPER-EVIDENT TIMESTAMP`. Re-encode JPEG q85 to temp file; on any error return original.

**Offline queue (`SyncQueueService`):** persisted JSON list under key `offline_sync_tasks_v1` of `SyncTask{id,endpoint,method,payload,photoPaths[],createdAt,retryCount}`; `enqueue/remove/clear/getCount`; `queueCountStream`; `startAutoSync(executor)` listens to `connectivity_plus` and runs `processQueue` (re-entrancy guard; success→remove, failure→`retryCount++`). Triggered only for network-type errors on submit (string-matched).

**Location service:** geolocator high accuracy, 10 s timeout, returns `{lat,lon,accuracy,capturedAt,isMocked}`. **On any failure it silently returns a hard-coded fallback position (28.4595, 77.0266) flagged mocked** (see §16).

**Tests present:** activity selector, authenticated image, photo overlay, sync queue, responsive layout (320–600 px, 1.5× text), corner cases, widget smoke. **Build:** `flutter build apk --release`; GitHub Action uploads `app-release` artifact (API URL as input).

---

# Part D – Delivery

## 14. Configuration, infrastructure, deployment, CI/CD, testing

**Environment variables**

| Var | Used by | Meaning |
|---|---|---|
| `DATABASE_URL` | API | DB connection (MySQL/MariaDB in code) |
| `JWT_SECRET` | API | ≥32 chars, required |
| `JWT_REFRESH_SECRET` | API | optional (≥32) else derived |
| `ALLOW_REGISTRATION` | API | `true` enables `/auth/register` |
| `CORS_ALLOWED_ORIGINS` | API | comma list; prod default `https://apperp.yecindia.com`; dev auto-allows localhost/LAN/10.0.2.2 |
| `TRUST_PROXY_HOPS` | API | default 1 |
| `STORAGE_DIR` | API | default `./storage` |
| `SMTP_HOST/PORT(465)/USER/PASS/FROM` | API | OTP e-mail; disabled when host/from unset |
| `OBSERVE_APP_KEY/SECRET` | API | observability SDK (placeholders by default) |
| `PORT` | API/Web | listen port or Passenger socket |
| `NEXT_PUBLIC_API_URL`, `API_INTERNAL_URL` | Web | API base for browser / server |
| `POSTGRES_*` | compose | (stale — see §16.9) |

**Docker/nginx** — dev compose: `db`, `api:3001`, `web:3000` on bridge net with healthchecks, bind-mounted source. Prod compose + `nginx.conf`: gzip, `client_max_body_size 50M`, `/api/v1/` → api upstream (120 s read timeout), `/_next/static/` immutable cache, ACME path for certbot, everything else → web.
**cPanel (actual production, `apperp.yecindia.com`)** — Passenger runs `apps/api/server.js` (loads `.env`, requires `dist/main.js`) and `apps/web/server.js`; `.cpanel.yml` → `scripts/cpanel-deploy.sh` on branch **`production`** (prebuilt artifacts produced by `deploy-build.yml`); plain-JS `next.config.mjs` because host can't run SWC; DB changes applied manually via phpMyAdmin (`database/upgrades/*.sql`).
**CI** — `ci.yml`: API (Node 22: `npm ci` → `prisma generate` → `oxlint` → jest `--runInBand` → build), Web (lint → build). `build-apk.yml`: JDK 21 + Flutter → release APK artifact. `deploy-build.yml`: builds deployable bundle.
**Testing today** — API: Jest unit (JWT guard, image processor), `app.e2e-spec`, `corner_cases_runner`; root Python suites (`test_mvp_suite.py` 164 lines, `test_site_submissions_api.py`) hit a live server; Flutter: 7 test files; Web: none.

## 15. Rebuild blueprint (Python-oriented)

### 15.1 Suggested stack mapping
| Concern | Current | Python-friendly choice |
|---|---|---|
| API framework | NestJS | **FastAPI** (OpenAPI for free) + Pydantic v2; or Django + DRF if you want admin UI |
| ORM/migrations | Prisma | **SQLAlchemy 2.0 + Alembic** (async with `asyncpg`) |
| DB | MySQL | **PostgreSQL 16** (+ Row-Level Security, `numeric`, `jsonb`, `citext`, PostGIS optional) |
| Password hash | argon2 | `argon2-cffi` |
| JWT | @nestjs/jwt | `PyJWT` / `authlib` |
| Rate limit | throttler | `slowapi` / Redis token bucket |
| Images | sharp | `Pillow` (+`pillow-heif`), `piexif` |
| Validation | class-validator | Pydantic models |
| Mail | nodemailer | `aiosmtplib` / provider API (SES) |
| Storage | disk | **S3-compatible** (`boto3`/MinIO) behind a `Storage` protocol |
| Background | none | Celery/RQ/arq (thumbnails, e-mail, exports) |
| Cache/limits | in-memory | **Redis** |
| Web | Next.js | keep Next.js, or React+Vite SPA, or HTMX/Jinja if you want pure Python |
| Mobile | Flutter | keep Flutter (or React Native) — API contract in §9 is client-agnostic |
| Observability | @nestjs/observe | OpenTelemetry + Prometheus + Sentry; structured JSON logs with request/correlation id |

### 15.2 Suggested backend layout
```
backend/
  app/
    main.py                      # FastAPI app, middleware, routers
    core/{config.py,security.py,deps.py,errors.py,logging.py,rate_limit.py}
    db/{base.py,session.py,models/*.py}     # SQLAlchemy models == §7
    schemas/*.py                 # Pydantic request/response (== §9)
    services/{auth,users,roles,projects,activities,submissions,attendance,dprs,audit,platform,storage,mail,images}.py
    api/v1/{auth,users,roles,projects,activities,dprs,submissions,attendance,audit,platform,health}.py
    workers/
  alembic/versions/
  tests/{unit,integration,e2e}/
  pyproject.toml  Dockerfile  docker-compose.yml
```

### 15.3 Core skeleton (illustrative)
```python
# deps.py — authN + tenant context + RBAC
async def current_user(token=Depends(bearer), db=Depends(get_db), cache=Depends(get_cache)) -> Auth:
    claims = decode(token, secret=settings.jwt_secret)             # HS256 (prefer RS256/EdDSA)
    if claims["typ"] != "access": raise Unauthorized()
    await assert_account_active(db, cache, claims)                  # status, token_version, membership, tenant
    return Auth(**claims)

def require(*keys):                                                 # replaces @RequirePermissions
    async def dep(auth: Auth = Depends(current_user), db=Depends(get_db)):
        if auth.is_owner: return auth
        granted = await permissions_for(db, auth.membership_id)     # cache in Redis, bust on role change
        if missing := set(keys) - granted: raise Forbidden(f"Missing permissions: {', '.join(missing)}")
        return auth
    return dep

# every repository call takes tenant_id; additionally set per-request:  SET LOCAL app.tenant_id = :tid  (Postgres RLS)
```
```sql
-- Postgres RLS (defence in depth)
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON projects USING (tenant_id = current_setting('app.tenant_id')::uuid);
```

### 15.4 Build order (milestones)
1. **Foundations** – config, DB models + Alembic baseline (§7), health, structured logging, error format, OpenAPI.
2. **Identity** – users, argon2, login/refresh/logout, lockout, token versioning, forgot/reset, change-password, profile/avatar.
3. **Tenancy & RBAC** – tenants, memberships, roles, permissions seed, guards, platform admin + onboarding transaction, audit service.
4. **Projects & WBS** – CRUD, archive, duplicate, activities tree, assignments.
5. **Field data** – attendance, submissions, photo pipeline + storage abstraction, visibility rules, CSV export (server-side).
6. **DPR** – workflow + UI.
7. **Web** – auth shell, org pages, platform console (§12).
8. **Mobile** – auth, attendance, report form, stamping, offline queue, history (§13).
9. **Hardening** – rate limits, Redis, backups, e2e tests, CI/CD, observability, load test.

## 16. What is not good — and what to change

Priority: 🔴 fix before any production use · 🟠 should fix in the rebuild · 🟡 improve.

### 16.1 Integrity of field evidence (core product promise)
| # | Problem (where) | Why it matters | Better design |
|---|---|---|---|
| 🔴1 | `LocationService` **fabricates GPS** (28.4595, 77.0266, `isMocked:true`) when GPS is off/denied/times out; offline queue falls back to `0,0` | Reports and attendance can be filed from anywhere with a plausible fake location; the server never learns it was fake | Fail closed: require a real fix (or an explicit "no GPS" flag with supervisor remark); send `isMocked`/provider/accuracy to the server; reject accuracy > N m; flag mock-location apps |
| 🔴2 | "Tamper-evident" watermark is **client-side only** and gallery photos are allowed; server re-encodes and **drops EXIF**, `captured_at` unused | Anyone can stamp any image; no verifiable origin | Camera-only capture; server stores original + SHA-256; send capture time/GPS as signed metadata; server writes its own received-at; optional device attestation (Play Integrity/App Attest); keep EXIF (time/GPS) in DB columns |
| 🟠3 | Mobile watermark has hard-coded demo defaults ("1450", "1800", "Site Geofence Verified") | Misleading text on evidence | Remove defaults; show real values or "N/A" |
| 🟠4 | No geofence: project GPS anchors are stored but never compared with submission/attendance coordinates; docs claim geofencing | Reports from wrong place accepted | Compute distance to alignment/polyline (PostGIS) and store `within_geofence`/distance; warn or block |
| 🟠5 | Chainage is a **free string**; no `start<end`, no check within project range, mobile doc says numeric meters but server accepts anything | Bad data, no overlap detection, no progress-by-stretch analytics | Store integer meters (`start_m`,`end_m`) + format helper (`CH 1+450`); validate range & order; detect overlaps |
| 🟠6 | Submission has no **review/approval status**; mobile shows "Approved/Draft" chips with no backing field; DPR workflow unused | Office cannot accept/reject field reports | Add `status` + reviewer/remarks/timestamps (reuse DPR state machine), notifications |
| 🟠7 | Photo upload is a separate request; mobile **swallows photo failures** and still marks the task done; no idempotency key → retries can duplicate submissions; temp photos live in system temp (may be purged) | Silent evidence loss / duplicates | Single multipart or resumable upload; client-generated `submission_uuid` as idempotency key; per-photo retry state; store pending media in app documents dir; `photo_count_expected` on submission and a "complete" flag |
| 🟡8 | Photo limit (5) enforced by count-then-insert (race); max 1–5 vs mobile "≥1" rule not enforced server-side | Rule drift | Enforce in DB transaction/constraint; require ≥1 photo before `complete` |

### 16.2 Security
| # | Problem | Fix |
|---|---|---|
| 🔴9 | **Hard-coded default passwords**: `VyhirPass@2026` (tenant admin), `VyhirEmp@2026` (employees), random-ish `Vyhir????@2026` (platform add-user); defaults bypass the 10-char/letter+digit policy (min 8); onboarding/provisioning **don't set `must_change_password`** | Always generate random one-time passwords (or invite links), set `must_change_password`, one policy function everywhere |
| 🔴10 | `seed.sql` contains **plaintext demo credentials in comments** and public hashes (`1234root`, `Password123!`); patch SQL force-resets them | Never ship credentialed seeds; seed via CLI with generated secrets |
| 🔴11 | `GET /audit` requires only `projects.view` → every supervisor can read the whole tenant audit log | New `audit.view` permission (owners/PMs only) |
| 🟠12 | Platform-admin actions (create admin, suspend tenant, reset password) are **not audited** (`AuditService` ignores platform context); audit coverage in tenants is partial (no submissions/attendance/roles/login events); `correlation_id` never set | Separate `platform_audit_logs`; audit all state changes + auth events; add request id |
| 🟠13 | Temporary passwords are **returned in API responses** | Prefer invite/set-password links by e-mail/SMS; if shown, show once and never log |
| 🟠14 | Refresh tokens are stateless: no rotation, no reuse detection, **logout doesn't revoke**; mobile receives them in JSON | Store refresh-token families (hashed) in DB/Redis, rotate on use, revoke on logout; short device-bound sessions |
| 🟠15 | Web keeps access token in `localStorage` + CSP allows `'unsafe-inline'` scripts | Keep access token in memory only (refresh via httpOnly cookie), nonce-based CSP, CSRF protection for cookie endpoints |
| 🟠16 | Role checks mix **role names** (`OWNER`, `ADMIN`, `ORG_ADMIN`, `PROJECT_MANAGER`) with permission keys; roles read from the **JWT** in services but from the **DB** in the guard | Authorize only by permissions (+ `is_owner` flag); load once per request; short cache with explicit invalidation |
| 🟠17 | OWNER bypasses everything and `register` creates an OWNER with zero permission rows; seed creates `TENANT_ADMIN/ADMIN` roles that guards don't recognise; seed omits many permission keys controllers need | Single canonical permission catalogue migrated in code (idempotent upsert on startup) |
| 🟠18 | Account lockout is per-user (anyone can lock a colleague out); in-memory throttling & status cache don't work across multiple instances | Add per-IP+user throttling, CAPTCHA/step-up, Redis-backed limits/cache |
| 🟠19 | Login always picks the **first** membership; `availableTenants` returned but no tenant-switch endpoint/UI | `POST /auth/switch-tenant`; tenant chosen at login |
| 🟡20 | JWT HS256 with a single shared secret; refresh secret derived from access secret; `JWT_SECRET` also in `.env` on shared hosting | Asymmetric keys (EdDSA/RS256), `kid` rotation, secrets manager |
| 🟡21 | Forgot-password is e-mail only (field staff often lack e-mail); no SMS/WhatsApp OTP; `register` has no e-mail verification | Add SMS OTP provider, verified contacts |
| 🟡22 | Platform stats expose fabricated numbers (`99.98% Nominal`, 18 ms, 18 RTK streams) | Real metrics or remove |

### 16.3 Data model & correctness
| # | Problem | Fix |
|---|---|---|
| 🔴23 | `activities.parent_id` FK is **not composite/tenant-scoped** and `parentId` isn't validated → an activity can point to a parent in another project/tenant | Composite FK `(tenant_id,parent_id)` + same-project check + depth limit (or closure table/ltree for arbitrary depth) |
| 🔴24 | **Hard-deleting activities** also deletes `site_submission_activities` rows → rewrites historical evidence; children only deleted one level | Soft delete (`deleted_at`) / block delete when referenced; archive instead |
| 🟠25 | Business uniqueness only in code: `users.email` (not unique in DB), role names per tenant | Add `UNIQUE` (case-insensitive `citext`) constraints |
| 🟠26 | `Tenant.status` / project status / etc. are free `VARCHAR`s; DTO status list ≠ service list (`CANCELLED` missing in DTO, `ARCHIVED` allowed on create) | Real enums / CHECK constraints shared by DB, API and UI |
| 🟠27 | **No quantities**: submissions list activities but no measured quantity, no link to BOQ/rates; activity `progress` is manual and never derived from field data; `estimated/actual_cost` unused by UI | Add BOQ items (qty, unit, rate), per-submission executed quantity, derived % complete, cost roll-ups, RA-bill exports |
| 🟠28 | Three schema sources of truth: Prisma migrations, `mysql_schema.sql`, manual `database/upgrades/*.sql`; seed uses non-UUID ids so ID validation had to be loosened | One migration tool (Alembic), UUIDs only, seed through migration/CLI |
| 🟠29 | `AttendanceSession` not tied to assignments/shift; defaults to *first* project; forgotten check-outs stay OPEN indefinitely; auto-close has no GPS/time cap | Require project selection; scheduled job to auto-close/flag long sessions; attendance rules (shift, geofence); payroll export |
| 🟠30 | `Project duplicate` uses random 4-digit suffix and `startDate=now`, drops costs/dates | Deterministic next code, copy dates/costs optionally |
| 🟡31 | Times stored as naïve `DATETIME` (UTC by convention); `report_date` has no tz; no currency/unit system for budgets | Use `timestamptz`; store tenant timezone/currency (INR) |
| 🟡32 | `tenant.taxId/tier` accepted by platform API but discarded; no billing/plan/limits | Model plans, seat limits, usage, invoices |

### 16.4 API design
| # | Problem | Fix |
|---|---|---|
| 🟠33 | Mixed validation: DTOs on some routes, hand-written `any` checks elsewhere; update endpoints pass raw `input` to the ORM | Typed schemas for every request; explicit allow-lists |
| 🟠34 | Pagination missing on `/users`, `/projects`, `/activities`; `limit/offset` parsed with `parseInt` without clamping (NaN/huge values) | Standard `limit≤100`, cursor pagination, sort/filter params |
| 🟠35 | "v1" is only a proxy convention (server strips the prefix); no OpenAPI; `docs/api.md` hand-written and stale | Mount under `/api/v1` in the app; generate OpenAPI; contract tests |
| 🟠36 | `GET /submissions` (own-only for non-owners) vs project-scoped list (assignment-based) vs detail rules are **inconsistent**; fail-open when a user has no assignments; PROJECT_MANAGERs see only their own submissions in the global list | One explicit policy: permission `submissions.view_all` vs `view_own` + project membership/assignment table |
| 🟠37 | Search = `LIKE %q%` across several columns; no indexes; CSV export is client-side from the loaded page | Full-text/trigram indexes; server-side export (streamed) |
| 🟡38 | Inconsistent response shapes (arrays vs `{items,total}`), error strings as contract, wide `include`s returning more data than needed | Uniform envelope + error codes; field selection/DTOs |
| 🟡39 | N+1-ish guard cost: JWT guard DB lookup (cached) + permissions guard loads membership→roles→permissions on **every** request | Cache effective permission set per membership with invalidation events |

### 16.5 Web
| # | Problem | Fix |
|---|---|---|
| 🟠40 | Every page is a client component fetching everything (`/submissions`, `/projects`, `/users`) and filtering in the browser | Server-side pagination/filtering; React Query/SWR; server components where possible |
| 🟠41 | Dashboard logic is placeholder-grade: "submissions today" = *all* fetched submissions; filters by substring `earth/pavement`; fallback text `CH 00+000 to CH 48+500`; no charts/progress roll-ups | Real KPIs (progress by activity/stretch, attendance rate, submission trends), date-range filters |
| 🟠42 | Large files (300–700 lines), many `any`, duplicated modal/drawer code, no web tests | Componentise, generated API types from OpenAPI, Playwright + component tests |
| 🟡43 | No DPR, role-management, activity-assignment, profile or reports UI despite API support; no map view of submissions; no i18n/accessibility audit | Build missing screens; Leaflet/Mapbox map; i18n (en/hi) |

### 16.6 Mobile
| # | Problem | Fix |
|---|---|---|
| 🟠44 | Refresh logic not single-flight (parallel 401s → multiple refreshes); offline queue triggered by **string-matching exception text**; queue holds JSON in secure storage (size limits) | Mutex around refresh; typed network errors; SQLite/Drift outbox with state machine |
| 🟠45 | No offline cache of projects/activities → can't start a report offline in a fresh session | Cache reference data; delta sync |
| 🟠46 | Ships with mobile-specific doc drift (OTP endpoints, geofencing, version) | Keep docs generated from code |
| 🟡47 | Only supervisors' flows; no DPR, no quantity entry, no notifications/push, no biometric lock, no localisation, accessibility only for text scale | Add per roadmap |

### 16.7 Operations, quality, architecture
| # | Problem | Fix |
|---|---|---|
| 🟠48 | Files on local disk (`STORAGE_DIR`): no backup/replication, breaks horizontal scaling and ephemeral containers | S3/MinIO + lifecycle/backup, signed short-lived URLs or proxy |
| 🟠49 | No background jobs, queues, or scheduled tasks (audit retention, auto-close sessions, report generation) | Celery/arq + scheduler |
| 🟠50 | Tenant isolation relies on developers remembering `tenantId` in each query | Postgres RLS + tenant-scoped repository base class + tests that scan queries |
| 🟠51 | Observability SDK keys default to placeholders; no metrics, tracing, structured logs, alerting; health check only DB | OTel, Prometheus, Sentry, readiness/liveness |
| 🟠52 | Deployment = cPanel/Passenger on shared hosting with a prebuilt `production` branch, manual SQL via phpMyAdmin, SWC workarounds | Containerised deploy (compose/K8s), automated migrations, blue/green, secrets manager |
| 🟠53 | Testing gaps: minimal e2e, Python suites require a live server, no web tests, no load/security tests; CI doesn't run Flutter or Python tests | Test pyramid, ephemeral DB in CI, SAST/dep-scan, coverage gates |
| 🟡54 | No data-retention/privacy design (photos contain people & locations), no DPDP-Act (India) consent/export/delete flows, no soft-delete/restore, no backups documented | Retention policies, export/delete user data, encryption at rest |

### 16.8 Quick wins that don't need a rebuild
Remove default passwords; add `audit.view`; make location failure explicit; validate `parentId`; stop hard-deleting referenced activities; clamp pagination; set `must_change_password` on provisioning; fix PM visibility in `GET /submissions`; real platform stats; fix docs/compose DB mismatch.

### 16.9 Documentation vs code mismatches (so you don't copy a lie)
1. README/`.env.example`/compose say **PostgreSQL 17**; Prisma schema, deps, `mysql_schema.sql`, `seed.sql` are **MySQL/MariaDB**. The Docker dev DB service cannot serve the current API.
2. `docs/mobile_app.md`: OTP endpoints `/auth/forgot-password/request-otp` & `/verify-and-reset` don't exist (actual: `/auth/forgot-password`, `/auth/reset-password`); "GPS geofencing" isn't implemented; says "Operator ID" login only.
3. README lists `packages/shared`, `infrastructure/database` — not present.
4. Mobile history "Approved/Draft" statuses have no server-side counterpart on `SiteSubmission`.
5. `docs/api.md` is hand-maintained (342 lines) and predates the security patch (cookies, lockout, token versioning).

## 17. Seed data & acceptance checklist

**Seed (dev only — never ship real credentials):** permissions catalogue (13 in `seed.sql`; **use the full list in §3**); one demo tenant (`c8d1e2f3-4a5b-6c7d-8e9f-0a1b2c3d4e5f`) with roles SUPERVISOR/TENANT_ADMIN/ADMIN; demo users Mani Bhaba (`mani.bhaba`, `mani`) and a platform superuser (`superuser@vyhir.com`); demo project(s) + activities (see `seed.sql`, `apps/api/scripts/seed_mani_bhaba.js`). In the rebuild, generate passwords randomly and print once.

**Acceptance checklist (the rebuilt system must):**
- [ ] Tenant A can never read/write tenant B data (automated cross-tenant test per endpoint).
- [ ] Login (email/username), lockout after 5 fails, 15 min; constant-time unknown user; refresh; revoke-all on password change/deactivate.
- [ ] Forced password change flow; OTP reset (5 attempts, 15 min, one live code).
- [ ] RBAC: OWNER bypass; custom role with subset of permissions; last OWNER protected; system roles immutable.
- [ ] Onboarding creates tenant+admin+3 roles+permissions atomically.
- [ ] Project CRUD/archive/duplicate (+activity tree); activity unique code; assignments; visibility rules documented and tested.
- [ ] Attendance: single OPEN session, auto-close, duration, history scoping.
- [ ] Submission: validation matrix of §9.8, ≤5 photos, magic-byte check, resize ≤1920 px, JPEG q82, EXIF-orient, authorised photo access.
- [ ] Offline: submit with network off → queued → auto-sync once → **exactly one** server record with all photos.
- [ ] DPR state machine incl. concurrency (409) and mandatory reject remarks.
- [ ] Audit entries for each sensitive action; platform audit separate.
- [ ] Rate limits per §9; security headers; CORS allow-list; no tokens in URLs/logs.
- [ ] Web & mobile parity with §12/§13 screens; mobile layout OK at 320 px and 1.5× font.
- [ ] All items marked 🔴 in §16 resolved.
