# Claude Code API Keys for Teams: Setup, Spend Limits and Rotation (2026)

English | [한국어](README.ko.md)

Everyone who clones the repository shares the same Claude Code rule for git push, but each developer uses a separate API key. With [ZenMux organization keys](https://zenmux.ai/docs/guide/organization.html), the company pays for all sessions from one Pay As You Go balance and an admin sets a spending limit for each developer. The rule goes in `.claude/settings.json` and each developer keeps their key in a secret manager.

*Updated December 16, 2026.*

## Claude Code API Key Setup

Before you start, install Claude Code and open a Bash terminal. Your ZenMux organization needs a positive Pay As You Go balance because the test prompt uses a paid API call.

### 1. Join the organization

An admin opens Manage > Members, selects Invite and enters the developer’s email address. The Member role lets developers create their own keys, run Claude Code and view their own usage. The admin can set individual spending limits on the same page.

Sign in to ZenMux with the invited email address, accept the invitation and select the organization from the account menu. Check the active account before creating a key. A personal Pay As You Go key can also return a valid response, but you’ll pay for the call yourself.

### 2. Create a key for the repository

In Manage > Pay As You Go, select Create API Key. For the orders repository, name the key orders-cli. Save it in your secret manager and load it into your Bash session as `ZENMUX_API_KEY`. Each developer working on orders creates a key under their own account in the organization.

### 3. Connect Claude Code to ZenMux

Run the following commands from the root of a trusted repository. The parentheses start a Bash subshell, so the [Claude Code connection settings](https://zenmux.ai/docs/best-practices/claude-code.html) apply to this launch:

```bash
(
  export ANTHROPIC_BASE_URL="https://zenmux.ai/api/anthropic"
  export ANTHROPIC_AUTH_TOKEN="${ZENMUX_API_KEY:?Load ZENMUX_API_KEY first}"
  export ANTHROPIC_API_KEY=""
  claude
)
```

If `ZENMUX_API_KEY` is missing or empty, Bash stops before launching Claude Code. Otherwise, Claude Code uses the ZenMux key as its bearer token. Setting `ANTHROPIC_API_KEY` to an empty string clears any conflicting Anthropic key in the subshell.

### 4. Verify the first request

In Claude Code, [run /status](https://zenmux.ai/blog/claude-code-api-providers). Look for `https://zenmux.ai/api/anthropic` under Anthropic base URL and `ANTHROPIC_AUTH_TOKEN` under Auth token. Then send this prompt:

```text
Reply with the word ready. Do not open files or run tools.
```

When Claude Code replies ready, check which account paid for the call. If [Data Services](https://zenmux.ai/docs/guide/advanced/data-services.html) was on when you sent the prompt, open Analysis > Logs in the organization. Filter the [request logs](https://zenmux.ai/docs/guide/observability/logs.html) by API key and time, then check the model, charge and request ID.

If you have the generation ID, you can also [look up the charge](https://zenmux.ai/docs/api/platform/get-generation.html) for a Pay As You Go call 3 to 5 minutes after it finishes.

### 5. Verify a second developer’s access

Ask a colleague to run the same commands and prompt with their own organization key. Even if both keys are named orders-cli, an admin can filter by member and use the request IDs to tell the two calls apart.

If you need help tracing a charge, share the request ID and time with the admin. There’s no need to send a screenshot or any part of the key.

## Shared Claude Code Project Settings

To have Claude Code ask before running a command such as git push origin main, add this rule to `.claude/settings.json` in the repository root:

```json
{
  "permissions": {
    "ask": ["Bash(git push *)"]
  }
}
```

If the file already contains an ask list under permissions, append "Bash(git push *)" to that list. Keep the other rules and review the change before committing:

```bash
git status --short -- .claude/settings.json
git diff -- .claude/settings.json
```

If git status shows ??, open the file directly because git diff skips untracked files. For staged changes, run git diff `--cached` -- `.claude/settings.json`.

Claude Code asks for confirmation when a Bash command matches the git push rule. The Git host still controls who can push to the branch.

## Claude Code API Key Limits and Member Budgets

A developer can use orders-cli to review code in the orders repository and billing-cli to review billing changes. Spending on both keys counts toward the same member limit. If orders-cli hits its cap first, the developer can keep using billing-cli while the member allowance and organization balance cover the charges.

An admin sets [member limits](https://zenmux.ai/docs/guide/organization.html) in Credits under Manage > Members. A blank field means that limit is off. The table shows when a member who hits a limit can spend again:

| Member limit | When the member can spend again |
|---|---|
| Day | The next calendar day, if the other limits allow it. |
| Week | The next calendar week, if the other limits allow it. |
| Month | The next calendar month, if the other limits allow it. |
| Total | An admin must raise or remove the cumulative cap. It never resets automatically. |

To set limits for one key, open its settings under [Pay As You Go](https://zenmux.ai/docs/guide/pay-as-you-go.html) and turn on Enable Limits:

- Credit Limit: ZenMux rejects further requests on the key once it reaches its spending cap.
- Credit Threshold: ZenMux sends an email when spending reaches the percentage of Credit Limit you set. The alert itself won’t block requests.
- RPM Limit and TPM Limit: RPM caps requests per minute. TPM caps tokens per minute.
- Supported Models: Choose which models the key can call. Include the model you selected in Claude Code.

Claude Code can hit the TPM limit while reviewing a long file, even with credits to spare. Split the review into smaller sections or try again once token usage drops. Raising Credit Limit won’t increase TPM.

## Claude Code API Key Rotation

For a scheduled rotation, keep the old key active while you verify its replacement. If you suspect a leak, disable the exposed key immediately.

### Scheduled replacement

1. Open orders-cli under Manage > Pay As You Go. Check the allowed models, spending cap, rate limits and recent usage.
2. Under the same member account, create orders-cli-next in the same organization. Set its limits and allowed models, then save the new key in your secret manager.
3. Reload `ZENMUX_API_KEY` in the terminal. Restart Claude Code with the full Bash block and repeat the ready prompt. Note the time of the request.
4. If your editor starts Claude Code separately, update the key in the editor’s launch environment and restart the editor. Send the same prompt there and note the time. An editor that was already running may still have the old key.
5. With Data Services on, filter Logs by orders-cli-next. Match the requests to the times you recorded. If one is missing, check orders-cli. Update any client still using the old key and test it again.
6. Check Last Used on orders-cli before disabling it. If the timestamp advances after the switch, find the client or scheduled job still using the old key. After switching all clients and jobs, disable orders-cli. Allow up to 3 minutes for the change to take effect.

### When a member leaves or is removed

When a member leaves or an admin removes them, ZenMux immediately disables all keys they created in that organization. Before a planned departure, check which scheduled reviews and shared jobs use those keys. The next maintainer should switch each job to their own organization key and run it once to verify the change.

## Troubleshooting Claude Code Access

### A login prompt at startup

If you typed claude in the parent shell, the connection settings from the previous subshell won’t apply. Run the entire Bash block again. If the editor prompts you to sign in, check which environment it uses to launch Claude Code.

### A request is missing from the organization log

Check whether Data Services was on when you made the call. Turning it on later won’t restore earlier request details. If it was on, check the active organization and the key’s creator. An admin can filter by member to locate the call.

### Requests fail in one or more repositories

If billing works but orders fails, check whether orders-cli is active and has credit left. Compare the model shown by /model in Claude Code with Supported Models on that key. A recent model change can put the selected model outside the list.

If both keys fail, ask the admin to check Day, Week, Month and Total together. The developer may have reached the cumulative cap with monthly credits still available. If several members lose access at once, check the organization balance.

### An API key was committed to Git

Disable the key immediately and review usage from the earliest time it may have been exposed. Earlier commits can still contain the key after you delete it from the latest version. Follow the repository’s incident procedure to remove those copies.

## Summary

ZenMux is a good fit for companies that pay for Claude Code centrally and set a spending limit for each developer. During rotation, charges on the old key (orders-cli) and the new one (orders-cli-next) count toward the same member limit. Other developers keep their keys and the shared git push rule stays in place.

## FAQ

### Can an admin copy another member’s full API key?

No. ZenMux shows admins the key entry and its creator. Only the member who created the key can copy its full value.

### Should I store a Claude Code API key in a private repository?

No. Anyone with read access could retrieve the key from Git history. Store it in a secret manager and commit the shared project settings.

### Does a new key reset my monthly allowance?

No. ZenMux counts spending across all your keys in the same organization. Your replacement key draws on the remaining monthly allowance.

### Can a developer with the Member role see another member’s requests?

No. Members see their own activity. ZenMux admins can view organization-wide logs and filter requests by member.

### Does quitting Claude Code clear the key from my terminal?

No. If you loaded `ZENMUX_API_KEY` in the parent shell, the variable stays there until you run unset `ZENMUX_API_KEY` or close that shell.

### How do I set a separate budget for a second repository?

Create a separate ZenMux organization key for that repository and set its Credit Limit. Each key has its own cap, while the member limit covers spending across both repositories.
