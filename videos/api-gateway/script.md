# What is an API Gateway?

Status: DRAFT for your review. Edit freely; scene IDs are stable. "A P I" is the spoken form (displays as "API").

## Standard cut (target 60-90 s)

### hook
Every request your app makes passes through one front door. That door is the A P I gateway.

### request
A client sends a G E T request to slash accounts.

### route
The gateway checks the request, then routes it to the accounts service.

### terminal
From the terminal, the client sees one address, and gets account data back.

### reroute
Now the client asks for slash payments. Same address, but the gateway sends it to the payments service instead.

### recap
That is routing: one front door, many services behind it.

## Short cut (target 30-55 s, own hook and payoff)

### short-hook
Your app talks to dozens of services. How does it know where to go?

### short-route
It doesn't. It sends one request to the A P I gateway, and the gateway routes it to the accounts service.

### short-takeaway
One front door, many services. That's an A P I gateway.

## Editorial notes
- Synthetic data only. No third-party logos.
- Pilot voice check: pronunciation of "A P I" and "G E T".
