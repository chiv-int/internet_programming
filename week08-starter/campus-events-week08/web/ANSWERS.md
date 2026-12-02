# Week 8 answers

## 1. 401 and 403

`GET /auth/me` without a valid bearer token returns 401 because authentication is missing or invalid. `POST /events` with a valid student token returns 403 because the student is authenticated but does not have the organiser role.

## 2. Password hashes

An attacker who obtains Dara's Argon2 password hash cannot directly recover her password; Argon2 is a deliberately expensive one-way password hash, so each guess must be checked separately. Unsalted SHA-256 is extremely fast and produces the same digest for the same password, making large precomputed lookup tables and rapid guessing much more effective.

## 3. Forged JWT role

`JwtAuthGuard` refuses the edited token when `verifyAsync` checks its signature: changing the payload invalidates the signature, so the guard returns 401 before the route or roles guard runs. The role in a request is taken from the verified token, not trusted from a client-supplied value.

## 4. API authorization

The router guard only controls navigation in the user's browser and can be bypassed by calling the API directly or changing client-side code. The API must independently verify the signed token and role for every protected operation; otherwise a student could send the same event-creation request without using the Vue app.

## 5. localStorage and XSS

JavaScript running through an XSS vulnerability can read a token from localStorage and use it to make authenticated requests as the user until it expires or is revoked. An HttpOnly cookie cannot be read by page JavaScript, which reduces token theft through XSS, though an application using cookies must also handle CSRF protections.
