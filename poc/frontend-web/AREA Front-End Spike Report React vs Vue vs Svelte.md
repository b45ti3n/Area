# AREA Front-End Spike Report: React vs Vue vs Svelte

Nov 30, 2026 · @Eva

## Context

We are choosing **React** for the AREA web client. The team built one proof of concept (POC) each in React, Vue and Svelte before deciding.

AREA lets a user link an **Action** on one service to a **REAction** on another, for example "a pull request is opened on GitHub → post a message on Discord". The web client therefore needs:

- Sign-in and OAuth connection screens for each service
- Forms to choose a trigger, a reaction and their parameters (dropdowns, text fields, toggles)
- A list or visual editor of the user's AREAs, possibly as a node-based flow
- Calls to our REST API to read and save AREAs

Each POC was a Vite project with the same small feature: a dropdown that updates the page when a value is picked.

**Evaluation criteria:** documentation quality, ease of use for the team, ecosystem (component and flow-editor libraries), community and hiring, and a path to a mobile client.

## POC 1: React

**Result: recommended.** React was the easiest of the three for the team to pick up, and it has the strongest documentation and ecosystem for what AREA needs.

**What we built:** a Vite + React project (`npm create vite@latest -- --template react`) with a `ColorPicker` component: a `<select>` whose value is held in `useState` and shown back on the page.

**Findings**

- **Documentation:** [react.dev](https://react.dev/learn) has a quick start that covers about 80% of daily concepts, longer guides (state, interactivity, escape hatches), a full API reference, and editable sandboxes on most examples. Our one beginner mistake (calling `ColorPicker()` instead of rendering `<ColorPicker />`) is covered directly in the docs.
- **Ease of use:** components are plain JavaScript functions returning JSX. No template syntax or compiler-specific rules to learn; `useState` plus `onChange` was enough for the POC.
- **Flow editor for AREAs:** [React Flow](https://reactflow.dev/) (`@xyflow/react`, MIT) is the reference library for node-based editors and workflow builders. Its site reports about 38.6K GitHub stars and 18M+ weekly installs. It fits a "trigger node → reaction node" view of an AREA.
- **Community and hiring:** React is the most used front-end library in the [Stack Overflow Developer Survey 2025](https://survey.stackoverflow.co/2025/technology/) (about 45% of all respondents, vs about 18% for Vue). More users means more answers, tutorials and libraries for OAuth screens, forms and API data fetching (e.g. TanStack Query).
- **Mobile client:** if AREA ships a mobile app, React Native reuses the same language, hooks and state/API logic. UI components still have to be written per platform, but API calls, types and business logic can live in a shared package ([Nx guide](https://nx.dev/blog/share-code-between-react-web-react-native-mobile-with-nx)).

**Downsides**

- React is a library, not a full framework: we must choose a router, a data-fetching library and a UI kit ourselves.
- The [State of JS 2025](https://2025.stateofjs.com/en-US/libraries/front-end-frameworks/) notes React tops the list of front-end pain points, partly because it is the most used. Newer server features (Server Components) get mixed reviews, but a front-end-only SPA does not need them.
- Two-way binding needs a little more code than Vue's `v-model` or Svelte's `bind:value`.

## POC 2: Vue

**Result: viable, not chosen.** Vue was pleasant to write, but its ecosystem and community are smaller than React's, and it gives no advantage specific to AREA.

**What we built:** a Vite + Vue 3 + TypeScript project (`--template vue-ts`) with a `ColorPicker.vue` single-file component using `ref`, `v-model` and `v-for`.

**Findings**

- **Ease of use:** `v-model` made the dropdown binding shorter than in React. The trade-off is a second syntax to learn on top of JavaScript: directives (`v-for`, `:style`, `@click`) inside HTML templates.
- **Documentation:** Vue's official docs are good and well regarded, but there are far fewer third-party tutorials, examples and Q&A answers than for React.
- **Flow editor for AREAs:** [Vue Flow](https://github.com/bcakmakoglu/vue-flow) covers node-based editors for Vue 3. It is maintained mainly by one developer and its README says it is heavily based on React Flow.
- **Community and hiring:** about 18% usage in the [Stack Overflow Developer Survey 2025](https://survey.stackoverflow.co/2025/technology/), versus about 45% for React.
- **Mobile client:** no official native-app equivalent of React Native, so a mobile client would mean a different stack or a webview wrapper.

**Downsides for AREA:** smaller ecosystem for integrations and UI kits, and no shared path to a native mobile app.

## POC 3: Svelte

**Result: not chosen.** Svelte produced the least code, but the POC hit the most setup friction, and the ecosystem is the smallest of the three.

**What we built:** a Vite + Svelte + TypeScript project with a dropdown, first with the `flowbite-svelte` UI kit, then with a plain `<select bind:value>`.

**Findings**

- **Setup friction:** the Flowbite version failed with `Failed to resolve import "flowbite-svelte"` until the package was installed, and it also needed Tailwind configured in `vite.config.ts` and `app.css` before it looked right. The plain Svelte version worked straight away.
- **Ease of use:** `bind:value` and `{#each}` are concise. But Svelte 5 replaced its reactivity model with **runes** (`$state`, `$derived`, `$props`), and many tutorials and libraries online still show the old Svelte 3/4 syntax. The [official migration guide](https://svelte.dev/docs/svelte/v5-migration-guide) describes Svelte 5 as an overhauled syntax and reactivity system. Mixing the two styles is an easy source of bugs for a new team.
- **Flow editor for AREAs:** Svelte Flow exists and is maintained by the same team as React Flow ([xyflow](https://reactflow.dev/)), so this need is covered.
- **Community and hiring:** smallest of the three in usage surveys. Fewer ready-made components and answers when stuck.
- **Mobile client:** no native-app path comparable to React Native.

**Downsides for AREA:** smaller ecosystem, recent breaking syntax change, and more setup time for UI libraries.

## Comparison

React leads on every criterion that matters most for AREA except code brevity.

| Criterion | React | Vue | Svelte |
| --- | --- | --- | --- |
| Documentation | Strong: guided learn path, API reference, live sandboxes, plus the most third-party content | Good official docs, less third-party content | Good official docs, but much online content predates Svelte 5 |
| Ease of use (team POC) | Easiest: plain JS + JSX | Easy, but template directives to learn | Concise, but runes vs legacy syntax confusion |
| Setup friction in POC | None | None | High with Flowbite + Tailwind |
| Flow editor library | React Flow (reference library) | Vue Flow (port of React Flow) | Svelte Flow (same team as React Flow) |
| Usage (Stack Overflow 2025) | \~45% | \~18% | Lowest of the three |
| Path to a mobile app | React Native, shared logic | No official equivalent | No official equivalent |
| Code needed for the dropdown | Most (value + onChange) | Less (`v-model`) | Least (`bind:value`) |

## Decision

**We will build the AREA web client in React** (Vite + TypeScript, front-end only).

**Why:**

1. **Better documentation.** react.dev plus the largest body of tutorials and answers means less time blocked.
2. **Ease of use.** The team found React the simplest to reason about: components are functions, state is `useState`.
3. **Ecosystem fit.** React Flow is the reference library for the trigger → reaction editor, and mature libraries exist for routing, forms, OAuth flows and API calls.
4. **Mobile reuse.** React Native lets a mobile client share API calls, types and logic with the web client.

**Risks and mitigations**

- *Too many library choices* → fix the stack now: React Router, TanStack Query for API calls, one UI kit.
- *Verbose form handling* → use a form library (e.g. React Hook Form) for trigger and reaction parameters.

**Next steps**

- [ ] Create the `web` repo from the Vite `react-ts` template
- [ ] Choose a UI kit and router
- [ ] Prototype one AREA end to end: GitHub PR opened → Discord message
- [ ] Evaluate React Flow for the AREA editor screen

## Sources

- [React docs: Learn](https://react.dev/learn)
- [React Flow](https://reactflow.dev/)
- [Vue Flow on GitHub](https://github.com/bcakmakoglu/vue-flow)
- [Svelte 5 migration guide](https://svelte.dev/docs/svelte/v5-migration-guide)
- [Stack Overflow Developer Survey 2025: Technology](https://survey.stackoverflow.co/2025/technology/)
- [State of JavaScript 2025: Front-end frameworks](https://2025.stateofjs.com/en-US/libraries/front-end-frameworks/)
- [Nx: Share code between React web and React Native](https://nx.dev/blog/share-code-between-react-web-react-native-mobile-with-nx)
