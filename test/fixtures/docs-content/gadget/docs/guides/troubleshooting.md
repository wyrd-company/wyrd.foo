---
title: Troubleshooting
product: gadget
---

Most problems come from a port that is already in use.

## The port is in use

Set another port in `gadget.toml`.[^config] Restart the service after changing it.[^restart]

[^config]: Edit the configuration file in the service's working directory.

[^restart]: Restart the service from the same working directory.[^config]
