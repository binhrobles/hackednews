## Hacked News

[hn.binhrobles.com](https://hn.binhrobles.com)

Just another Hacker News remix, for learning. Wanted to see historically popular posts.

Consists of 3 pieces:

- [Remix](/app) acting as the client + client APIs
- [A Lambda](/packages/functions/liveDataFetch.ts) for periodically fetching the HN front page
- [A Lambda](/packages/functions/historicalDataFetch.ts) for loading in bulk historical data

Tech used:

- [Remix](https://remix.run)
- [Tailwind w/ DaisyUI](https://daisyui.com)
- [SST](https://sst.dev) for local dev + deployment
- [Hacker News API](https://github.com/HackerNews/API) for live data
- [hckrnews.com](https://hckrnews.com) endpoints for pulling historical data

## Deploy

[`.github/workflows/deploy.yml`](/.github/workflows/deploy.yml) runs `sst diff` on PRs and `sst deploy` on pushes to `master` (or manual dispatch), stage `binhrobles`. It assumes an AWS role via GitHub OIDC.

One-time AWS setup (account `152014527758`, run with admin creds):

```bash
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com

aws iam create-role --role-name hackednews-github-deploy \
  --assume-role-policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Principal": { "Federated": "arn:aws:iam::152014527758:oidc-provider/token.actions.githubusercontent.com" },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": { "token.actions.githubusercontent.com:aud": "sts.amazonaws.com" },
        "StringLike": { "token.actions.githubusercontent.com:sub": [
          "repo:binhrobles/hackednews:ref:refs/heads/master",
          "repo:binhrobles/hackednews:pull_request"
        ] }
      }
    }]
  }'

aws iam attach-role-policy --role-name hackednews-github-deploy \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess

gh variable set AWS_DEPLOY_ROLE_ARN \
  --body arn:aws:iam::152014527758:role/hackednews-github-deploy
```
