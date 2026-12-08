# Compiler worker scaffold — NOT ACTIVE

This directory contains a hardened starting image only. It is not wired to the FastAPI application, accepts no student submissions, and must not be described as a working Compiler Online sandbox.

The Compose profile applies a non-root UID, read-only root filesystem, disabled network, dropped Linux capabilities, no-new-privileges, bounded CPU/memory/process counts, and small temporary filesystems. These controls are a baseline, not a complete security proof. A production-quality local code runner still needs a reviewed worker orchestrator, per-run ephemeral containers, strict input/output protocol, timeouts, output truncation, cleanup, and security testing against container escape and resource exhaustion.

Build the scaffold only when Docker is installed:

```bash
docker compose --profile compiler-scaffold build compiler-worker-scaffold
```

Normal Multimedia Lab startup does not require Docker. The Compiler Online UI remains disabled until the execution coordinator and sandbox are implemented and tested.
