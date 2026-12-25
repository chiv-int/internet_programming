# Week 12 Extra Practice Answers

Name: Chiv Inthera
Student ID: p20240019

## 202 Accepted

`202 Accepted` means the API accepted and queued the print job, but it does not promise that printing has finished. Waiting until printing completes would hold the HTTP request open for slow pages and retries, risking proxy timeouts and blocking the client even though the work can happen in the background.

## Loading the live list

The page opens the stream first so an open connection can receive changes, then loads the current list. Loading the list first could miss a job or status change before the stream is opened. The store compares versions because the stream and list can arrive on separate connections, and a newer copy must not be replaced by an older copy that arrives later.

## SSE versus WebSockets

SSE is enough here because the server only needs to push job updates to each browser and the browser never sends data over the same stream. WebSockets would be preferable for bidirectional interactions such as clients sending print commands or cancellation commands continuously over the same connection.

## Exponential backoff

Exponential backoff gives a failing service time to recover and spreads 200 retrying jobs over increasingly longer intervals. Retrying immediately would repeatedly overload a mail server or printer and waste CPU and network or printer capacity.

## API restarts and persistent queues

If the API restarts, all in-memory jobs, including queued and active jobs, are lost. A real queue such as BullMQ with Redis would persist queued jobs and metadata, let another worker resume or retry work after a restart, and provide durable results and retry scheduling.
