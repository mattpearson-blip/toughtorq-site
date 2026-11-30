import type { Metadata } from "next";

import HydraulicTorqueWrenchesPage from "../../products/hydraulic-torque-wrenches/page";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Hydraulic Torque Wrench Information Hub Pilot",
  description:
    "Private ToughTorq pilot showing the detailed manufacturer information-hub direction and current catalog-image treatment.",
  robots: { index: false, follow: false },
};

export default function HydraulicTorqueWrenchInformationHubPilot() {
  return (
    <div className={styles.pilot}>
      <section className={styles.reviewBanner}>
        <div className={styles.reviewInner}>
          <p className={styles.reviewLabel}>Private Direction Pilot</p>
          <h1>ToughTorq as the technical information hub</h1>
          <p>
            This preview preserves the full manufacturer-level model tables,
            dimensions, compatibility guidance, and downloads. The two product
            photos shown below are the current 900 × 675 catalog-derived images
            displayed at real website size so their quality can be judged before
            they are adopted more broadly.
          </p>
        </div>
      </section>

      <HydraulicTorqueWrenchesPage />
    </div>
  );
}
