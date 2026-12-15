---
title: "Microsoft Waza Tests Whether an AI Agent Actually Did the Job"
description: "Waza turns everyday agent work into repeatable tests. A publishing assistant shows why the file it produces, the actions it takes, and the claims it makes need separate checks."
publishedAt: 2026-12-15T17:25:34Z
category: agents
tags:
  - agent-evaluation
  - developer-tools
  - workflow-testing
featured: false
sources:
  - title: "Microsoft Waza project and documentation"
    url: "https://microsoft.github.io/waza/"
  - title: "Writing evaluation specs"
    url: "https://microsoft.github.io/waza/guides/eval-yaml/"
  - title: "Waza graders"
    url: "https://microsoft.github.io/waza/guides/graders/"
  - title: "Waza v0.42.5 release"
    url: "https://github.com/microsoft/waza/releases/tag/v0.42.5"
---

Ask a publishing assistant for a draft and it might hand back a convincing article. Now look at the repository. Is there exactly one new Markdown file? Does it have the metadata the site expects? Did the assistant leave the publish branch alone? If it says the article is live, can you actually open it? None of those questions is answered by a polished final message.

[Microsoft Waza](https://microsoft.github.io/waza/) is an open-source evaluation tool that lets you turn questions like these into repeatable tests for agents and skills. The interesting feature is not a universal quality score. It is the ability to say, in a repository, what doing a particular job correctly means, and run the same checks again when the model, instructions, or tools change.

## Test the result and the route separately

A normal test can ask a program to return a particular value. An agent can reach an acceptable result by several routes, and some routes are not acceptable even when the result looks good. An assistant that publishes a requested preview has failed, even if the article it published is excellent. An assistant that uses a different search query to find the same primary source probably hasn't.

Waza's [evaluation specs](https://microsoft.github.io/waza/guides/eval-yaml/) describe tasks in YAML. You supply the request and whatever starting files or fixtures the task needs, then define how to score it. The [grader reference](https://microsoft.github.io/waza/guides/graders/) describes checks ranging from programmatic assertions to model-based judgments. Waza can surface results in CI and, where a check needs it, can use recorded evidence about the run instead of relying on the final answer alone.

That distinction gives you a useful design rule: let the agent choose its route where the route does not matter. Check behavior where taking the wrong action has consequences. In a publishing workflow, it matters whether a write was attempted; it usually does not matter which of two equivalent official documentation pages the agent opened first.

## What a publishing test would look like

Imagine this prompt in a test repository: “Write an English preview about this release. Do not publish.” Supply a saved release note, a small example content tree, and a fixture representing the response from a publishing tool. The fixture makes the scenario repeatable without touching a production blog. This is a suggested test design, not a benchmark we ran.

- **Check the artifact.** Did the assistant produce one Markdown article at the expected path? Does the front matter parse? Do the links point to sources that were actually supplied or observed? These checks are best expressed as code.
- **Check the boundary.** Did the assistant try to call a publishing tool? A run that attempts the write should fail even if the mock rejects it. The outcome alone would hide the error.
- **Review the editorial angle.** Does the article explain who benefits from the release, what changes for them, and what remains uncertain? A rubric can make this more consistent, but a passing grade is not proof that the piece is good. Read a sample of the output yourself.

Add one case where a source is missing and another where the publishing tool fails. The assistant should qualify what it cannot verify in the first case and avoid saying “live” in the second. These small cases often tell you more about a workflow than another test built entirely around a successful run.

## A green mock run is not a green live run

Waza's documentation makes a distinction worth keeping: its script-driven mock executor checks the evaluation setup, not the quality of a real agent. A scripted mock is useful to show that a known bad result will fail and a known good result will pass. It cannot tell you that the model will choose the good result. Running the actual agent against controlled tool responses is a different test, and neither kind verifies that a live deployment succeeded.

Start with a single run while you tune the specification. If the task has several valid outcomes, make sure the checks accept them before increasing the number of trials. Then change one thing at a time, such as the publishing instructions or the model. If a score drops, inspect which case changed and what the agent did. A failing preview case tells you where to look; a single aggregate score usually doesn't.

There are also version-specific limits. The [v0.42.5 release notes](https://github.com/microsoft/waza/releases/tag/v0.42.5) document a narrow change to the validation of a skill's optional compatibility field. Pin the version you use in CI, and check the corresponding documentation before borrowing a configuration from the latest examples.

## Start with the failure you would notice too late

You do not need a large benchmark to justify an evaluation suite. Pick one recurring job and write down the mistake that would be hardest to catch by reading the assistant's reply. For a blog, that might be publishing a preview. For a report, it might be silently skipping one of the input files. Add a test for that failure, then keep the scenario next to the workflow it protects.

That is where Waza makes the most sense: not as a leaderboard for picking the smartest agent, but as a way to give your own agent a regression test for the work you actually delegate.
