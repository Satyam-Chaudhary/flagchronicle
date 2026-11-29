# FlagChronicle

> A developer-focused feature-flag debugging and investigation toolkit for [Flagsmith](https://www.flagsmith.com/). Inspect evaluations, investigate identity targeting, compare live and hypothetical contexts, preserve evaluation snapshots, and connect flags to UI elements.

<p align="center">
  <!-- Add a real project banner at this path before publishing. -->
  <img src="docs/images/flagchronicle-banner.png" alt="FlagChronicle banner" width="500" style="border-radius: 16px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.18);" />
</p>

<p align="center">
  <strong>Observe. Investigate. Preserve. Replay. Visualize.</strong>
</p>

---

## Table of Contents

- [The Problem](#the-problem)
- [What Is FlagChronicle?](#what-is-flagchronicle)
- [Features](#features)
- [Screenshots](#screenshots)
- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Demo Application: Pulseboard](#demo-application-pulseboard)
- [Installation and Setup](#installation-and-setup)
- [Using FlagChronicle](#using-flagchronicle)
- [X-Ray Annotations](#x-ray-annotations)
- [Snapshot Replay: Important Details](#snapshot-replay-important-details)
- [Scope and Limitations](#scope-and-limitations)
- [Repository Layout](#repository-layout)
- [Development and Testing](#development-and-testing)
- [Demo Walkthrough](#demo-walkthrough)
- [Contributing](#contributing)
- [License](#license)

---

## The Problem

Feature flags make it possible to release features progressively, target specific users, and change application behavior without deploying new code. However, when a flag behaves unexpectedly, understanding why can involve several manual steps.

Developers may need to answer questions such as:

- Why is a feature enabled for one identity but disabled for another?
- Which flags were evaluated during a particular interaction?
- What identity and traits were associated with an evaluation?
- What would happen if an identity had different traits?
- Can an evaluation context be captured and investigated again?
- What changed between two captured evaluation states?
- Which UI elements are associated with a particular feature flag?
- What remote configuration value did a flag return?

These investigations often require moving between application code, the Flagsmith dashboard, browser developer tools, and manually reconstructed test scenarios.

**FlagChronicle brings these investigation workflows into the application being debugged.**

## What Is FlagChronicle?

FlagChronicle is an in-app debugging companion for applications using the Flagsmith JavaScript SDK.

It provides a floating developer HUD with tools to inspect observed evaluations, follow evaluation activity, capture and compare snapshots, replay supported evaluations, experiment with hypothetical identity traits, inspect remote configuration values, and visualize flag-associated UI elements.

FlagChronicle does not replace Flagsmith or implement its own feature-flag targeting engine. Flagsmith remains responsible for flag definitions, evaluation, segments, identity targeting, and environment configuration. FlagChronicle focuses on making the available evaluation context easier to investigate.

---

## Features

The current project includes the following developer tools.

| # | Feature | Description |
|---|---|---|
| 1 | **Floating Developer HUD** | An embedded developer overlay that provides access to FlagChronicle's investigation tools from inside the host application. |
| 2 | **Flag Inspector** | Inspects observed evaluations, including flag name, enabled/disabled state, result, identity, feature values, and evaluation reason where available. |
| 3 | **Evaluation Timeline** | Presents captured evaluation events chronologically, including available flag, method, result, identity context, and timestamp information. |
| 4 | **Snapshots** | Captures evaluation information and relevant context so it can be investigated later. |
| 5 | **Snapshot Replay** | Re-executes a compatible captured evaluation using its recorded identity and traits against the current Flagsmith configuration. |
| 6 | **Snapshot Comparison** | Compares two selected snapshots and highlights differences in the information they captured. |
| 7 | **Identity & Trait Sandbox** | Lets developers experiment with hypothetical traits in a simulated context kept separate from the live identity. |
| 8 | **Live vs Sandbox Comparison** | Compares actual live evaluation results with hypothetical sandbox evaluation results. |
| 9 | **X-Ray** | Discovers DOM elements annotated with `data-flag` and visualizes their association with feature flags. |
| 10 | **Remote Configuration Inspector** | Displays evaluated remote configuration values, including JSON configuration, in the HUD. |

> The information available to the HUD depends on what the browser-side Flagsmith integration exposes and what FlagChronicle captures. Some details, such as evaluation reasons, may not be available for every evaluation.

---

## Screenshots

### Floating HUD and Flag Inspector

<!-- Suggested screenshot: Pulseboard with the FlagChronicle HUD open on the Inspector. -->

![FlagChronicle HUD and Flag Inspector](docs/images/01-hud-inspector.png)

### Evaluation Timeline

<!-- Suggested screenshot: the Timeline showing multiple captured evaluation events. -->

![Evaluation Timeline](docs/images/02-evaluation-timeline.png)

### Identity and Trait Sandbox

<!-- Suggested screenshot: a changed hypothetical trait and the resulting sandbox evaluation. -->

<table>
  <tr>
    <td><img src="docs/images/03-1-identity-trait-sandbox.png" alt="Identity and Trait Sandbox" /></td>
    <td><img src="docs/images/03-2-identity-trait-sandbox.png" alt="Identity and Trait Sandbox 2" /></td>
    <td><img src="docs/images/03-3-identity-trait-sandbox.png" alt="Identity and Trait Sandbox 3" /></td>
    <td><img src="docs/images/03-4-identity-trait-sandbox.png" alt="Identity and Trait Sandbox 4" /></td>
  </tr>
</table>

### Snapshots and Snapshot Comparison

<!-- Suggested screenshot: the snapshot collection and a comparison of two selected snapshots. -->

<table>
  <tr>
    <td><img src="docs/images/04-1-snapshots-comparison.png" alt="Snapshots and Comparison" /></td>
    <td><img src="docs/images/04-2-snapshots-comparison.png" alt="Snapshots and Comparison 2" /></td>
    <td><img src="docs/images/04-3-snapshots-comparison.png" alt="Snapshots and Comparison 3" /></td>
    <td><img src="docs/images/04-4-snapshots-comparison.png" alt="Snapshots and Comparison 4" /></td>
  </tr>
</table>

### Snapshot Replay

<!-- Suggested screenshot: the original captured result and the replayed result. -->

<table>
  <tr>
    <td><img src="docs/images/05-1-snapshot-replay.png" alt="Snapshot Replay 1" /></td>
    <td><img src="docs/images/05-2-snapshot-replay.png" alt="Snapshot Replay 2" /></td>
  </tr>
</table>

### X-Ray

<!-- Suggested screenshot: X-Ray highlighting an element annotated with data-flag. -->

![FlagChronicle X-Ray](docs/images/06-xray.png)


### Demo Video

<!-- Replace the link with the public demo video URL when available. -->

[Watch the FlagChronicle demo](https://youtu.be/KY_l2OE5gbY)

---

## How It Works

At a high level, FlagChronicle works alongside the Flagsmith client running in the host application.

1. The host application identifies a user and supplies the identity traits to its Flagsmith client.
2. The application evaluates Boolean feature flags or retrieves feature values through Flagsmith.
3. FlagChronicle's integration observes the evaluation activity and context available to it.
4. The evaluation information is made available to the FlagChronicle SDK modules and the floating HUD.
5. Developers inspect evaluations, review the Timeline, capture snapshots, compare snapshots, or replay compatible evaluation contexts.
6. Developers can create a hypothetical identity/trait context in the Sandbox and compare its results with the live context.
7. X-Ray uses explicit `data-flag` attributes to associate DOM elements with flag names.
8. The Remote Configuration Inspector presents evaluated configuration values that are available through the integration.

Flagsmith remains the source of truth for live feature-flag evaluation and targeting. FlagChronicle does not create or edit server-side flags, segments, or targeting rules.

---

## Architecture

FlagChronicle is an in-app browser-side SDK/toolkit. The host application contains the Flagsmith client and the embedded FlagChronicle HUD. There is no dedicated FlagChronicle backend in the current architecture.

### Architecture Diagram

The diagram below shows the host application, Flagsmith integration, SDK core, investigation modules, developer HUD, external Flagsmith services, and the primary end-to-end flows.

<p align="center">
  <img src="docs/images/flagchronicle-architecture.svg" alt="FlagChronicle SDK architecture diagram" width="100%" />
</p>

[Open the architecture diagram](docs/images/flagchronicle-architecture.svg)

### Architecture Layers

| Layer | Responsibility |
|---|---|
| **Host Application** | Pulseboard is the React-based demonstration application. Its UI contains components whose visibility or behavior depends on feature flags. |
| **Flagsmith Client Integration** | Connects the host application's Flagsmith evaluation client to FlagChronicle. The exact integration mechanism is implementation-specific. |
| **Evaluation Observation** | Makes supported evaluation activity and configuration information available to FlagChronicle. The precise capture technique is not asserted as a public contract. |
| **SDK Core** | Coordinates initialization/integration, evaluation event handling, identity context, and configuration information handling. |
| **Investigation Modules** | Implements the Inspector, Timeline, Sandbox, Live vs Sandbox, Snapshot Manager, Replay Engine, Snapshot Comparison, X-Ray, and Remote Configuration Inspector. |
| **Floating Developer HUD** | Presents the investigation modules as an embedded overlay inside the host application, rather than as a standalone dashboard. |
| **Flagsmith Platform** | Supplies feature flag definitions, environment configuration, segment targeting, identity targeting, and remote configuration values. |

### Main Data Flows

#### A. Normal Evaluation

```text
User action
    -> Host application supplies identity and traits
    -> Flagsmith evaluates the feature flag
    -> Host application receives the result
    -> FlagChronicle observes available evaluation information
    -> Inspector / Timeline
    -> Developer HUD
```

#### B. History and Snapshots

```text
Evaluation occurs
    -> Evaluation event is captured
    -> Event appears in the Timeline
    -> Developer selects an event
    -> Snapshot Manager captures the available context
    -> Snapshot appears in the Snapshots panel
```

#### C. Snapshot Replay

```text
Developer selects a compatible snapshot
    -> Recorded evaluation context is retrieved
    -> Replay client is created
    -> Recorded identity and traits are supplied
    -> Recorded method is re-executed against CURRENT Flagsmith configuration
    -> Original and replayed results are compared in the HUD
```

#### D. Identity Simulation

```text
Developer selects an identity
    -> Sandbox receives the context
    -> Developer edits hypothetical traits
    -> Sandbox evaluation runs
    -> Live and sandbox results are compared
    -> Differences are shown in the HUD
```

#### E. X-Ray

```text
Host application renders UI
    -> Elements contain data-flag annotations
    -> X-Ray discovers annotated elements
    -> Elements are associated with flag names
    -> X-Ray visualization is shown in the HUD
```

#### F. Remote Configuration

```text
Host application retrieves a configuration value through Flagsmith
    -> FlagChronicle observes the available value
    -> Remote Configuration Inspector presents it
    -> Developer inspects the value in the HUD
```

### Architectural Boundaries

- FlagChronicle runs inside the host application's browser environment.
- Flagsmith remains responsible for real flag evaluation and targeting.
- The HUD is embedded in the host application; it is not a standalone debugging dashboard.
- X-Ray uses explicit `data-flag` annotations and does not discover unannotated component-to-flag relationships automatically.
- Replay uses recorded identity and trait context against the **current** Flagsmith configuration.
- The current architecture does not include a dedicated backend, SQL/NoSQL database, message queue, broker, WebSocket channel, or cloud infrastructure.
- The architecture does not claim an AI diagnosis or automated root-cause-analysis system.
- Implementation details that are not confirmed, such as the exact event-capture technique, initialization API, or snapshot persistence technology, are intentionally not presented as fixed public interfaces.

---

## Demo Application: Pulseboard

**Pulseboard** is the React-based demonstration application used to showcase FlagChronicle. It provides a realistic dashboard UI with feature-flag-controlled components and multiple identities for investigating targeting behavior.

### Demo Feature Flags

The current demo specification uses these four feature flags:

| Flag | Demonstration purpose |
|---|---|
| `xray_banner_promo` | Controls the promotional banner used to demonstrate X-Ray. |
| `enterprise_analytics_card` | Controls the Enterprise Analytics card and identity/segment targeting. |
| `pricing_config` | Provides pricing-related remote configuration values. |
| `smart_discount_engine` | Controls the Smart Discount Engine UI. |

The flags are evaluated as Boolean feature checks and, where appropriate, as configuration-value retrievals.

### Demo Identities

| Display name | Identity | Plan / trait |
|---|---|---|
| Alex Morgan | `user_123` | `tier: free` |
| Jordan Lee | `user_premium` | `tier: premium` |
| Sarah Chen | `user_enterprise` | `tier: enterprise` |

Identity and traits are supplied to the Flagsmith client. Configure the relevant identities, traits, segments, and overrides in your Flagsmith environment to reproduce the intended demo behavior.

### Example Remote Configuration

The `pricing_config` flag is used to demonstrate remote configuration inspection. An example configuration shown in the architecture is:

```json
{
  "tax_rate": 0.18,
  "discount_multiplier": 2.0
}
```

The actual value displayed by the Inspector depends on the configuration set in your Flagsmith environment.

---

## Installation and Setup

> **Current installation method:** FlagChronicle is currently used from the repository source. It is not being installed as a published npm package. The commands below install and run the included demo application; they do not install `flagchronicle` from the npm registry.

### Prerequisites

- Git
- Node.js and npm
- A browser with modern JavaScript and Shadow DOM support
- A Flagsmith project/environment and its client-side Environment Key

### 1. Clone the Repository

Replace the placeholder with the URL of your FlagChronicle repository:

```bash
git clone https://github.com/Satyam-Chaudhary/flagchronicle.git flagchronicle_wmd
cd flagchronicle_wmd
```

### 2. Configure Flagsmith

Create or select a Flagsmith project and environment. Add the demo flags listed in [Demo Feature Flags](#demo-feature-flags), and configure the relevant identities, traits, segments, and overrides.

Configure the Pulseboard Flagsmith client with:

- The client-side Environment Key for your Flagsmith environment.
- The correct Flagsmith API URL if you are using a self-hosted Flagsmith instance.

Use the existing Flagsmith client configuration in the demo application as the reference for the current setup. Keep local credentials out of committed source files.

**Credential safety:** use the client-side Environment Key intended for browser SDK usage. Do not put an administrative API token, personal access token, or other server-side secret in browser code or a `VITE_` environment variable.

### 3. Install the Demo Application Dependencies

The demo application is in the `demo-app/` directory:

```bash
cd demo-app
npm install
```

This installs the dependencies required by the demo application. It does not download FlagChronicle from npm; the FlagChronicle source is part of the repository.

### 4. Run the Demo Application

From the `demo-app/` directory, start the development server:

```bash
npm run dev
```

Open the local URL printed by the development server. Confirm that:

1. Pulseboard loads successfully.
2. The Flagsmith client initializes with your environment.
3. The configured flags affect the relevant UI elements.
4. The FlagChronicle developer HUD appears and opens.
5. Observed evaluations are available in the Inspector and Timeline.

If the development script differs in your checkout, use the script listed by `npm run` in the `demo-app/` directory.

### 5. Use the Source in Another Application

The current integration is source-based. The FlagChronicle implementation is located under `package/src/` in this repository.

For another browser application:

1. Make the repository's `package/src/` source available to the application's development/build setup.
2. Configure the host application with its own Flagsmith JavaScript client and client-side Environment Key.
3. Follow the same Flagsmith integration and FlagChronicle initialization flow used by the included `demo-app/`.
4. Ensure the evaluation context required by the FlagChronicle modules is connected.
5. Mount the HUD inside the host application's browser runtime.
6. Add `data-flag` attributes to the UI elements that should be discoverable by X-Ray.

The internal module paths and initialization API are not yet documented as a stable public contract. Use the working integration in `demo-app/` as the reference implementation rather than assuming that an arbitrary import path or initialization snippet will work in every application.

---

## Using FlagChronicle

Once Pulseboard is running and the HUD is open, use the available panels to investigate the application.

### Flag Inspector

Inspect observed evaluations and their available information, including flag name, enabled/disabled state, result, identity, feature values, configuration, and evaluation reason where available.

### Evaluation Timeline

Follow captured evaluation events chronologically. The timeline can show available flag, evaluation method, result, identity context, and timestamp information. Select a relevant event when you want to preserve it as a snapshot.

### Snapshots

Capture an evaluation context for later investigation. A replayable evaluation snapshot can include information shaped like the following example:

```json
{
  "type": "evaluation",
  "flagName": "enterprise_analytics_card",
  "method": "feature",
  "result": true,
  "identity": "user_enterprise",
  "identityTraits": {
    "tier": "enterprise"
  },
  "timestamp": "..."
}
```

This is an illustrative context shape, not a promise that every snapshot contains every field.

### Snapshot Comparison

Select two snapshots to compare their captured information. The comparison helps identify differences between the two stored investigation contexts. It is not a reconstruction of two historical Flagsmith environments.

### Snapshot Replay

Replay a compatible snapshot to re-run its supported evaluation method using the recorded identity and traits. Review the original result and the new result together. Read [Snapshot Replay: Important Details](#snapshot-replay-important-details) before interpreting the comparison.

### Identity & Trait Sandbox

Use the Sandbox to explore a hypothetical identity context. For example, a developer can start with a live identity whose `tier` trait is `free` and simulate a context with `tier` set to `enterprise`.

The hypothetical traits are kept separate from the live identity context. Use the Live vs Sandbox panel to compare the actual and simulated evaluation results.

### Remote Configuration Inspector

Inspect configuration values returned through Flagsmith evaluations. JSON values can be viewed in the HUD. This tool is for inspection; it does not edit remote configuration in Flagsmith.

---

## X-Ray Annotations

X-Ray associates DOM elements with feature flags through explicit `data-flag` attributes.

Example HTML:

```html
<div data-flag="enterprise_analytics_card">
  Enterprise Analytics
</div>
```

Example React markup:

```jsx
<div data-flag="enterprise_analytics_card">
  {flagsmith.hasFeature("enterprise_analytics_card") && (
    <EnterpriseAnalyticsCard />
  )}
</div>
```

The annotated element must exist in the DOM for X-Ray to discover it. If the annotated wrapper itself is not rendered when the flag is disabled, X-Ray cannot highlight that missing element in the disabled state.

X-Ray:

- Finds elements carrying `data-flag` attributes.
- Reads the flag name from each annotation.
- Associates the element with the corresponding flag name.
- Displays the X-Ray visualization through the HUD.

X-Ray does not infer arbitrary React component relationships or automatically discover unannotated UI elements. Add the annotation to the element you want to associate with a flag.

---

## Snapshot Replay: Important Details

Snapshot Replay is an **evaluation re-run**, not a full application time machine.

The current replay implementation supports these evaluation methods:

| Recorded method | Re-executed operation |
|---|---|
| `feature` | `hasFeature(flagName)` |
| `value` | `getValue(flagName)` |

Replay uses the recorded identity and trait context to create a replay evaluation and runs it against the **current Flagsmith configuration**.

Replay does not restore:

- Historical Flagsmith environment configuration as it existed when the snapshot was captured.
- Historical Flagsmith SDK state.
- The original browser or application runtime.
- Full application state or backend/database state.

As a result, the replayed result may differ from the captured result if the Flagsmith configuration has changed. The comparison is intended to help investigate evaluation behavior; it does not prove that the original runtime has been reconstructed exactly.

---

## Scope and Limitations

FlagChronicle is an evolving developer-tool prototype. The following boundaries are intentional and should be kept clear when describing the project:

- **Browser-side integration:** the current project focuses on feature-flag evaluation activity observable in the host application's browser runtime.
- **Flagsmith remains authoritative:** FlagChronicle does not replace the Flagsmith evaluation engine or independently implement segment targeting.
- **Source-based installation:** the project is integrated from repository source and is not currently documented as a published npm package with a stable public API.
- **X-Ray annotations:** X-Ray requires explicit `data-flag` attributes; it does not automatically infer unannotated component-to-flag relationships.
- **Replay scope:** replay supports the recorded `feature` and `value` methods described above and runs against the current Flagsmith configuration.
- **Snapshot comparison:** comparison covers captured information; it does not reconstruct historical environment configuration.
- **Sandbox scope:** sandbox results represent hypothetical evaluation contexts and do not permanently change a real user's identity traits.
- **Configuration inspection:** remote configuration is displayed for debugging; FlagChronicle does not modify Flagsmith configuration.
- **No AI diagnosis:** the current architecture does not include AI-powered diagnosis or automated root-cause analysis.
- **No automatic flag changes:** FlagChronicle does not create, edit, disable, quarantine, or change server-side flags, segments, or targeting rules.
- **No dedicated backend:** the current architecture does not include a FlagChronicle backend, database, message broker, queue, or WebSocket service.

Use test identities and non-sensitive data while developing and demonstrating the project. FlagChronicle is a debugging aid, not an access-control or production monitoring system.

---

## Repository Layout

The main source and demo locations are:

```text
flagchronicle_wmd/
├── package/
│   └── src/                 # FlagChronicle source
├── demo-app/                # Pulseboard React demo application
├── docs/
│   └── images/              # Architecture diagram and README screenshots
└── README.md
```

The exact internal files under `package/src/` may evolve. Refer to the current source tree and the integration already used by `demo-app/` when working with internal modules.

## Development and Testing

### Start Pulseboard

```bash
cd demo-app
npm install
npm run dev
```

### Suggested Validation Checklist

Before recording a demo or submitting changes, verify the following in the running application:

- [ ] Pulseboard starts successfully.
- [ ] The Flagsmith client initializes with the intended environment.
- [ ] The three demo identities can be selected and evaluated.
- [ ] The four demo flags produce the expected behavior for the configured identities.
- [ ] The Flag Inspector displays observed evaluation information.
- [ ] The Evaluation Timeline displays captured events.
- [ ] A snapshot can be captured and opened.
- [ ] Two snapshots can be selected and compared.
- [ ] A compatible snapshot can be replayed.
- [ ] Replay is clearly understood to use the current Flagsmith configuration.
- [ ] The Identity & Trait Sandbox can evaluate a hypothetical trait context.
- [ ] Live vs Sandbox displays the difference between the live and sandbox results.
- [ ] X-Ray discovers and highlights elements annotated with `data-flag`.
- [ ] The Remote Configuration Inspector displays the available configuration value.
- [ ] The HUD does not interfere with the host application's layout or interactions.

---

## Demo Walkthrough

A suggested order for a short project demonstration:

1. Introduce Pulseboard and open the FlagChronicle HUD.
2. Inspect a feature flag and show its observed evaluation information.
3. Switch between Alex, Jordan, and Sarah to demonstrate identity-dependent behavior.
4. Open the Evaluation Timeline and select an evaluation event.
5. Capture a snapshot and inspect its recorded context.
6. Compare two snapshots.
7. Replay a compatible evaluation and explain that replay uses the current Flagsmith configuration.
8. Change a hypothetical trait in the Sandbox.
9. Compare the live and sandbox results.
10. Enable X-Ray and highlight a `data-flag`-annotated UI element.
11. Inspect the `pricing_config` remote configuration value.

Keep the replay limitation explicit in the demo: FlagChronicle re-runs a supported evaluation with recorded identity/traits against the current configuration; it does not recreate the historical application runtime.

---

## Contributing

Contributions, bug reports, and suggestions are welcome.

When contributing:

1. Explain the issue or proposed improvement clearly.
2. Keep Flagsmith responsible for real feature-flag evaluation and targeting.
3. Distinguish live evaluation data from sandbox or replay results.
4. Preserve the documented replay and X-Ray limitations.
5. Avoid documenting internal module paths or APIs as stable until they are intentionally made public.
6. Include screenshots or a short recording for user-facing HUD changes when possible.

For larger changes, open an issue or discussion before starting implementation so the proposed direction can be reviewed.

---

## License

No license has been specified here because the repository's selected license has not been confirmed. Add the intended `LICENSE` file and update this section before publishing the project for reuse.

---

<p align="center">
  Built to make feature-flag debugging more observable.
</p>