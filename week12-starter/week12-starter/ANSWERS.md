# Week 12 Answers

Polling checks the server at fixed intervals, Server-Sent Events provides a one-way server stream over HTTP, and WebSockets provide a persistent bidirectional connection. For a live seat count, I would choose WebSockets or Socket.IO when bidirectional real-time updates are needed because they push changes immediately with low overhead. If Socket.IO cannot be installed, Server-Sent Events would be the better fallback because each server only needs to stream updates to browsers, although it would not support browser-to-server messages over that connection. Polling every 30 seconds is simpler but creates delays and unnecessary requests.

HTTP remains responsible for changing data, while the socket connection only announces already committed changes. This keeps mutation and validation separate from delivery and allows the socket to be replaced or disconnected without changing the API behavior.

An invalid or forged token connects as anonymous because the gateway does not reject the socket. It receives public seat messages but never joins a `user:<id>` room and therefore can never receive private notification messages.

Across two API servers, the organiser's socket room exists only on the server that accepted its connection. A booking handled on another server would emit a notification only on the local Socket.IO server, so it might not reach the organiser. The usual fix is a shared Socket.IO adapter, such as Redis, that distributes rooms and events across server instances.

At 10:59, the hourly cron for 11:00 has not run if the server restarted at 10:59, so those reminders are missed. A persistent job queue can schedule reminder jobs for each event, retain jobs across restarts, retry failures, and run missed work or deduplicate delivery after recovery.
