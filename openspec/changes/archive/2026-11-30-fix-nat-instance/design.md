# Design

## Context

What AWS recorded for the failed deploy of 2026-11-30:

- 10:37 UTC, NAT instance console: the kernel killed `yum install iptables-services` for lack of memory. `iptables` was then missing, so no forwarding rule was added. The instance still counted as created.
- 10:48 UTC: the migrate function failed with a connection timeout, and the rollback began.
- 11:03 UTC: detaching the internet gateway failed after 15 minutes. The NAT instance was terminated only at 11:07, because the template states no order between them.

When it was killed, `yum` held about 160 MB in memory and 355 MB in compressed swap.

## Goals / Non-Goals

**Goals:** a NAT instance that finishes its setup, isn't reachable from the internet, and can be rolled back.

**Non-Goals:** high availability, a managed gateway, hardening beyond the security group.

## Decisions

### 1. `t4g.micro`

Twice the memory, same family and price order: about USD 10 per month instead of 7, with its public address and disk.

_Alternatives:_ a swap file on the nano costs nothing more but adds setup code to maintain and slows the boot. `t4g.small` adds about USD 6 more. A managed NAT Gateway costs about USD 37.

### 2. Only the VPC may send it traffic

`defaultAllowedTraffic: OUTBOUND_ONLY` removes CDK's rule for `0.0.0.0/0`. The existing rule for the VPC's range stays. Replies to outgoing connections are allowed anyway, because security groups are stateful.

### 3. An explicit dependency

The instance depends on `internetConnectivityEstablished` of its public subnet, the CDK handle for the default route. The route already depends on the gateway attachment, so one dependency fixes both orders: setup starts with internet access, and deletion removes the instance first.

## Risks / Trade-offs

- **[Risk] 1 GB might not be enough.** → The numbers above fit, but only a deploy proves it. If it fails, the console output shows it again and the next step is `t4g.small`.
- **[Risk] A NAT instance that fails its setup still counts as created.** → The migrate function fails the deploy in that case, as it did. Failing earlier would need a signal from the instance; left out (YAGNI).
- **[Risk] The instance installs a package from the internet at boot.** → Accepted: a prebuilt image would have to be maintained.
- **[Trade-off] The estimate becomes about USD 23–28 per month**, so the alert at USD 24 may fire in a full month. The budget only notifies, so it stays.

## Migration Plan

The failed stack was deleted, so the next deploy creates everything again. After it, check in order: the stack is complete, the NAT console shows no memory error, and the site and API answer. Rollback is reverting the PR.

## Open Questions

None.
