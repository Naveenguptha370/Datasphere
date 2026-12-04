# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in DataSphere, please report it privately to the maintainers before opening a public issue:

- Include a clear description of the issue, affected endpoints or components, and minimal reproduction steps.
- Do not include real customer data or production secrets in bug reports.

## Secret Management

- Never commit `.env`, `backend/.env`, API tokens, private keys, or database passwords to Git.
- Always configure runtime secrets via environment variables (`DATABASE_URL`, `SECRET_KEY`).
- Rotate `SECRET_KEY` immediately if exposure is suspected.
- Use `backend/.env.example` only for non-secret placeholder documentation.

## Authentication Principles

- Passwords are never stored or logged in plaintext; all passwords are salted and hashed with `bcrypt` (cost factor 12).
- Access tokens are signed JWTs (`HS256`) with explicit expiration (`ACCESS_TOKEN_EXPIRE_MINUTES`) and required `sub`, `iat`, and `exp` claims.
- Protected endpoints enforce Bearer token validation via centralized dependencies and return structured `401 Unauthorized` responses without leaking internal stack traces.
