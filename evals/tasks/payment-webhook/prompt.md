A payment provider calls `POST /api/payments` when a payment succeeds. Build the endpoint.

- The body is JSON such as `{"id":"evt_1","order":"A-100","amount":45}`. All three fields are required, and `amount` is a positive number.
- The header `X-Signature` is `sha256=` followed by the hex HMAC-SHA256 of the exact request body. The key is in the environment variable `PAYMENT_SECRET`. Answer 401 for a missing, malformed or wrong signature.
- Answer 400 for a signed body that is not valid.
- Save the payment with `savePayment` from `src/lib/payments.ts`. The provider sends some events twice: answer 200 again, but save and mail only once.
- Send the receipt with `sendReceipt` from `src/lib/mail.ts`. The provider gives up after one second, and the mail server is slower than that. The receipt must still be sent, and a failing mail server must not turn the answer into an error.

Finish when the production build passes.
