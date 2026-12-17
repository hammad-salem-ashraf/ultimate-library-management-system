# User guide

## Sign in and accounts

Students can create an account from the landing page. Registration assigns the student role only. Open the email verification link before signing in. Staff and librarian accounts are created by authorized library personnel. Use **Forgot password?** to request a time-limited reset link.

The workspace menus are selected by the account’s active role. **My account** lets users update their name and phone number, change their password and download a borrowing statement. Sign out ends the server-side session.

## Students and staff

- **Catalog:** search by title, ISBN and classification; use **Reserve** to join a title’s queue.
- **Reservations:** review requests and queue status. Pending reservations can be cancelled by their owner.
- **Borrowings:** review current loans, return deadlines and history. Renewal requests are checked against the configured limit, outstanding fines and reservation queue.
- **Fines:** review outstanding balances, submit a payment against an outstanding fine and download verified receipts. The fine is settled only after an authorized verifier confirms the payment.
- **Digital library:** view and download resources allowed for the account’s role.
- **Acquisitions:** suggest a title and follow its review/purchase status.
- **Study spaces & visits:** request a room/seat time slot and record library check-in.
- **Help & support:** send feedback, file a complaint, read announcements and browse frequently asked questions.

## Librarians

- Use **Catalog** to add or bulk import titles and maintain category, publisher and author records. Catalog and inventory spreadsheets are available under **Reports**.
- Use **Inventory** to register a physical copy. Each copy receives a unique code, barcode and QR image; copy condition changes are recorded in its history.
- Use **Borrowings** to issue copies to active eligible users. Scan a copy barcode in the checkout field to select an available copy. Copies are locked and marked unavailable during issue processing.
- Use the return workflow to record the borrowing and item identifiers, record condition, and calculate configured overdue charges. Damaged returns enter copy condition history.
- **Reservations** shows the queue. Review actions are permission controlled.
- **Digital** accepts PDF, EPUB, Word and PowerPoint uploads within the configured size limit.
- **Acquisitions** supports request review, supplier records, order drafts, sending and receiving deliveries. Received order items are registered as book titles and copies.
- **Equipment** tracks library assets and maintenance. **Study spaces & visits** records seat requests and visitor check-ins.

## Administrators

- **People:** create/activate accounts, update role assignments and send password reset links.
- **Settings:** update typed policy values and grant/revoke permissions for non-administrator roles. Administrator permissions are protected.
- Configure academic year dates from **Settings**. Setting one year as current clears the prior current year in the same transaction.
- **Fines & payments:** review pending payments and verify or reject each record. Verification updates the fine balance and assigns a receipt number.
- **Reports:** view analytics and download PDF or Excel exports.
- **Help & support:** publish announcements, maintain FAQs and review member submissions.
- **Procurement:** submit purchase orders for approval and approve pending orders.

## API response conventions

Successful JSON responses include `success: true`. Errors include `success: false` and a message. A missing/expired login session returns HTTP 401, a missing permission returns HTTP 403, invalid input returns HTTP 400, and conflicting business state returns HTTP 409.
