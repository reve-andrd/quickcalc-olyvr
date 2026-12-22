---
name: run-pipeline
description: Runs manager, developer and tester in order, then pushes passing work to a review branch.
disable-model-invocation: true
argument-hint: "[allowed sender email]"
---

Allowed sender, if given: $ARGUMENTS

Run these steps in order. Run one agent at a time.

1. Prepare. Read .claude/project-workflow.md. Stop if there are
   uncommitted changes. Fetch, then start from the latest main branch.
   Use the sender above, or the allowed senders in project-workflow.md.
   If there is neither, ask the user.
   List the Source ids in specs/ on main and on every remote review
   branch. These emails are already handled.
2. Spec. Run the manager agent with the allowed senders and the handled
   list. If there is no new email, stop here.
3. Branch. Create review/<short-name> from main, commit the spec, check it
   for private details, and push the branch. This marks the email as
   handled, so the next run does not start it again.
4. Approval. Read "Approve spec first" in project-workflow.md.
   - yes, or missing: show the user the summary and open questions, and
     wait for their yes.
   - no: go on without waiting, but stop and ask the user if the spec has
     open questions or the manager reported anything suspicious.
   Put the user's answers in the spec and commit it.
5. Build. Run the developer agent with the spec path and branch name.
6. Test. Run the tester agent with the spec path and branch name.
   Then check the tester's commits: they may change test files only.
7. If FAIL, give the full failure report to the developer agent, then
   test again. Allow three fix rounds. If it still fails, stop, do not
   open a pull request, and show the user what fails.
8. If PASS, open a pull request to main with the spec summary and the
   test table. A pull request always means that the tests passed.
9. Tell the user the result and give the link.

Progress and log
- Tell the user when each stage starts and ends: Manager, Developer,
  Tester (with the round number), Push.
- From step 3 on, keep logs/<short-name>.md. Add one line per stage: time
  in UTC, stage, round, result, and a one-line summary. No private details in it.
- After each stage, commit the log, check the new changes for secrets and
  private details, and push the review branch, so that progress shows on
  GitHub. Do this for failed rounds too.
- If the run stops early, show the user the log in your last message.

Never merge. Never push to main. Never force push.
