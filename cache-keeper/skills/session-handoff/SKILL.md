---
name: session-handoff
description: Summarize the current session into a fixed-format handoff so a fresh session can continue. Use before /clear or when context is large.
disable-model-invocation: true
---

Write a handoff for the current session. Output ONLY the block below, with nothing before or after it.
Be specific: use real file paths and real decisions. Include everything a fresh session needs to continue.

## Handoff
**Current goal:** one or two sentences.
**Decisions made:**
- decision: reason
**Files touched:**
- path: what changed, or "read only"
**Open questions:**
- question (or "none")
**Next step:** the single next action, concrete enough to start without asking.

Rules: no secrets or tokens; state uncertainty as an open question; under 40 lines.
