// Columns per role. `accessor` supports dotted paths (e.g. "driver_profile.rating").
// Avatar columns read the first name from `accessor` and the last name from `last_name`.

const reports = [
    { label: 'Reports', accessor: 'reports_count' },
]

export const TABLE_COLUMNS = {
    driver: [
        {
            label: 'Name',
            accessor: 'first_name',
            last_name: 'last_name',
            profile_picture: 'driver_profile.profile_picture',
            type: 'avatar',
            className: 'font-medium',
        },
        { label: 'Username', accessor: 'username' },
        { label: 'Contact', accessor: 'driver_profile.contact_number' },
        { label: 'TODA No.', accessor: 'driver_profile.toda_number' },
        { label: 'Plate', accessor: 'driver_profile.vehicle_plate' },
        { label: 'Rating', accessor: 'driver_profile.rating' },
        { label: 'Status', accessor: 'driver_profile.status', className: 'capitalize' },
        ...reports,
        { label: 'At fault', accessor: 'driver_fault_count' },
    ],

    passenger: [
        {
            label: 'Name',
            accessor: 'first_name',
            last_name: 'last_name',
            profile_picture: 'passenger_profile.profile_picture',
            type: 'avatar',
            className: 'font-medium',
        },
        { label: 'Username', accessor: 'username' },
        { label: 'Contact', accessor: 'passenger_profile.contact_number' },
        { label: 'Address', accessor: 'passenger_profile.address' },
        { label: 'Emergency contact', accessor: 'passenger_profile.emergency_contact_name' },
        { label: 'Rating', accessor: 'passenger_profile.rating' },
        { label: 'Status', accessor: 'passenger_profile.status', className: 'capitalize' },
        ...reports,
        { label: 'At fault', accessor: 'passenger_fault_count' },
    ],
}