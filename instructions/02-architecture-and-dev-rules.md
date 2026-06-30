# Architecture & Developer Guidelines

## 1. Tech Stack
- **Frontend:** Vue 3 (Strictly use Composition API and Single File Components (`<script setup>`). Deployable via Azure Static Web Apps.
- **Backend:** nodejs

## 2. Core Architectural Patterns
- **Simplicity Mandate:** Use the SIMPLEST possible architecture, database, frontend, and backend structures. Do not over-engineer.
- **Paradigm:** Use MVVM (Model-View-ViewModel) architecture.

## 3. Coding Standards & Conventions
- **Principle:** Strictly follow the Single Responsibility Principle (SRP). Keep files small, modular, and highly decoupled.
- **Indentation:** Use `tabs` to format code and text.
- **Naming Conventions:**
  - `kebab-case`: File names, folder names, and URLs.
  - `UPPER_CASE`: Constants and environment variables.
  - `camelCase`: Methods, functions, and variables inside them.
