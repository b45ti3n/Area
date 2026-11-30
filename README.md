# AREA

A software suite inspired by IFTTT and Zapier, built as an Epitech project. Users connect third-party services and create workflows that run automatically: when something happens in one service (an **Action**), the application does something in another one (a **REAction**).

The product has three parts:

- an **application server** that implements all the features and exposes an HTTP API,
- a **web client** to use the application from a browser,
- a **mobile client** (Android) to list, enable, disable and monitor workflows.

## Table of contents

1. [How it works](#how-it-works)
2. [Team](#team)
3. [Technology choices](#technology-choices)
4. [Getting started](#getting-started)
5. [Public API](#public-api)
6. [Additional features](#additional-features)
7. [Documentation](#documentation)
8. [Project management](#project-management)
9. [Contributing](#contributing)
10. [Milestones](#milestones)

## How it works

| Concept | Meaning |
|---|---|
| **Service** | A third-party application the user has an account on (offers at least one Action and one REAction) |
| **Action** | An event detected by the product in a service (a message posted, a file added, a deadline coming up) |
| **REAction** | A task the product performs in a service in response to an Action |
| **AREA** | The smallest workflow: one Action connected to one REAction |
| **Workflow** | A chain of nodes: one trigger (the Action), one or several reactions, and an optional condition that sends the execution into one of two branches |
| **Hook** | The part of the server that detects Actions and starts the matching workflow, even when no client is open |

Users can create and confirm an account, authenticate with a username and password or through an external identity provider (OpenID Connect), subscribe to services, and grant the access the application needs to act on their behalf (OAuth 2.0). Workflows are built from the web client. The mobile client consumes and monitors them.

## Team

| Name | Role |
|---|---|
| Anastasia Poirier | Product Owner |
| Bastien Vignocchi | Scrum Master |
| Groupe | Developer |

## Technology choices

Each choice is documented with the options compared, the criteria (including security) and the evidence behind the decision.

| Area | Choice | Document |
|---|---|---|
| Back-end | NodeJS | poc/backend/nodejs/spike_report.md |
| Front-end (web) | React | poc/frontend-web/spike_report.md |
| Front-end (mobile) | TODO | TODO |
| Persistence | PostgreSQL | poc/database/postgreSQL/SPIKE_REPORT.md |

## Getting started

TODO: prerequisites, the Docker Compose command that builds and runs the whole product, the resulting endpoints (server, web client) and where to find the installable Android application.

## Public API

TODO: where the OpenAPI description is served, where to browse it, and the endpoint that describes the available Services, Actions and REActions.

## Additional features

TODO: the features selected from the catalogue, with the owner of each one and where each acceptance criterion can be observed.

## Documentation

| Document | Content | Status |
|---|---|---|
| [Project management](docs/project_management.md) | Method, tools, roles, sprints, conventions | Available |
| Technology selection documents | Comparison and final choice for front-end, back-end and persistence | TODO |
| Architecture decisions | Important decisions, alternatives considered, consequences and later revisions | TODO |
| Workflow model and failure semantics | How workflows run and what happens when they fail | TODO |
| Persistence model | Data structures and security design, including how external identities are linked to local users | TODO |
| `HOWTOCONTRIBUTE.md` | How to add a Service, an Action, a REAction or a workflow node | TODO |
| Accessibility audit report | Method, tools, screens, findings (WCAG AA) | TODO |

## Project management

We work with Scrum in one-week sprints. Planning,Reims
Aller simple versParis Gare de l’Est issues, pull requests and reviews all live on GitHub, in the GitHub Project "Area".

| Topic | Rule |
|---|---|
| Work breakdown | Epic, then Story, then Task |
| Branches | `type/number-component-short-title`, for example `feat/21-web-create-account` |
| Commits | `type: message`, for example `feat: add account creation form` |
| Pull requests | Use the template, write `Closes #number`, one reviewer minimum |
| Main branch | Protected, no direct push |

The full description is in [docs/PROJECT_MANAGEMENT.md](docs/PROJECT_MANAGEMENT.md).

## Contributing

1. Pick an issue from the current sprint and assign it to yourself.
2. Create a branch from the issue, named after the convention above.
3. Commit your work, then open a pull request with `Closes #number`.
4. Ask a teammate to review it, then merge once it is approved.

Adding Services, Actions, REActions and workflow nodes is explained in `HOWTOCONTRIBUTE.md` (TODO).

## Milestones

| Milestone | Due | Goal |
|---|---|---|
| Plan | 1 week after the start | Technology selection, additional features, architecture questions, task breakdown, method and tools |
| MVP | 4 weeks after the start | End-to-end product that can be deployed, with a workflow containing a trigger, at least two reactions and one condition |
| Final | 17 january | Complete product, documentation, post-mortem, presentation and defense |