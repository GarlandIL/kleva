import { runSimulation } from "./simulate.js";

const summary = runSimulation(1000);
console.log("Kleva Synthetic Student Simulation (n=" + summary.students + ")");
console.log("  Mean diagnostic items:   ", summary.meanDiagnosticItems);
console.log("  Ability correlation (r): ", summary.overallCorrelation);
console.log("  Adaptive weak gain (%):  ", summary.adaptiveWeakGain);
console.log("  Random weak gain (%):    ", summary.randomWeakGain);
