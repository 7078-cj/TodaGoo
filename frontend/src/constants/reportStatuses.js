// Incident report statuses (backend IncidentReport.STATUS_CHOICES): label for the badge and the
// status dropdown, and the badge colours. "Relayed to MDRRMO": a TODA admin passed the report on
// to MDRRMO; it stays open until it's resolved or dismissed.
export const REPORT_STATUSES = [
    { value: 'pending', label: 'Pending', style: 'bg-amber-50 text-amber-700 ring-amber-300' },
    { value: 'ongoing', label: 'Ongoing', style: 'bg-blue-50 text-blue-700 ring-blue-300' },
    { value: 'under_review', label: 'Under Review', style: 'bg-purple-50 text-purple-700 ring-purple-300' },
    { value: 'resolved', label: 'Resolved', style: 'bg-green-50 text-green-700 ring-green-300' },
    { value: 'relayed_to_mdrrmo', label: 'Escalated to MDRRMO', style: 'bg-red-50 text-red-700 ring-red-300' },
    { value: 'dismissed', label: 'Dismissed', style: 'bg-gray-50 text-gray-600 ring-gray-300' },
]

const find = (value) => REPORT_STATUSES.find((s) => s.value === value)

export const reportStatusLabel = (value) => find(value)?.label ?? value
export const reportStatusStyle = (value) => find(value)?.style ?? 'bg-gray-50 text-gray-600 ring-gray-300'
