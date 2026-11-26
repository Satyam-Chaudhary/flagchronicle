┌─────────────────────────────────────────────────┐
│           Developer's React Application        │
│                                                 │
│  ┌──────────────────┐                           │
│  │ Flagsmith SDK    │                           │
│  └────────┬─────────┘                           │
│           │                                      │
│  ┌────────▼──────────────────────────────┐       │
│  │     FlagChronicle Dev Instrumentation │       │
│  │                                      │       │
│  │  Evaluation Capture                  │       │
│  │  Identity / Trait Context             │       │
│  │  X-Ray DOM Mapping                    │       │
│  │  Error Capture                        │       │
│  └────────┬──────────────────────────────┘       │
│           │                                      │
│  ┌────────▼──────────────────────────────┐       │
│  │         Floating FlagChronicle HUD    │       │
│  └───────────────────────────────────────┘       │
└─────────────────────┬───────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────┐
│         FlagChronicle Local Sidecar             │
│                                                 │
│  FastAPI │ Replay │ Snapshots │ Diagnosis       │
│                                                 │
│                     SQLite                     │
└─────────────────────────────────────────────────┘