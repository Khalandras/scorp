import { getLedgerGraphRevision } from "@/lib/ledger/graph-revision";
import { assertLedgerGraphApiAccess } from "@/lib/ledger/require-ledger-api";

const TICK_MS = 900;
const HEARTBEAT_EVERY = 12;

export async function GET(request: Request) {
  if (!(await assertLedgerGraphApiAccess())) {
    return new Response(null, { status: 404 });
  }

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      let lastRevision = "";
      let tick = 0;

      const send = (payload: object) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      const loop = async () => {
        if (closed || request.signal.aborted) return;
        try {
          const revision = await getLedgerGraphRevision();
          tick += 1;
          if (revision !== lastRevision) {
            const isFirst = lastRevision === "";
            lastRevision = revision;
            send({ type: isFirst ? "hello" : "graph", revision });
          } else if (tick % HEARTBEAT_EVERY === 0) {
            send({ type: "ping", revision });
          }
        } catch {
          closed = true;
          controller.close();
          return;
        }
        setTimeout(() => void loop(), TICK_MS);
      };

      void loop();

      request.signal.addEventListener("abort", () => {
        closed = true;
        try {
          controller.close();
        } catch {
          /* ignore */
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-cache",
      Connection: "keep-alive",
    },
  });
}