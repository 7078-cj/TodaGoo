import React, { useState } from 'react'
import colors from '../constants/colors'
import TableRow from './Table/TableRow'
import DriverProfileModal from './profileModal/DriverProfileModal'
import PassengerProfileModal from './profileModal/PassengerProfileModal'
import { TABLE_COLUMNS } from './Table/tableColumns'

const PROFILE_MODALS = {
    driver: DriverProfileModal,
    passenger: PassengerProfileModal,
}

// "Drivers", "driver " -> "driver". Falls back to guessing from the row's data.
function resolveRole(role, item) {
    const normalized = String(role ?? '').trim().toLowerCase().replace(/s$/, '')
    if (PROFILE_MODALS[normalized]) return normalized

    if (item?.driver_profile || item?.vehicle_plate) return 'driver'
    if (item?.passenger_profile || item?.emergency_contact_name) return 'passenger'
    return null
}

export default function Table({
    role,               // "driver" | "passenger" (optional, guessed from the data if missing)
    row,                // optional: override the header labels
    dataRender,         // optional: override the column config
    list = [],
    loading,
    onToggleBlacklist,  // async (user, shouldBlacklist) => void
    onEdit = null,      // (item) => void, no edit button if null
    onDelete = null,    // (item) => void, no delete button if null
    isModal = true
}) {
    const [selected, setSelected] = useState(null)
    const [selectedRole, setSelectedRole] = useState(null)
    const [profileOpen, setProfileOpen] = useState(false)

    const normalizedRole = resolveRole(role, list[0])
    const columns = dataRender ?? TABLE_COLUMNS[normalizedRole] ?? []
    const baseHeaders = row ?? columns.map((c) => c.label)
    const headers = onEdit || onDelete ? [...baseHeaders, 'Actions'] : baseHeaders

    const openProfile = (item) => {
        const itemRole = resolveRole(role, item)
        if (!itemRole) {
            console.warn('Table: could not tell if this row is a driver or passenger', item)
            return
        }
        setSelected(item)
        setSelectedRole(itemRole)
        setProfileOpen(true)
    }

    const ProfileModal = PROFILE_MODALS[selectedRole]

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ color: colors.dark }}>
                <thead>
                    <tr
                        style={{
                            backgroundColor: colors.secondary,
                            color: colors.onPrimary,
                        }}
                    >
                        {headers.map((label, i) => (
                            <th
                                key={i}
                                className={`px-4 py-3 text-left font-medium whitespace-nowrap ${
                                    i === 0 ? 'rounded-l-xl pl-6' : ''
                                } ${i === headers.length - 1 ? 'rounded-r-xl' : ''}`}
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={headers.length} className="py-10 text-center opacity-60">
                                Loading...
                            </td>
                        </tr>
                    ) : list.length === 0 ? (
                        <tr>
                            <td colSpan={headers.length} className="py-10 text-center opacity-60">
                                No records found.
                            </td>
                        </tr>
                    ) : (
                        list.map((item) => (
                            <TableRow
                                key={item.id}
                                item={item}
                                columns={columns}
                                onView={openProfile}
                                onEdit={onEdit}
                                onDelete={onDelete}
                            />
                        ))
                    )}
                </tbody>
            </table>
            

            {ProfileModal && isModal && (
                <ProfileModal
                    open={profileOpen}
                    onOpenChange={setProfileOpen}
                    user={selected}
                    onToggleBlacklist={onToggleBlacklist}
                />
            )}
        </div>
    )
}