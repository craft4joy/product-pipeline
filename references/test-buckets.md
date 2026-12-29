# The buckets of tests

Applies when a build writes or sorts tests, and when `setup` or a build brings the test run in GitHub. The tests of a repo lie in three buckets, and each test is in exactly one:

| Bucket | What it checks | Example |
|---|---|---|
| `unit` | A single piece of the code. A test that fits no other bucket goes here | The limit is worked out in days, not in hours |
| `functional` | A behaviour from the outside, as a user of the product sees it. Each one belongs to a test on [the list of tests](test-list.md), and its name starts with that test's ID | LINK-4-2 14 days old, open it: "expired" |
| `performance` | That something is fast enough, or handles enough in a time. It measures time. One for a test marked `(performance)` carries its ID too; one from before can belong to no list | LINK-4-5 the list with 3000 links stands there within 3 seconds |

- **Apart:** by folder or by name, whichever the repo's test framework does already, for example `tests/functional/`
- **Commands:** each bucket has one that runs it alone, and one more runs all
- **New tests** go straight into their bucket
- **A bucket without tests** has no job in GitHub and is not mentioned anywhere
- **The first test of a bucket** brings its command and, with `run: taken`, its job into the workflow file, in the same commit, as [the template](../skills/setup/templates/product-pipeline-tests.yml) has it. Otherwise it would never run in GitHub

## A performance test

- It measures the time itself, and multiplies its limit with the variable `PERFORMANCE_FACTOR`, which is 1 when it is not set. The workflow file sets 2, because GitHub's computers are slow. In the test stands only the limit of the spec
- `time <= limit` passes
- It prints one line, also when it passes: `performance: <what, in words for the PM> — <time> of <limit> seconds`, with the multiplied limit that decided
- On the PM's computer it counts like every other test. One that fails is run once more on its own, because the computer can be busy; when it fails again, it has failed
- In GitHub it blocks no merge

## A repo with tests from before

The first build that finds tests outside the buckets sorts them, in its own merge request and before its first task:

1. Put each test into its bucket by what it checks. One from before that belongs to no test on a list: it measures time against a limit and goes into `performance`, else it is a unit test, also when it works from the outside
2. Add the commands. The one that ran all tests until now still does
3. Bring the workflow file in line with [the template](../skills/setup/templates/product-pipeline-tests.yml), a job for each bucket that holds tests. The lock follows by itself, because it asks only for the check that sums up the buckets
4. Say so in one line at the end of the build

A repo with `run: own` under `test-runs:` keeps its workflow files: only points 1, 2 and 4 there. In GitHub its result is read as a whole, so a slow performance test blocks the merge like every other.
