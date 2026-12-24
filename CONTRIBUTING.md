# Contributing to this Project

First off, thank you for considering contributing to this project! It's people like you that make the open-source community such an amazing place to learn, inspire, and create.

## Local Setup and Validation

Use Node.js 24 and pnpm 10.15.1 to match the versions pinned by this repository. After installing dependencies, run the checks used by CI:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm format:check
```

`pnpm check` runs TypeScript validation, unit tests, and a production build. If you change the generated CLI catalog, point `KARNEL_REPO_DIR` at a local `karnel-termux` checkout matching the release pinned in `.github/workflows/ci.yml`, then run `pnpm catalog:check`.

## How Can I Contribute?

### Reporting Bugs

If you find a bug, please open an issue using the Bug Report template. Include as much detail as possible, such as:

- Your environment (OS, version, etc.)
- Steps to reproduce the behavior
- Expected vs. actual results

### Suggesting Enhancements

We are always looking for ways to improve! If you have an idea for a new feature or enhancement, please open an issue using the Feature Request template.

### Pull Requests

1.  Fork the repository.
2.  Create a new branch for your feature or bug fix.
3.  Ensure your code follows the project's style and passes all tests.
4.  Submit a pull request with a clear description of your changes.

## Code of Conduct

Please be respectful and professional in all your interactions with the community.
