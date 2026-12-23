# TRADEVEX prototype

A responsive, browser-only prototype with separate customer and administrator dashboards. It uses simulated balances and deposit activity for BTC, ETH and USDT.

## Public preview

After GitHub Pages deploys and the domain's DNS is configured, the site will be available at:

https://www.tradevexx.com/

At your DNS provider, add a CNAME record with host `www` pointing to `tom56677.github.io`.

## Run locally

From this directory, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Demo access

- Customer: `demo@tradevex.demo` / `Demo123!`
- Administrator: `admin@tradevex.demo` / `Admin123!`

New customer registrations start pending and can be approved or rejected from the administrator dashboard.

## Prototype limitations

This is a static demo, not a production service. All data and sessions are stored in each visitor's browser, so registrations and approvals are not shared across visitors. The administrator login is only a demo flow and is not server-side authentication or access control. Do not use real accounts, passwords, deposits, cryptocurrency, or financial information.
