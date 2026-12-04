# Week 09 security audit

## Fixes and attack evidence

| Problem | Where | Attack and unsafe result | Fix | Passing test |
| --- | --- | --- | --- | --- |
| Self-assigned organiser role (A01) | `api/src/auth/dto/register.dto.ts:3-11`; `api/src/auth/auth.service.ts:38` | `POST /auth/register` with `"role":"ORGANISER"` was accepted (201), creating an organiser account that could create events. | Removed `role` from the registration DTO and always assign `STUDENT` in the service. Unknown fields are rejected by the global validation pipe. | `mass assignment: register may not choose its own role (400)` |
| Booking IDOR (A01) | `api/src/bookings/bookings.service.ts:23` | A user could request `GET /bookings/<another-user-booking-id>` and receive the other user's booking (200). | The read method now uses the existing ownership check and returns 403 to a different user. | `IDOR: a student cannot read another user’s booking by changing the id` |
| Password hash exposure (A02) | `api/src/auth/auth.service.ts:67` | `GET /auth/me` returned the complete database user, including `passwordHash`. | `/auth/me` now returns `toPublicUser(user)`, matching registration and login. | `no response contains a password hash` |
| Guessable JWT signing secret (A02) | `api/src/auth/jwt-options.ts:4` | Starting without `JWT_SECRET` silently used the public value `secret`, allowing forged tokens if left unchanged. | Startup now fails unless the environment provides at least 32 characters for `JWT_SECRET`. | `refuses to start without a secret`; `refuses a short, guessable secret` |
| SQL injection in event search (A03) | `api/src/events/events.service.ts:20-29` | `GET /events?search=%27%20OR%20%271%27%3D%271` could change the SQL predicate and return all events instead of matching the search. | Search uses Prisma's parameterized `contains` filters rather than interpolating input into raw SQL. | `a search for %j is just text: 200 and no events`; `the tables are still there afterwards` |
| Stored XSS in descriptions (A03) | `web/src/pages/EventDetailPage.vue:63` | An event description containing `<img src="x" onerror="window.hacked = true">` was interpreted as markup when rendered. | Vue text interpolation escapes the description; `white-space: pre-line` at line 84 keeps authored newlines readable without HTML. | `shows the description as text, never as HTML` |
| Missing security headers (A05) | `api/src/setup.ts:14` | Responses lacked Helmet headers and disclosed the Express framework through `X-Powered-By`. | Registered Helmet middleware to set security headers and hide the framework. | `sends security headers and hides the framework` |
| Overly permissive CORS (A05) | `api/src/setup.ts:15` | A request from `https://evil.example` received `Access-Control-Allow-Origin: https://evil.example`. | CORS now allows only the configured `WEB_ORIGIN` (defaulting to the local Vue dev server). | `CORS: a page on another origin may not read our responses`; `allows the Vue dev server origin (CORS), including the Authorization header` |
| Internal error details exposed (A05) | `api/src/setup.ts:1-19`; removed `api/src/all-exceptions.filter.ts` | An unexpected database error returned its message and stack to the client. | Removed the custom filter; Nest's default handler returns a generic 500 response while keeping internal details out of the response. | `an unexpected error returns a plain 500, without the message or stack` |
| Unrestricted authentication attempts (A07) | `api/src/auth/auth.module.ts:14`; `api/src/auth/auth.controller.ts:22,29` | Repeated login guesses could be sent without a request limit. | Added a five-request-per-minute throttler to registration and login only. | `the 6th login attempt in a minute gets 429 Too Many Requests`; `reading events is not rate limited` |

## Security questions

### 1. Why does Prisma `contains` stop SQL injection, and what reaches the database?

Prisma treats the search value as data and binds it as a query parameter; it does not concatenate the value into SQL syntax. PostgreSQL receives generated SQL with placeholders and the search string separately as a bound value. The unsafe hand-written query instead sent one SQL string with the attacker-controlled search inserted inline, so quotes and `OR` were parsed as SQL syntax.

### 2. Why did `whitelist: true` not stop `role`, and what makes it stop now?

The validation pipe's whitelist is based on properties declared and decorated on the DTO. Since `role` was explicitly declared and decorated in `RegisterDto`, it was an allowed property rather than an unknown one. Removing it from the DTO makes `forbidNonWhitelisted: true` reject the submitted role with 400, and the service always creates students.

### 3. Why does an Authorization header protect against CSRF, and what if tokens move to cookies?

Browsers do not automatically attach an application's bearer token to cross-site requests; attacker-controlled pages therefore cannot make the browser authenticate a request with that header. If authentication moves to automatically sent cookies, use appropriate `SameSite` and `Secure` cookie settings and add CSRF protection such as a CSRF token for state-changing requests.

### 4. What does CORS protect, and what does it not protect?

CORS tells browsers which origins may read a cross-origin response, so a disallowed page cannot inspect the API response through browser JavaScript. It does not stop the request from reaching the server, nor does it block non-browser clients or replace authentication and authorization.

### 5. What happens to rate limiting behind Nginx, and how can it be fixed?

If the application trusts only the direct connection, every request may appear to come from Nginx at `127.0.0.1`, causing unrelated clients to share a limit. Configure Express/Nest to trust only the known proxy hop(s), ensure Nginx overwrites the forwarded client-IP header, and keep the proxy boundary restricted so clients cannot spoof that header.
