export const SEVERITY_CHOICES = [
    { value: 'minor', label: 'Minor' },
    { value: 'moderate', label: 'Moderate' },
    { value: 'severe', label: 'Severe' },
]

export const SEVERITY_STYLES = {
    severe: 'bg-orange-50 text-orange-700 ring-orange-300',
    moderate: 'bg-blue-50 text-blue-700 ring-blue-300',
    minor: 'bg-gray-50 text-gray-600 ring-gray-300',
}

export const VERDICT_CHOICES = [
    { value: 'driver_fault', label: 'Driver at fault' },
    { value: 'passenger_fault', label: 'Passenger at fault' },
    { value: 'no_fault', label: 'No one at fault' },
    { value: 'undetermined', label: 'Undetermined' },
]

export const VERDICT_STYLES = {
    driver_fault: 'bg-red-50 text-red-700 ring-red-300',
    passenger_fault: 'bg-amber-50 text-amber-700 ring-amber-300',
    no_fault: 'bg-green-50 text-green-700 ring-green-300',
    undetermined: 'bg-gray-50 text-gray-600 ring-gray-300',
}

export const verdictLabel = (value) =>
    VERDICT_CHOICES.find((c) => c.value === value)?.label ?? 'Undetermined'