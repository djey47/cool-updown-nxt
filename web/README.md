# cool-updown-nxt WEB UI

Provides a web frontend using the cool-updown-nxt API.

Here are the main components behind it:
  - 💚 [node](https://nodejs.org/en) v18+
  - [__⚛__] [react](https://react.dev) v18
  - 🟦 [typescript](https://www.typescriptlang.org) as main language
  - ⚡ [vite](https://vitejs.dev)
  - 🔩 [eslint](https://eslint.org) for code quality, and [vitest](https://vitest.dev) with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) for unit tests.

## Install

Be sure to `cd` into this `web` folder, then issue `npm install`.

## Develop

...with HMR:

`npm run dev`

ESlint is used to lint code during dev server execution.

## Tests

Run the web unit tests once with `npm test`, or start Vitest in watch mode with `npm run test:watch`. Use `npm run test:coverage` to generate a coverage report.

Note: a running API backend in dev mode is required to display some data; see api project `README.md` file for details.

## Deploy

`npm run build` will produce a release build, ready to use, under the `dist` directory.

Frontend will then be served in addition to the associated API. See the `<root>/api` directory documentation for details.

## Logs

The dashboard provides a global server log view and a per-device log view. Logs refresh automatically every 5 seconds; use the refresh button to reload immediately. The limit selector requests the latest 100, 250, or 500 entries from the API.

The level selector filters the entries already returned to the browser; it does not change the API request or the displayed API counts. Available levels are trace, debug, info, warn, error, and fatal. Per-device logs include entries tagged with the device ID and request-related entries for its `power-on` and `power-off` actions. Other routine requests, such as diagnostics, are not included unless they are otherwise tagged with that device ID.

## Scheduling

The device card shows a schedule status below the runtime (uptime) information:

- **schedule not configured**: no schedule is available for the device.
- **schedule active**: at least one schedule is enabled and has a power-on or power-off cron expression.
- **schedule non active**: schedules exist, but none meet the active conditions (for example, they are disabled or have no cron expression).

The card summarizes all schedules for a device. When schedules exist, the card status is **schedule active** if any schedule is active, and **schedule non active** if none are active. The device details panel lists each schedule separately and shows its enabled state, assigned devices, power-on/off cron expressions, and last/next execution times when available. A schedule is considered active there using the same enabled-and-cron rule.

Schedules are provided by the API. The web app uses runtime schedules returned for the device when available, and otherwise falls back to the device's schedules from the API configuration (`defaultSchedules`). Schedule configuration—including the device IDs, enabled flag, and optional power-on/off cron expressions—is managed on the API side; see the [API documentation](../api/README.md#available-settings) for configuration details. Cron expressions use standard cron syntax.

---

*LEGACY DOCUMENTATION*

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type aware lint rules:

- Configure the top-level `parserOptions` property like this:

```js
   parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: ['./tsconfig.json', './tsconfig.node.json'],
    tsconfigRootDir: __dirname,
   },
```

- Replace `plugin:@typescript-eslint/recommended` to `plugin:@typescript-eslint/recommended-type-checked` or `plugin:@typescript-eslint/strict-type-checked`
- Optionally add `plugin:@typescript-eslint/stylistic-type-checked`
- Install [eslint-plugin-react](https://github.com/jsx-eslint/eslint-plugin-react) and add `plugin:react/recommended` & `plugin:react/jsx-runtime` to the `extends` list
