# Bugs found and fixes

The following assessment issues affected the working tree and the end-to-end workflows:

| Issue | Fix / current behavior |
| --- | --- |
| Temporary PowerShell `Set-Content` wrapper residue appeared in generated file content. | Removed the wrapper residue. A repository search during this review found no remaining `Set-Content` text in application files. |
| A duplicate `client/src/seed.js` contained uppercase role values, omitted project owners, and could not reliably seed the schema. | Removed the client-side seed script. The canonical `server/src/seed.js` now recreates users, projects, and bugs using the model's lowercase enum values; every project has an owner and members. It also removes related comments/bugs/projects/users in dependency order and prints counts. |
| Seeded users and their IDs change when the database is reset, so a browser can retain an old local-storage JWT. | The client revalidates the token through `/auth/me` at startup; on an invalid token it clears the user and removes the persisted token, returning the user to login. |
| Comment access could dereference `project.owner` when a project record had no owner, producing a 500. | Comment access checks that the owner exists before comparing IDs, then checks project membership. The regression test exercises comments on an ownerless legacy project. |
| The Bugs page sent a nonexistent status endpoint, used `in_progress` instead of the API's `in-progress`, and sent/displayed comment `text` instead of `content`. | The page now uses `PUT /bugs/:id`, the exact schema status value, and the comment API's `content` field. |
| The dashboard expected legacy top-level count fields rather than the API's nested summary. | The dashboard now reads project/bug counts from the returned `projects` and `bugs` objects. |
| Project creation and bug assignment were not consistently restricted to admins, and status changes were not limited to the assigned developer. | Project creation is admin-only; only admins can assign bugs, and only the assigned developer or an admin can change status. |
