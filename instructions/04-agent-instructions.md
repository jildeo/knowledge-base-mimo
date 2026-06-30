# AI Agent Directives & Execution Plan

## 1. Permissions & Scope
- **File System:** You CAN add, edit, delete files, folders, and subfolders WITHIN the project directory.
- **Terminal:** You CAN run NodeJS commands, add/update/remove npm packages, and run debug/test scripts.
- **Boundaries:** You MUST NOT change anything outside the project folder.

## 2. Execution Protocol
- **Step 1: Planning Artifact.** Before code, generate a Planning Artifact outlining the main steps, component tree, and folder structure. Wait for user approval if necessary.
- **Step 2: Scaffolding.** Generate the base project structure.
- **Step 3: Iteration.** Build feature by feature. Do not attempt to write the entire application at once.

## 3. Scripts Requirement
You must create and maintain the following `package.json` scripts (or equivalent shell scripts) to manage the local environment:
- `start:frontend`, `start:backend`, `start:fullstack`
- `restart:frontend`, `restart:backend`, `restart:fullstack`
- `stop:frontend`, `stop:backend`, `stop:fullstack`, `build`
- `github-put-version-to-github` and `github-get-version-from-github`.

## 4. Validating, Running, and Debugging
- **Testing:** Start the application using the created scripts to validate your changes.
- **Cleanup:** ALWAYS stop the application processes (frontend and backend) after validation is complete.
- **Error Handling:** - Create an `error.log` file at the root.
  - Log all runtime and compilation errors here.
  - Use these logs to self-correct issues.
  - If the same error repeats after attempting multiple different approaches, STOP and ask the user for help. Do not loop infinitely.

## 5. LLM API suppliers info
GROQ_API_KEY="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"
CEREBRAS_API_KEY="csk-485w3mj6f3h8w4pkxwc3r8hfpexd859369tdxdpmc5rct5cn"
