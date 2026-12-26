# Third-party game source pins

This directory contains Git submodules pinned to reviewed upstream commits. Do not deploy them automatically.

## billiard-clash
- Upstream: https://github.com/Lujain-ALghamdi/billiard-clash
- Pinned commit: 858d611d843cb56af42c8be585f402f5ce42724a
- License: MIT; preserve upstream LICENSE and attribution.
- Local validation: 51 tests passed; shared/server/client production build passed.
- Security gate: npm audit initially found 16 vulnerabilities (4 moderate, 8 high, 4 critical). After compatible npm audit fix, production dependencies still have 2 moderate issues (Express/qs); full dependency tree still has 3 critical development-dependency issues. Not production-ready.
- Multiplayer E2E, browser playtest, anti-cheat review, accessibility, load and reconnect tests remain pending.
- This is an upstream reference submodule, not a PULSO90 original game. Build an original PULSO-branded game after a separate fork/derivative review.
