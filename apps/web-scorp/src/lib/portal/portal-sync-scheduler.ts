export type PortalSyncLane = "ledger" | "portal";

type TickFn = () => void | Promise<void>;

class PortalSyncSchedulerImpl {
  private ledgerTick: TickFn | null = null;
  private portalTick: TickFn | null = null;
  private lane: PortalSyncLane = "portal";
  private paused = false;

  setLane(lane: PortalSyncLane) {
    this.lane = lane;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  registerLedgerPoll(tick: TickFn | null) {
    this.ledgerTick = tick;
  }

  registerPortalPoll(tick: TickFn | null) {
    this.portalTick = tick;
  }

  async runDueTicks() {
    if (this.paused) return;
    if (this.lane === "ledger") {
      await this.ledgerTick?.();
      return;
    }
    await this.portalTick?.();
  }
}

export const portalSyncScheduler = new PortalSyncSchedulerImpl();

export function registerLedgerConstellationPoll(tick: TickFn | null) {
  portalSyncScheduler.registerLedgerPoll(tick);
}

export const LEDGER_POLL_MS = 13_000;
export const PORTAL_POLL_MS = 15_000;