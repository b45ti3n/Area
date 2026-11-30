# Mobile Client Technology Spike Report: [Framework / Language Name]

- **Author:** [Your Name]
- **Date:** [YYYY-MM-DD]
- **Time-Box:** 30 Minutes
- **Candidate Stack:** [e.g., Flutter 3.41 + Dart + http]

---

## 1. Spike Objective
Evaluate **[Framework / Language Name]** as a candidate for the AREA mobile client. Specifically, verify:
1. Bootstrapping the app and running it on an Android emulator or device.
2. Calling the application server (`GET /status`) and displaying the response.

---

## 2. Checkpoints & Validation Criteria

### Checkpoint 1: Bootstrap & Run
- **Goal:** Create the project from scratch and run it on an Android emulator or device.
- **Validation Criteria:**
  - [ ] App builds and launches on an emulator/device within 10 minutes.
  - [ ] A code change is reflected on screen quickly (hot reload / fast rebuild).
  - [ ] *Anti-Pattern Check:* Does **not** require excessive manual native configuration.
- **Observed Result:** `[PASS / FAIL]` — *[Setup time, build time, friction encountered.]*

### Checkpoint 2: Call the Server & Display Data
- **Goal:** Fetch `GET /status` from the backend poc and render the JSON fields on screen, with loading and error states.
- **Validation Criteria:**
  - [ ] HTTP request succeeds from the emulator (`http://10.0.2.2:<port>/status`).
  - [ ] JSON response is parsed into a typed model.
  - [ ] Loading and error (server down) states are shown.
  - [ ] *Anti-Pattern Check:* Does **not** require heavy boilerplate for a simple request.
- **Observed Result:** `[PASS / FAIL]` — *[Libraries used, lines of code, friction.]*

---

## 3. Evaluation Metrics

| Criterion | Metric / Observation | Rating (1–5) | Architectural & Developer Experience Notes |
| :--- | :--- | :---: | :--- |
| **Setup & Tooling** | Time to first app on device (`[XX]` mins) | `/5` | |
| **UI Ergonomics** | Ease of building a screen | `/5` | |
| **Networking & Typing** | HTTP + JSON parsing into typed models | `/5` | |
| **Dev Loop** | Hot reload / build speed | `/5` | |
| **Team Velocity** | Language familiarity, ecosystem, docs | `/5` | |

---

## 4. Technical Findings & Trade-Offs
- **Strengths:**
  - *[...]*
- **Risks / Limitations to Mitigate:**
  - *[...]*
- **Trade-Offs:**
  - *[...]*

---

## 5. Conclusion & Recommendation
- **Verdict:** `[Recommended / Viable Alternative / Rejected]`
- **Summary Justification:** *[2–3 sentences.]*
