// Profile → Reports configuration.

// One entry per backend IncidentReport status (open / relayed_to_mdrrmo / resolved / dismissed).
// `label` is what the badge and filter tab show; rename freely (e.g. "Reviewed").
// "Relayed to MDRRMO": the TODA admin passed the report on to MDRRMO; it's still open.
export const REPORT_STATUSES = [
    { status: "pending", label: "Pending", color: "#B45309" },
    { status: "ongoing", label: "Ongoing", color: "#1D4ED8" },
    { status: "under_review", label: "Under Review", color: "#7E22CE" },
    { status: "resolved", label: "Resolved", color: "#15803D" },
    { status: "relayed_to_mdrrmo", label: "Escalated to MDRRMO", color: "#B91C1C" },
    { status: "dismissed", label: "Dismissed", color: "#4B5563" },
];

// Icon per incident type; anything not listed uses `default`
export const INCIDENT_TYPE_ICONS = {
    accident: "warning-outline",
    reckless_driving: "speedometer-outline",
    harassment: "hand-left-outline",
    overcharging: "receipt-outline",
    lost_item: "briefcase-outline",
    others: "document-text-outline",
    default: "document-text-outline",
};

export const INCIDENT_TYPE_LABELS = {
    accident: "Accident",
    overcharging: "Overcharging",
    reckless_driving: "Reckless Driving",
    harassment: "Harassment",
    lost_item: "Lost Item",
    others: "Others",
};

// "#IR-001"
export const formatReportId = (id) => `#IR-${String(id).padStart(3, "0")}`;

// "Who was involved" (backend INJURED_CHOICES)
export const INJURED_PARTY_LABELS = {
    passenger: "Passenger",
    driver: "Driver",
    others: "Others",
    none: "None",
};

// Optional report tags (backend REPORT_TAGS); shown as chips on the report form and in Report Details
export const REPORT_TAGS = [
    { key: "unsafe", label: "Unsafe" },
    { key: "disrespectful", label: "Disrespectful" },
    { key: "threatening", label: "Threatening" },
];
