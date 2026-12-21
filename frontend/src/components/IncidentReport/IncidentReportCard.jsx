import React from 'react'
import { AlertTriangle, FileText, PackageSearch, CircleAlert } from 'lucide-react'
import { reportStatusLabel, reportStatusStyle } from '../../constants/reportStatuses';
import { SEVERITY_STYLES, VERDICT_STYLES, verdictLabel } from '../../constants/reportChoices';
import colors from '../../constants/colors'; // adjust path

// Icon + tint per incident type. Adjust the keys to match your incident_types values.
function typeIcon(type = "") {
    if (type.includes("reckless")) return { Icon: AlertTriangle, color: '#7B1FA2', bg: '#F3E8FF' }
    if (type.includes("overcharg")) return { Icon: FileText, color: colors.primary, bg: '#FFF1E6' }
    if (type.includes("lost")) return { Icon: PackageSearch, color: colors.secondary, bg: '#E6F4EE' }
    return { Icon: CircleAlert, color: colors.primary, bg: '#FFF1E6' }
}

const titleCase = (s = "") =>
    s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

export const reportCode = (report) => `IR-${String(report.id).padStart(3, "0")}`
export const reportTitle = (report) => `${titleCase(report.incident_types)} | ${reportCode(report)}`

function reporterName(report) {
    const p = report.reporter ?? report.booking?.passenger
    if (!p) return "Unknown"
    return typeof p === "string" ? p : `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim()
}

const Pill = ({ className = "", children }) => (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${className}`}>
        {children}
    </span>
)

export default function IncidentReportCard({ report, selected, onViewDetails }) {
    const { Icon, color, bg } = typeIcon(report.incident_types)
    const tags = report.tags ?? []
    const severity = report.severity?.toLowerCase() ?? ""
    const verdict = report.verdict ?? "undetermined"

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={() => onViewDetails(report)}
            onKeyDown={(e) => e.key === "Enter" && onViewDetails(report)}
            className="flex items-center gap-4 rounded-xl border px-4 py-3 cursor-pointer transition-shadow hover:shadow-md"
            style={{
                backgroundColor: colors.surface,
                borderColor: selected ? colors.secondary : colors.border,
                boxShadow: selected ? `0 0 0 2px ${colors.secondary}` : undefined,
            }}
        >
            {/* Type icon */}
            <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                style={{ backgroundColor: bg, borderColor: color }}
            >
                <Icon className="h-5 w-5" style={{ color }} />
            </div>

            {/* Title, meta, tags */}
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold" style={{ color: colors.dark }}>
                    {reportTitle(report)}
                </p>
                <p className="text-xs text-gray-500">
                    {new Date(report.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    {" • "}Reporter: {reporterName(report)}
                </p>
                {tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                            <Pill key={tag} className="bg-orange-50 text-orange-700 ring-orange-300">
                                {titleCase(tag)}
                            </Pill>
                        ))}
                    </div>
                )}
            </div>

            {/* Severity, verdict, status */}
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                {severity && (
                    <Pill className={SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.minor}>
                        {titleCase(severity)}
                    </Pill>
                )}
                <Pill className={VERDICT_STYLES[verdict] ?? VERDICT_STYLES.undetermined}>
                    {verdictLabel(verdict)}
                </Pill>
                <Pill className={reportStatusStyle(report.status)}>
                    {reportStatusLabel(report.status)}
                </Pill>
            </div>
        </div>
    )
}