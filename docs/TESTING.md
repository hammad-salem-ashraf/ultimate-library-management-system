# Testing and quality assurance

## Automated tests

Run:

```powershell
npm test
```

The Node built-in test runner checks borrowing deadline arithmetic, overdue-day rounding, fine calculations, balance calculations, pagination bounds and invalid policy inputs. These tests do not require a running MySQL server.

Run a syntax check over server and browser JavaScript with:

```powershell
Get-ChildItem server,public/assets -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

## Integration checklist

Run against a disposable MySQL database configured in `.env`:

1. Initialize the schema and sign in with the bootstrap administrator.
2. Create a test student, verify the email link and confirm the student cannot access administrator routes.
3. Add a title/copy, issue it to an active member, and confirm a second issue attempt cannot take the same copy.
4. Return one item twice and confirm the second return is rejected. Confirm damaged copies are not returned to available stock.
5. Renew a loan owned by another account, an overdue loan, a loan over the renewal limit, and a loan with a conflicting reservation; each must fail.
6. Submit a partial fine payment. Confirm the fine remains outstanding/partial until verification; verify once and confirm a second verification is rejected.
7. Reserve a title, let the reservation expire, and confirm the background maintenance task releases the reserved copy.
8. Submit and review acquisition requests, create/approve/send an order, receive part of it, then receive the remainder and confirm inventory counts.
9. Upload a permitted digital file and confirm role restrictions block unauthorized downloads.
10. Book overlapping seat slots and confirm only one request succeeds; test visitor check-in/check-out ownership.
11. Export PDF and Excel reports and open both files.
12. Change a user’s role/status during an active session and confirm subsequent protected requests use the updated authorization state.

Concurrency checks should issue one copy from two independent sessions at the same time and create overlapping seat reservations. Exactly one competing transaction should succeed. Production acceptance also requires an HTTPS, SMTP and backup/restore check in the target environment.
