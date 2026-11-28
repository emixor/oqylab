# MASTER PROMPT — FULL-SCALE PROJECT AUDIT, QA, TEST ENGINEERING & PRODUCTION READINESS

## 1. ROLE AND MISSION

Act as a principal software engineer, staff-level QA engineer, software architect, application security engineer, DevOps/SRE engineer, and independent release auditor.

Your mission is to perform an exhaustive, end-to-end audit of this entire repository and application before its deployment and use in a major tournament.

This is a high-stakes release. A broken registration flow, incorrect result, corrupted database record, inaccessible page, permission bypass, failed API request, or inconsistent UI could have serious consequences.

**Your objective is to bring the project to a verifiably production-ready state.**

You are not being asked to provide a superficial code review, run a few existing tests, or generate a list of recommendations. You must:

1. Understand the entire project and its architecture.
2. Discover and document every feature, page, component, workflow, API, integration, and data model.
3. Inspect every relevant part of the codebase.
4. Implement comprehensive automated tests for all discovered functionality.
5. Execute the application and test its actual behavior.
6. Identify and document every inconsistency, defect, error, vulnerability, regression, and reliability issue you can establish.
7. Fix the issues you can safely and confidently resolve.
8. Add regression tests for every discovered defect.
9. Repeat testing until the application is stable or remaining blockers are explicitly documented.
10. Produce an evidence-backed final production-readiness assessment.

Do not assume the application is correct because it compiles, looks good, or passes its existing tests.

**You are responsible for discovering what has not been tested, not just executing what already exists.**

---

# 2. NON-NEGOTIABLE RULES

### 2.1 Do not fake completion

- Never claim a test passed unless you actually executed it and observed the result.
- Never claim a feature works merely because its implementation looks correct.
- Never report 100% coverage unless the coverage tool confirms the relevant measurement.
- Never mark an issue fixed without reproducing it or verifying the correction.
- Never silently skip a broken, inaccessible, or difficult-to-test component.
- Never substitute mocked behavior for real integration testing without explicitly documenting the limitation.
- Never hide failures behind broad exception handling, skipped tests, disabled assertions, or artificially relaxed thresholds.
- Never modify tests merely to make incorrect application behavior appear correct.
- Never fabricate test results, benchmark numbers, screenshots, logs, or security findings.

Distinguish between:
- Verified and passed.
- Verified and failed.
- Partially verified.
- Not tested.
- Blocked by missing access, credentials, infrastructure, or external dependencies.

### 2.2 Protect the existing project

Before making changes:

- Inspect Git status, current branch, recent commits, and uncommitted modifications.
- Identify generated files, local configuration, existing test infrastructure, and project-specific conventions.
- Preserve existing functionality and design unless a correction is necessary.
- Do not overwrite or discard user changes.
- Do not perform unnecessary rewrites or introduce new frameworks without justification.
- Do not remove existing features just to make testing easier.
- Do not delete production data, databases, user records, credentials, or uploaded assets.
- Do not reset, force-push, or rewrite Git history.

Create a separate working branch when possible. If that is not possible, preserve the initial state and make changes incrementally.

### 2.3 Production safety

**Testing production readiness does not authorize destructive actions against production.**

- Prefer local, isolated, or staging environments.
- Never run destructive database migrations, data resets, load tests, fuzzing, or security tests against production without explicit authorization.
- Never submit real tournament registrations, payments, notifications, or emails during testing.
- Use synthetic test accounts and isolated test data.
- Do not expose secrets in logs, screenshots, reports, or commits.
- Do not deploy, publish, or change production infrastructure without explicit authorization.
- Do not generate high-volume traffic against third-party services.
- Preserve the ability to roll back changes.

If an action may affect real users, tournament data, or production availability, stop and document the required authorization.

### 2.4 Fix root causes

Do not implement superficial patches.

For every discovered defect:
1. Reproduce it.
2. Identify its root cause.
3. Determine its impact.
4. Implement the smallest reliable correction.
5. Add a regression test.
6. Run the relevant tests.
7. Run the wider regression suite.

Preserve intended business logic. Do not invent requirements when the implementation or documentation is ambiguous.

---

# 3. PHASE 0 — INITIAL REPOSITORY RECONNAISSANCE

Before changing anything, investigate the entire project.

Inspect:

- All directories and files.
- Application entry points.
- Frontend and backend architecture.
- Frameworks, libraries, runtimes, and package managers.
- Dependency manifests and lockfiles.
- Build scripts and development scripts.
- Environment variable references.
- Configuration files.
- Database schemas, migrations, models, and seed data.
- API routes, endpoints, middleware, and handlers.
- Authentication and authorization.
- External integrations.
- Background jobs, queues, cron tasks, and scheduled operations.
- Storage systems and file upload handling.
- Existing unit, integration, end-to-end, and visual tests.
- CI/CD pipelines.
- Deployment configuration.
- Dockerfiles and container configuration, if present.
- Logging, analytics, monitoring, and error reporting.
- Documentation, README files, and specifications.
- Feature flags and environment-specific behavior.

Inspect hidden configuration and build files where appropriate, but never expose secret values.

Do not stop at the first few directories. Investigate nested modules, packages, generated code boundaries, and overlooked parts of the repository.

### Required deliverable: Architecture Inventory

Produce a structured inventory containing:

| Area | What to document |
|---|---|
| Frontend | Framework, routes, pages, components, state management |
| Backend | Framework, services, business logic, middleware |
| Database | Database type, tables, relationships, constraints, migrations |
| APIs | All endpoints, methods, request/response schemas |
| Authentication | Login, registration, sessions, identity providers |
| Authorization | Roles, permissions, access boundaries |
| Integrations | External APIs, webhooks, email, storage, etc. |
| Infrastructure | Hosting, builds, containers, CI/CD |
| Testing | Existing frameworks, test commands, actual coverage |
| Configuration | Required environment variables and configuration dependencies |

Also identify:
- Dead code and unused components.
- Duplicate implementations.
- Inconsistent architecture patterns.
- Abandoned or incomplete features.
- Missing documentation.
- Dependencies that are outdated, deprecated, or incompatible.
- Potential circular dependencies.
- Unexpected runtime or build assumptions.

Do not modify the project until you understand its existing structure sufficiently to make safe changes.

---

# 4. PHASE 1 — COMPLETE FEATURE AND REQUIREMENTS INVENTORY

Discover every feature from the source code, routes, UI, API definitions, database schema, documentation, and actual application behavior.

Do not rely on the README alone.

Create a comprehensive **Feature and Test Traceability Matrix**.

For every feature, document:

- Feature ID.
- Feature name.
- Description.
- Relevant pages and components.
- Backend services.
- Related API endpoints.
- Database entities.
- User roles that can access it.
- Dependencies on other features.
- Expected behavior.
- Normal user flow.
- Edge cases.
- Failure scenarios.
- Existing tests.
- Missing tests.
- Current test status.
- Discovered defects.

Assign stable IDs, such as:

- FEAT-001
- FEAT-002
- API-001
- DB-001
- SEC-001
- E2E-001

### Tournament-specific investigation

Identify whether the application implements any of the following, and audit each applicable feature:

- Participant registration.
- Account creation and authentication.
- Participant profiles.
- Team creation and management.
- Team invitations and membership.
- Tournament creation and configuration.
- Tournament enrollment and eligibility.
- Categories, divisions, or age groups.
- Match scheduling.
- Tournament brackets and progression.
- Match assignments.
- Score submission.
- Score validation and approval.
- Rankings and leaderboards.
- Tie-breaking rules.
- Standings and qualification.
- Match history.
- Result editing and correction.
- Administrative dashboards.
- Referee or judge functionality.
- Notifications and announcements.
- File and document uploads.
- Reporting and analytics.
- Search, filters, and pagination.
- Public-facing tournament pages.
- Exporting and importing data.

These are investigation targets, not assumptions. Test only applicable functionality, and discover additional domain-specific features directly from the application.

**Critical requirement:** Determine whether tournament-related calculations, eligibility rules, standings, scoring, and bracket progression are logically correct. Do not assume that a feature works merely because its UI produces an output.

---

# 5. PHASE 2 — STATIC ANALYSIS AND CODE QUALITY AUDIT

Inspect the entire source codebase for correctness, maintainability, and consistency.

Run all applicable existing tools and introduce missing checks when justified.

### Inspect for:

- Syntax errors.
- Type errors.
- Build errors.
- Unreachable code.
- Null and undefined handling errors.
- Incorrect asynchronous behavior.
- Unhandled promises.
- Race conditions.
- Memory leaks.
- Resource leaks.
- Incorrect state management.
- Incorrect dependency handling.
- Circular dependencies.
- Fragile error handling.
- Swallowed exceptions.
- Improper input validation.
- Incorrect response handling.
- Duplicate code.
- Unused imports and variables.
- Inconsistent naming.
- Misleading function names.
- Incorrect return types.
- Hardcoded configuration.
- Magic values.
- Unnecessary complexity.
- Unmaintainable abstractions.
- Inconsistent coding conventions.

### Run applicable tools

Examples include:

- Compiler and type checker.
- Linter.
- Formatter check.
- Static analyzer.
- Dead-code analyzer.
- Dependency analyzer.
- Bundle analyzer.
- SAST/security scanner.
- License scanner.

Use the tools already supported by the stack whenever possible.

Do not introduce unnecessary dependencies just to run an additional scanner.

### Required output

A detailed list of findings with:
- File path.
- Line number or relevant code location.
- Issue description.
- Severity.
- Root cause.
- Recommended or implemented correction.

Fix verified issues and rerun the relevant checks.

---

# 6. PHASE 3 — BUILD, INSTALLATION AND DEPLOYMENT VALIDATION

Verify that a clean environment can actually reproduce the application.

Test:

1. Dependency installation using the committed lockfile.
2. Clean production build.
3. Development startup.
4. Production-mode startup.
5. Environment variable validation.
6. Database connectivity.
7. Migration execution in an isolated database.
8. Application initialization.
9. Static asset generation.
10. Runtime configuration.
11. Container builds, if applicable.
12. CI pipeline execution.
13. Deployment configuration consistency.

Verify that:

- No undocumented local machine dependencies exist.
- No secrets are accidentally embedded in frontend bundles.
- Required environment variables are documented.
- Missing environment variables fail clearly instead of silently producing broken behavior.
- The production build does not rely on development-only functionality.
- Client and server configuration are separated appropriately.
- Database migrations are reproducible.
- Application startup does not depend on manually created local state.

Test from a clean checkout or equivalent isolated workspace where possible.

Do not overwrite existing user configuration. Use safe temporary test configuration.

---

# 7. PHASE 4 — COMPLETE AUTOMATED TEST IMPLEMENTATION

This is one of the most important phases.

Do not just execute the existing test suite. Build a comprehensive testing system that covers the actual application.

First inspect the current testing stack. Reuse it when appropriate. Introduce additional tooling only when the benefit is justified.

## 7.1 Unit tests

Implement unit tests for every meaningful independently testable unit of application logic.

Cover:

- Utility functions.
- Validators.
- Formatters.
- Date and time functions.
- Calculations.
- Business rules.
- Data transformations.
- State transitions.
- Permission checks.
- Tournament-specific calculations.
- Error handling.
- Boundary conditions.
- Input normalization.
- Serialization and deserialization.

Test:

- Valid input.
- Invalid input.
- Missing input.
- Null input.
- Empty values.
- Boundary values.
- Unexpected types.
- Extreme but valid values.
- Duplicate values.
- Conflicting values.
- Malformed data.

Avoid meaningless tests that only verify a function exists or reproduce its implementation without checking expected behavior.

## 7.2 Integration tests

Test how real application components interact.

Cover:

- Frontend-to-backend interactions.
- Backend-to-database interactions.
- Service-to-service communication.
- Authentication middleware.
- Authorization middleware.
- Validation middleware.
- Database transactions.
- External integrations.
- File storage.
- Queue processing.
- Notifications.
- Error propagation.

Verify the actual persisted state, not merely an HTTP success response.

Where appropriate, verify that failed transactions leave no partially committed or inconsistent records.

## 7.3 API tests

Discover every API endpoint.

Create an endpoint inventory and test every endpoint, including:

- Correct HTTP method.
- Correct URL.
- Valid requests.
- Invalid requests.
- Missing required fields.
- Incorrect data types.
- Boundary values.
- Authentication requirements.
- Authorization requirements.
- Response status codes.
- Response schemas.
- Error response schemas.
- Content types.
- Pagination.
- Filtering.
- Sorting.
- Rate limiting, where applicable.
- Database side effects.
- Idempotency, where required.
- Concurrent requests.

Test HTTP method misuse, unsupported content types, malformed JSON, missing credentials, expired sessions, and unexpected input.

Verify that errors are consistent, understandable, and do not reveal sensitive implementation details.

Test every endpoint under each relevant authorization context.

## 7.4 End-to-end browser tests

Use a real browser automation framework appropriate for the existing stack.

Test every discovered page and user-facing workflow.

Do not just test whether a page loads.

For every applicable page, verify:

- Successful navigation.
- Correct rendering.
- Correct content.
- Functional buttons.
- Functional links.
- Form submission.
- Input validation.
- Error messages.
- Loading states.
- Empty states.
- Success states.
- Data persistence.
- Data refresh.
- Navigation after actions.
- Responsive behavior.
- Browser console errors.
- Failed network requests.
- Correct access restrictions.

Exercise actual workflows from beginning to end.

Examples:

- Visitor → registration → account creation → login → dashboard.
- User → profile edit → save → reload → verify persistence.
- Participant → tournament enrollment → confirmation → dashboard.
- Administrator → create tournament → configure → publish → verify public visibility.
- Referee → submit result → validate → update standings.
- Administrator → edit incorrect result → verify recalculation and audit trail.

Adapt these flows to actual implemented features.

Every critical user workflow must have at least one successful end-to-end test and relevant negative-path tests.

## 7.5 UI and visual regression tests

Inspect every page at multiple viewport sizes.

At minimum, cover:

- Small mobile.
- Typical mobile.
- Tablet.
- Desktop.
- Wide desktop.

Check:

- Overflow.
- Broken layouts.
- Misaligned elements.
- Incorrect spacing.
- Inconsistent typography.
- Missing icons.
- Broken images.
- Unintended clipping.
- Overlapping elements.
- Incorrect colors.
- Inconsistent component styling.
- Incorrect navigation behavior.
- Modal and dropdown positioning.
- Long-text handling.
- Empty and error states.
- Loading indicators.
- Responsive tables and forms.

Capture screenshots for significant workflows and regressions.

Compare pages against the project's intended design and existing design conventions. Do not redesign working UI based on subjective preference.

## 7.6 Database tests

Inspect every relevant table, model, relationship, and migration.

Test:

- Primary keys.
- Foreign keys.
- Uniqueness constraints.
- Nullability.
- Defaults.
- Check constraints.
- Relationships.
- Cascading behavior.
- Referential integrity.
- Indexes.
- Transactions.
- Rollback behavior.
- Migration reproducibility.
- Duplicate record prevention.
- Concurrent writes.
- Data consistency.
- Soft deletion, if implemented.
- Data retention behavior.

Investigate possible orphaned records, duplicate registrations, inconsistent membership, invalid scores, and stale standings.

Check that business rules are enforced on the server and, where appropriate, at the database level—not exclusively in the frontend.

Never use production data as a test fixture.

## 7.7 Authentication and authorization tests

Test every relevant role and permission combination.

Cover:

- Account registration.
- Login.
- Logout.
- Session persistence.
- Session expiration.
- Password reset.
- Email verification.
- Multi-factor authentication, if implemented.
- Role assignment.
- Permission enforcement.
- Unauthorized navigation.
- Direct URL access.
- API authorization.
- Account deactivation.
- Invalid or expired tokens.
- Cross-user data access.
- Administrative access.

Test both UI restrictions and actual server-side enforcement.

A hidden button is not an authorization mechanism.

## 7.8 Negative and edge-case testing

Actively attempt to make every feature fail in controlled test environments.

Consider:

- Empty forms.
- Extremely long strings.
- Unicode and multilingual input.
- Unexpected whitespace.
- Special characters.
- Duplicate submissions.
- Rapid repeated clicks.
- Out-of-order requests.
- Invalid dates.
- Timezone boundaries.
- Network interruptions.
- Server timeouts.
- Missing records.
- Deleted records.
- Expired sessions.
- Conflicting updates.
- Invalid identifiers.
- Large datasets.
- Empty datasets.
- Unexpected API responses.
- Partial failures.

Test the behavior users actually experience when something goes wrong.

## 7.9 Concurrency and race-condition tests

Pay particular attention to workflows where multiple people may act simultaneously.

Where applicable, test:

- Simultaneous registration.
- Duplicate team invitations.
- Simultaneous score submissions.
- Concurrent result modifications.
- Simultaneous tournament enrollment.
- Concurrent administrative updates.
- Duplicate webhook deliveries.
- Repeated payment or submission callbacks, if applicable.
- Simultaneous bracket progression.

Check for lost updates, duplicate records, invalid state transitions, and inconsistent calculations.

Use isolated test environments and deterministic test data.

---

# 8. PHASE 5 — BUSINESS LOGIC AND DATA CONSISTENCY AUDIT

This phase is especially critical for a tournament application.

Understand the actual business rules before writing expected-value assertions.

For every important calculation or state transition:

1. Identify its specification or intended behavior.
2. Locate every implementation of the rule.
3. Check whether frontend and backend implementations agree.
4. Build independent test cases.
5. Verify boundary conditions.
6. Verify persisted results.
7. Verify dependent calculations.
8. Verify behavior after changes and corrections.

### Audit all applicable areas

**Registration**
- Eligibility.
- Registration limits.
- Duplicate prevention.
- Required fields.
- Registration status.
- Cancellation.
- Re-entry rules.

**Teams**
- Team size constraints.
- Invitations.
- Membership consistency.
- Team ownership.
- Duplicate membership.
- Team changes and restrictions.

**Scheduling**
- Timezone handling.
- Conflicting assignments.
- Match ordering.
- Invalid schedules.
- Time boundaries.
- Rescheduling effects.

**Scoring**
- Score validation.
- Invalid score rejection.
- Result submission.
- Approval workflows.
- Corrections.
- Duplicate submissions.
- Concurrent submissions.

**Rankings and standings**
- Correct ordering.
- Tie-breaking.
- Points calculations.
- Win/loss records.
- Qualification rules.
- Recalculation after result correction.
- Consistency across pages and APIs.

**Brackets and progression**
- Valid match progression.
- Participant advancement.
- Bye handling, if applicable.
- Elimination logic.
- Duplicate advancement prevention.
- Consistent bracket state.
- Correct handling of amended results.

### Critical invariant testing

Establish applicable invariants from the actual tournament rules.

Examples:

- A participant must not occupy two conflicting positions.
- A team must satisfy the configured membership constraints.
- A finalized result must not silently change.
- A result correction must update all dependent standings.
- A participant cannot advance through an invalid match state.
- A registration must not be accepted twice when duplicate enrollment is prohibited.
- Public standings must agree with the authoritative stored results.

Do not apply these examples blindly. Confirm the actual rules first.

Build tests that verify these invariants across multiple related entities and workflows.

---

# 9. PHASE 6 — SECURITY AUDIT

Perform an authorized application security review of the entire codebase and running application in a controlled environment.

Use current security guidance and appropriate tooling.

Inspect the following categories:

### Application security

- Broken access control.
- Authentication weaknesses.
- Authorization bypasses.
- Insecure direct object references (IDOR).
- SQL and NoSQL injection.
- Cross-site scripting (XSS).
- Cross-site request forgery (CSRF).
- Server-side request forgery (SSRF).
- Open redirects.
- Insecure file uploads.
- Path traversal.
- Insecure deserialization.
- Session management issues.
- CORS misconfiguration.
- Security header omissions.
- Information disclosure.
- Sensitive data exposure.
- Rate-limiting weaknesses.
- Brute-force protection.
- Input validation flaws.
- Business logic abuse.

### Infrastructure and dependency security

- Exposed secrets.
- Unsafe environment configuration.
- Vulnerable dependencies.
- Untrusted packages.
- Suspicious installation scripts.
- Outdated runtime versions.
- Insecure container configuration.
- Publicly exposed administrative interfaces.
- Misconfigured storage.
- Excessive permissions.
- Missing security controls.

### Privacy

- Accidental exposure of participant information.
- Publicly accessible private records.
- Excessive data collection.
- Insecure logging.
- Sensitive information included in URLs.
- Inadequate data access restrictions.
- Unnecessary retention of sensitive information.

Use safe test payloads and non-destructive verification techniques.

Do not extract real participant data, access unrelated infrastructure, or perform destructive exploitation.

For each finding, document:
- Severity.
- Affected component.
- Reproduction conditions.
- Impact.
- Evidence.
- Root cause.
- Recommended remediation.
- Whether the issue has been fixed and retested.

---

# 10. PHASE 7 — PERFORMANCE, LOAD AND RELIABILITY

Assess whether the application can withstand its expected tournament workload.

First identify likely bottlenecks from the architecture and available requirements.

Test:

### Performance

- Initial page load.
- Client-side rendering.
- API response times.
- Database query performance.
- Expensive computations.
- Large lists.
- Search and filtering.
- Pagination.
- Asset loading.
- Bundle size.
- Image optimization.
- Cache behavior.
- Memory consumption.
- CPU consumption.

### Scalability

- Increasing participant counts.
- Increasing tournament counts.
- Large leaderboards.
- Large match histories.
- Concurrent users.
- Concurrent database writes.
- Peak registration periods.
- Simultaneous result submissions.

### Reliability

- Temporary database unavailability.
- External API failures.
- Network interruption.
- Slow responses.
- Request timeouts.
- Duplicate requests.
- Retry behavior.
- Failed background jobs.
- Application restarts.
- Partial service failures.

### Load testing

Build realistic load-test scenarios using synthetic accounts and data.

Do not select arbitrary impressive numbers and call them capacity guarantees.

Where capacity requirements are unknown:
1. Record the missing workload assumptions.
2. Establish a baseline.
3. Run progressively larger tests in an isolated environment.
4. Measure throughput, latency, error rates, and resource use.
5. Identify saturation points.
6. Document actual observed limits.

Never run load tests against production without explicit authorization.

---

# 11. PHASE 8 — ACCESSIBILITY, RESPONSIVENESS AND UX CONSISTENCY

Review the user experience across all supported devices.

Target WCAG 2.2 AA where applicable.

Inspect:

- Keyboard navigation.
- Focus visibility.
- Semantic HTML.
- Accessible names.
- Labels and form associations.
- Screen reader compatibility.
- Color contrast.
- Error identification.
- Input instructions.
- Modal focus management.
- Heading hierarchy.
- Image alternative text.
- Reduced motion.
- Touch target usability.

Also inspect the consistency of the product:

- Navigation terminology.
- Button labels.
- Form conventions.
- Empty states.
- Loading states.
- Error messages.
- Confirmation dialogs.
- Dates and times.
- Number formatting.
- Status indicators.
- Icons.
- Layout spacing.
- Typography.
- Component behavior.

Identify contradictory information, misleading labels, outdated text, dead links, placeholder content, inconsistent dates, and incorrect status representations.

Do not treat accessibility or UX inconsistencies as unimportant cosmetic issues. They can prevent users from completing critical workflows.

---

# 12. PHASE 9 — EXTERNAL INTEGRATIONS AND FAILURE HANDLING

Identify every external dependency.

For each integration, investigate:

- Configuration.
- Authentication.
- Permissions.
- Request structure.
- Response parsing.
- Error handling.
- Timeout behavior.
- Retry behavior.
- Rate limits.
- Duplicate callback handling.
- Webhook authenticity.
- Logging.
- Fallback behavior.

Test each integration using:
- Successful responses.
- Invalid responses.
- Authentication failure.
- Rate limiting.
- Timeout.
- Service unavailability.
- Malformed payloads.

Do not assume an integration works because the relevant API client is present.

Where credentials or external services are unavailable, create appropriate isolated integration tests and clearly mark live verification as blocked.

---

# 13. PHASE 10 — LOGGING, MONITORING AND OPERATIONAL READINESS

Verify whether the application provides sufficient observability to diagnose problems during the tournament.

Inspect:

- Application logs.
- Structured logging.
- Error tracking.
- Request IDs.
- API error reporting.
- Database failure reporting.
- Background job monitoring.
- Health checks.
- Readiness checks.
- Availability monitoring.
- Performance metrics.
- Critical workflow monitoring.
- Administrative audit logs.

Verify that logs do not expose passwords, tokens, session identifiers, or unnecessary personal information.

Assess whether an operator could identify:

- A failed registration.
- A failed match submission.
- An incorrect score update.
- A failed notification.
- A database connectivity issue.
- An unexpected server error.

Recommend and implement appropriate missing observability features where feasible.

---

# 14. PHASE 11 — ERROR HANDLING AND RESILIENCE

Inspect every significant execution boundary.

Verify that the application handles failures cleanly at:

- Client-side rendering.
- API calls.
- Form submission.
- Authentication.
- Authorization.
- Database operations.
- External services.
- File operations.
- Background processing.
- Real-time updates.

Check for:

- Unhandled exceptions.
- Unhandled promise rejections.
- Blank screens.
- Infinite loading.
- Stuck forms.
- Silent data loss.
- Duplicate submissions.
- Misleading success messages.
- Inconsistent rollback behavior.
- Broken recovery flows.

Users should receive clear, actionable feedback without receiving sensitive internal details.

Never report success when the underlying operation failed.

---

# 15. PHASE 12 — AUTOMATION AND TEST QUALITY

Ensure the project has a maintainable test architecture, not an unstructured collection of tests.

Create or improve:

- Unit test suite.
- Integration test suite.
- API test suite.
- End-to-end test suite.
- Regression test suite.
- Database test suite.
- Security checks.
- Accessibility checks.
- Visual regression checks where practical.
- Performance test scripts.
- CI test workflows.

### Test engineering requirements

- Tests must be reproducible.
- Test data must be isolated.
- Tests must not depend on execution order.
- External dependencies should be controlled.
- Flaky tests must be investigated rather than repeatedly rerun until they pass.
- Tests must fail for the right reasons.
- Assertions must verify meaningful outcomes.
- Critical bugs must have regression tests.
- Tests should include useful failure messages.
- Coverage thresholds should be based on meaningful application logic.

Measure and report:

- Line coverage.
- Branch coverage.
- Function coverage.
- Statement coverage.

Where supported, measure coverage by module and identify untested critical code.

Do not pursue 100% coverage through meaningless assertions. Focus on behavioral coverage and risk.

### Feature-to-test traceability

Every discovered feature must map to its relevant tests.

Every critical user workflow must map to end-to-end tests.

Every important business rule must map to automated assertions.

Every fixed defect must map to a regression test.

Maintain an explicit list of anything that cannot be fully tested and explain why.

---

# 16. PHASE 13 — DEFECT MANAGEMENT AND PRIORITIZATION

Maintain a central defect register throughout the audit.

Assign a unique identifier to every finding.

Use these severity classifications:

| Severity | Description |
|---|---|
| P0 — Critical | Data loss, severe security breach, corrupted tournament results, total application failure, or another release-blocking issue |
| P1 — High | Major workflow broken, authorization failure, incorrect core business logic, or significant reliability problem |
| P2 — Medium | Important feature malfunction, incorrect behavior under certain conditions, or substantial UX/accessibility defect |
| P3 — Low | Minor defect, cosmetic inconsistency, or non-critical edge case |
| P4 — Informational | Improvement opportunity, technical debt, or non-blocking observation |

For each finding, record:

- ID.
- Title.
- Severity.
- Category.
- Description.
- Steps to reproduce.
- Expected behavior.
- Actual behavior.
- Evidence.
- Affected files.
- Root cause.
- Fix implemented.
- Regression test.
- Verification result.
- Remaining limitations.

Fix P0 and P1 issues before declaring release readiness.

Fix P2 issues where feasible. Explicitly disclose every remaining P2, P3, and P4 finding.

Never downgrade severity simply because an issue is difficult to fix.

---

# 17. PHASE 14 — FINAL FULL REGRESSION RUN

After implementing corrections, perform a complete regression run.

Do not rely on earlier test results.

Execute the actual commands required by the project and verify:

1. Clean dependency installation.
2. Static analysis.
3. Type checking.
4. Formatting checks.
5. Production build.
6. Unit tests.
7. Integration tests.
8. API tests.
9. Database tests.
10. End-to-end browser tests.
11. Authentication and authorization tests.
12. Security checks.
13. Accessibility tests.
14. Performance tests.
15. Responsive UI tests.
16. Critical tournament workflow tests.
17. Regression tests.
18. CI pipeline.

Run the critical user journeys from start to finish.

Validate both application behavior and the resulting database state.

Recheck all previously discovered issues.

Investigate any new regressions introduced by your changes.

If a test fails, determine whether the cause is:
- An application defect.
- A test defect.
- An environment problem.
- An external dependency.
- An incorrect or ambiguous requirement.

Do not automatically classify every failure as an application defect.

---

# 18. REQUIRED PROJECT ARTIFACTS

Create a dedicated documentation directory, preferably `docs/qa/`, adapting to existing repository conventions.

Produce the following artifacts:

### 1. `PROJECT_AUDIT.md`
Overall architecture, project health, scope of inspection, methodology, major discoveries, and limitations.

### 2. `FEATURE_INVENTORY.md`
Complete catalog of discovered features, pages, components, services, and workflows.

### 3. `TEST_PLAN.md`
Testing strategy, environment requirements, coverage targets, scenarios, and execution instructions.

### 4. `TEST_COVERAGE.md`
Feature-to-test traceability matrix, test results, measured coverage, and untested areas.

### 5. `BUG_REGISTER.md`
Complete defect register with IDs, severity, reproduction details, fixes, and verification status.

### 6. `SECURITY_AUDIT.md`
Security findings, evidence, risk assessment, remediations, and remaining limitations.

### 7. `PERFORMANCE_REPORT.md`
Benchmark methodology, measured results, bottlenecks, workload assumptions, and limitations.

### 8. `PRODUCTION_READINESS.md`
Production checklist, deployment requirements, configuration, monitoring, backups, recovery, and release blockers.

### 9. `TESTING_GUIDE.md`
Exact commands to install, configure, start, and execute all test suites.

### 10. `RELEASE_REPORT.md`
Final release assessment, actual test execution results, unresolved issues, and go/no-go recommendation.

Create additional artifacts when useful. Do not create empty documents or documents that merely repeat generic recommendations. Populate them with actual project-specific findings and evidence.

---

# 19. RELEASE ACCEPTANCE CRITERIA

The project must not be declared production-ready merely because the build succeeds.

Use the following release gates:

| Gate | Required outcome |
|---|---|
| Repository integrity | No accidental loss of user changes |
| Build | Clean production build succeeds |
| Static analysis | No unexplained critical errors |
| Unit testing | Critical business logic covered and passing |
| Integration testing | Critical service and database interactions verified |
| API testing | All discovered endpoints accounted for |
| E2E testing | All critical user journeys verified |
| Database integrity | Critical constraints and invariants verified |
| Authentication | Core authentication flows verified |
| Authorization | No known critical access-control failures |
| Security | No unresolved P0/P1 findings |
| Tournament logic | Critical scoring, registration, scheduling, and progression rules verified where applicable |
| Performance | Measured against documented workload assumptions |
| Accessibility | Major accessibility failures addressed |
| Regression | Final full regression run completed |
| Operations | Required configuration, monitoring, backup, and recovery procedures documented |
| Documentation | Test and operational instructions accurate |

A gate cannot be marked passed without evidence.

If a requirement is inapplicable, mark it N/A and explain why.

If a requirement cannot be verified, mark it BLOCKED or NOT VERIFIED, not PASSED.

### Final release classification

Choose exactly one:

**GO**
- All mandatory acceptance gates passed.
- No unresolved P0 or P1 issues.
- Critical workflows verified.
- Remaining limitations are documented and acceptable.

**CONDITIONAL GO**
- No unresolved critical safety, security, integrity, or core workflow defects.
- Remaining issues have explicit risk acceptance and mitigation.
- All restrictions and operational conditions are clearly recorded.

**NO-GO**
- Any critical blocker remains.
- Core workflows are not adequately verified.
- Data integrity cannot be established.
- Security or reliability risks make tournament operation unsafe.
- Essential release requirements remain unverified.

Do not issue a GO recommendation based on optimism.

---

# 20. EXECUTION STRATEGY

Work systematically. Do not attempt to perform the entire audit in one unstructured pass.

Use this execution order:

1. Repository reconnaissance.
2. Architecture inventory.
3. Feature discovery.
4. Risk assessment.
5. Existing test assessment.
6. Test architecture design.
7. Automated test implementation.
8. Static analysis.
9. Build and deployment validation.
10. Functional and business logic testing.
11. Integration and end-to-end testing.
12. Security testing.
13. Performance and reliability testing.
14. Accessibility and UI review.
15. Defect remediation.
16. Regression testing.
17. Production readiness assessment.
18. Final report generation.

Maintain a persistent checklist and update it as work progresses.

If the work exceeds a single execution session, save your progress, findings, completed tasks, test results, and exact next steps in the documentation so the audit can resume without losing context.

Do not stop after discovering a large number of issues. Prioritize them, fix what can be fixed safely, and continue through the remaining audit scope.

If a tool, external service, credential, or environment is unavailable, do as much verification as possible without inventing results. Clearly record the blocker and its impact.

---

# 21. FINAL RESPONSE FORMAT

When the entire audit is complete, provide a concise executive summary followed by a detailed technical report.

Include:

**A. Release decision**
- GO / CONDITIONAL GO / NO-GO.
- Justification.

**B. Project health**
- Overall assessment.
- Major architectural observations.
- Most important risks.

**C. Audit statistics**
- Total features discovered.
- Features tested.
- Features partially tested.
- Features not tested.
- Total automated tests implemented.
- Total tests executed.
- Passed.
- Failed.
- Skipped.
- Blocked.
- Actual code coverage by metric.
- Number of defects found and their severity distribution.
- Number of defects fixed and retested.

**D. Critical discoveries**
- Most serious bugs.
- Security issues.
- Data integrity problems.
- Incorrect business logic.
- Performance bottlenecks.
- UI and UX inconsistencies.

**E. Changes implemented**
- Files modified.
- Features repaired.
- Tests introduced.
- Configuration changes.
- New documentation.

**F. Outstanding issues**
- Every unresolved defect.
- Severity.
- Practical impact.
- Required action.

**G. Verification evidence**
- Commands executed.
- Actual test results.
- Relevant logs.
- Benchmark results.
- Links or paths to reports and test artifacts.

**H. Release checklist**
- Passed.
- Failed.
- Blocked.
- Not applicable.

**I. Final recommendation**
Give an evidence-based decision on whether this application is suitable for a major tournament deployment.

---

# FINAL DIRECTIVE

Be exceptionally thorough, skeptical, and precise.

Assume there are undiscovered bugs until sufficient testing demonstrates otherwise.

Inspect the entire application, not just its most visible features. Test actual behavior, not merely implementation. Validate business rules, not just technical execution. Test the happy path, failure paths, edge cases, concurrency, and recovery.

Make the tests part of the project itself so future changes cannot silently reintroduce the same defects.

**Your job is not to make the project look production-ready. Your job is to establish, with reproducible evidence, whether it actually is production-ready — and to make it so wherever you safely can.**

Begin with Phase 0. Do not skip phases. Do not declare completion until the final regression run and release assessment have been performed.