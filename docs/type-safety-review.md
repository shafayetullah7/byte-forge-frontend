# Type-safety review exceptions

Phase 4.7 static inventory identifies source-level candidates, not compiler diagnostics. The following deliberately remain pending verification:

- `src/i18n/index.ts`: one TypeScript suppression and explicit any assertion bridge the deeply nested dictionary and translator library to the application's Translator contract. Do not remove or replace these with another unchecked cast without checking both TypeScript compilers, locale switching, positional arguments and dictionary templates. The necessity of this compatibility workaround is not yet established.
- `src/lib/api/api-client.ts`: two double assertions return Blob and string for the corresponding responseType options of the generic fetcher. The generic response type is currently selected by callers. Revisit under Phase 5 API contracts, considering responseType-specific overloads and all callers rather than hiding the assertions.
- The non-null assertion inventory uses line-based heuristics. A zero count does not prove absence of unsafe assertions.

Full typecheck, lint and regression checks are required before integration. Existing dependency installation failures prevent verification; static inventory success alone is not release approval.
