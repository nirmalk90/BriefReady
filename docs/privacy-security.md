# Privacy and security

BriefReady sends the request to its server. AI mode also sends it to the configured provider. The workspace identifies the provider before analysis and the actual mode afterwards. The fallback can run without any AI key. Provider retention and hosting infrastructure policies can apply separately. [OpenAI API data controls](https://platform.openai.com/docs/guides/your-data) · [Gemini API terms](https://ai.google.dev/gemini-api/terms)

## Data lifecycle

- BriefReady uses browser memory and short-lived server processing. It does not write client messages to a database, local storage, analytics service or application logs.
- Reset clears source, findings, edits, selections and pending work from the browser session. Refresh also clears the session. Reset cannot revoke exports, clipboard contents or data already handled by a provider.
- The request box includes a privacy disclosure and asks users to omit credentials, sensitive identifiers and confidential information they cannot share.

## Controls

- Provider keys stay in server environment variables. Local `.env` files are ignored. Only the provider name and public constraints reach the client.
- The HTTP handler validates content type, JSON body shape, control characters, text and byte limits, method and origin. API responses disable caching. Rate limits use a short-lived counter per client.
- Text is rendered through React text nodes. Markdown export escapes markup from client text. The clipboard and download actions run only after user interaction.
- The provider gets a bounded classification task. The API validates output shape, verifies source spans and constrains what can enter an actionable checklist.
- Production traffic uses HTTPS. Node uses Helmet, and both runtime adapters set explicit security headers. No client data is included in error messages from internal exceptions.

Rate limits apply within a running process or Worker isolate. A larger multi-instance deployment should add coordinated edge rate limits before raising the traffic allowance. Automated browser checks cover selected keyboard and responsive workflows. A full accessibility audit and user study are outstanding.
