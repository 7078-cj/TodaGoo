import React, { useState } from 'react'
import {
    updateIncidentReportsStatus,
    updateIncidentReportsSeverity,
    updateIncidentReportsVerdict,
    updateIncidentReportsResolution,
} from '../../api/incident_reports'
import { REPORT_STATUSES } from '../../constants/reportStatuses'
import { SEVERITY_CHOICES, VERDICT_CHOICES } from '../../constants/reportChoices'

const FIELDS = [
    { key: 'status', label: 'Status', choices: REPORT_STATUSES, save: updateIncidentReportsStatus },
    { key: 'severity', label: 'Severity', choices: SEVERITY_CHOICES, save: updateIncidentReportsSeverity },
    { key: 'verdict', label: 'Verdict', choices: VERDICT_CHOICES, save: updateIncidentReportsVerdict },
]

export default function ReportActions({ report, onUpdated }) {
    const [updating, setUpdating] = useState(false)
    const [error, setError] = useState(null)
    const [resolution, setResolution] = useState(report.resolution ?? '')

    const resolutionChanged = resolution.trim() !== (report.resolution ?? '').trim()

    const update = async (key, label, save, value) => {
        setUpdating(true)
        setError(null)
        try {
            const res = await save(report.id, value)
            const data = res?.data ?? res
            // The PATCH response only has the restricted fields, so merge it
            onUpdated({
                ...report,
                [key]: value,
                ...(data && typeof data === 'object' ? data : {}),
            })
        } catch {
            setError(`Failed to update ${label.toLowerCase()}.`)
        } finally {
            setUpdating(false)
        }
    }

    return (
        <div className="rounded-md border border-gray-200 p-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Review</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {FIELDS.map((field) => (
                    <label key={field.key} className="flex flex-col text-[11px] text-gray-400 uppercase tracking-wide">
                        {field.label}
                        <select
                            value={report[field.key] ?? ''}
                            onChange={(e) => update(field.key, field.label, field.save, e.target.value)}
                            disabled={updating}
                            className="mt-1 h-9 rounded-md border border-gray-200 bg-white px-2 text-sm normal-case text-gray-800 disabled:opacity-50"
                        >
                            {!report[field.key] && <option value="" disabled>Not set</option>}
                            {field.choices.map((c) => (
                                <option key={c.value} value={c.value}>{c.label}</option>
                            ))}
                        </select>
                    </label>
                ))}
            </div>

            <label className="mt-3 flex flex-col text-[11px] text-gray-400 uppercase tracking-wide">
                Resolution (visible to the reporter)
                <textarea
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    disabled={updating}
                    rows={3}
                    placeholder="Describe the action taken..."
                    className="mt-1 rounded-md border border-gray-200 p-2 text-sm normal-case text-gray-800 disabled:opacity-50"
                />
            </label>

            <div className="mt-2 flex justify-end">
                <button
                    type="button"
                    onClick={() => update('resolution', 'Resolution', updateIncidentReportsResolution, resolution.trim())}
                    disabled={updating || !resolutionChanged}
                    className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white disabled:opacity-40"
                >
                    Save resolution
                </button>
            </div>

            {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
        </div>
    )
}