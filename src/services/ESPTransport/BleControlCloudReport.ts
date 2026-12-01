/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { BleControlConstants } from "../../utils/constants";

/**
 * Decides when a node's params are reported to the cloud after BLE control.
 *
 * A node controlled over BLE may have no internet, so the app forwards the
 * node's signed params to the cloud. Reading them costs a full chunked read,
 * so reports are delayed and collapsed: several writes in a row produce one
 * report. A report that fails (for example the phone is offline) is kept and
 * sent again when another report reaches the cloud, or when the app calls
 * `retryPendingBleControlCloudReports`.
 */

type SendReport = () => Promise<void>;

const reportTimers = new Map<string, ReturnType<typeof setTimeout>>();
const failedReports = new Map<string, SendReport>();
/** Raised by every clear, so work started before it cannot schedule or keep a report. */
let generation = 0;

/** Token for `scheduleBleControlCloudReport`: take it before the work that leads to a report. */
function bleControlCloudReportGeneration(): number {
  return generation;
}

/**
 * Sends `send` for `nodeId` after `BleControlConstants.CLOUD_REPORT_DELAY_MS`.
 * A newer call for the same node replaces the one still waiting.
 *
 * When the report succeeds, the phone is online, so every failed report is
 * sent again. When it fails, it is kept for a later retry, unless reports
 * were cleared meanwhile or a newer report for the node is already waiting.
 *
 * @param startedIn - Generation taken when the work began. If reports were
 *   cleared since (the user logged out), nothing is scheduled.
 */
function scheduleBleControlCloudReport(
  nodeId: string,
  send: SendReport,
  startedIn: number = generation
): void {
  if (startedIn !== generation) {
    return;
  }
  const waiting = reportTimers.get(nodeId);
  if (waiting) {
    clearTimeout(waiting);
  }
  failedReports.delete(nodeId);
  reportTimers.set(
    nodeId,
    setTimeout(() => {
      reportTimers.delete(nodeId);
      send().then(
        () => {
          if (startedIn === generation) {
            retryPendingBleControlCloudReports();
          }
        },
        () => {
          if (startedIn === generation && !reportTimers.has(nodeId)) {
            failedReports.set(nodeId, send);
          }
        }
      );
    }, BleControlConstants.CLOUD_REPORT_DELAY_MS)
  );
}

/**
 * Schedules again every report that failed. The SDK calls it when a report
 * reaches the cloud; an app that watches connectivity can call it sooner.
 */
function retryPendingBleControlCloudReports(): void {
  const failed = Array.from(failedReports.entries());
  failedReports.clear();
  failed.forEach(([nodeId, send]) =>
    scheduleBleControlCloudReport(nodeId, send)
  );
}

/** Drops every waiting and failed report, for example on logout. */
function clearBleControlCloudReports(): void {
  generation += 1;
  reportTimers.forEach((timer) => clearTimeout(timer));
  reportTimers.clear();
  failedReports.clear();
}

export {
  bleControlCloudReportGeneration,
  clearBleControlCloudReports,
  retryPendingBleControlCloudReports,
  scheduleBleControlCloudReport,
};
