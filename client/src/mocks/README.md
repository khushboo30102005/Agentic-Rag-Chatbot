# Mocks — development only

Everything in this folder is **fake data** for building the UI before the backend exists.

- Loaded only through `src/services/*` for services listed in `VITE_MOCK_SERVICES` (e.g. `chat`, `documents`, `all`).
- Components never import from here directly.
- Mocked chat replies (conversations.mock.js, simulated streaming) are flagged `isDemo: true`, and the UI labels them "Demo response".
- Remove a service from `VITE_MOCK_SERVICES` once its API exists.
