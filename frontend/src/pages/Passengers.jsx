import React, { useEffect, useState } from 'react'
import {
    getPassengerList,
    blackListPassenger,
    unBlackListPassenger,
} from '../api/passenger'

import Table from '../components/Table'
import Pagination from '../components/Pagination'
import SearchFilter from '../components/SearchFilter'

export default function Passengers() {
    const [passengers, setPassengers] = useState([])

    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)

    const [loading, setLoading] = useState(false)
    const [actionLoadingId, setActionLoadingId] = useState(null)

    const [search, setSearch] = useState('')
    const [minRating, setMinRating] = useState('')
    const [maxRating, setMaxRating] = useState('')
    const [faultCount, setFaultCount] = useState('')
    const [blacklistedOnly, setBlacklistedOnly] = useState(false)

    const fetchPassengers = async (currentPage = page) => {
        try {
            setLoading(true)

            const params = new URLSearchParams()

            if (search) params.append('search', search)
            if (minRating) params.append('min_rating', minRating)
            if (maxRating) params.append('max_rating', maxRating)
            if (faultCount) params.append('fault_count', faultCount)
            if (blacklistedOnly) params.append('blacklisted', 'true')
            params.append('page', currentPage)

            const res = await getPassengerList(params.toString())

            setPassengers(res.results || [])
            setTotalPages(Math.max(1, Math.ceil((res.count || 0) / 10)))
        } catch (err) {
            console.error('Failed to fetch passengers:', err)
        } finally {
            setLoading(false)
        }
    }

    const handleEdit = async (passenger) => {
        const isBlacklisted =
            passenger.passenger_profile.status === 'BLACKLISTED'

        const fullName = `${passenger.first_name} ${passenger.last_name}`

        const confirmMsg = isBlacklisted
            ? `Remove ${fullName} from the blacklist?`
            : `Blacklist ${fullName}?`

        if (!window.confirm(confirmMsg)) return

        try {
            setActionLoadingId(passenger.id)

            if (isBlacklisted) {
                await unBlackListPassenger(passenger.id)
            } else {
                await blackListPassenger(passenger.id)
            }

            await fetchPassengers(page)
        } catch (err) {
            console.error(err)
            alert('Failed to update passenger status.')
        } finally {
            setActionLoadingId(null)
        }
    }

    // Fetch (debounced) when the page or any filter changes
    useEffect(() => {
        const handler = setTimeout(() => fetchPassengers(page), 300)
        return () => clearTimeout(handler)
    }, [page, search, minRating, maxRating, faultCount, blacklistedOnly])

    // Changing a filter goes back to page 1
    const onFilter = (setter) => (value) => {
        setter(value)
        setPage(1)
    }

    return (
        <div className="flex flex-col gap-4 p-4">
            {/* Search and filters */}
            <div className="flex items-center gap-2 flex-wrap">
                <SearchFilter
                    search={search}
                    setSearch={onFilter(setSearch)}
                    placeholder="Search for Passengers....."
                />

                <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={minRating}
                    onChange={(e) => onFilter(setMinRating)(e.target.value)}
                    placeholder="Min rating"
                    className="px-3 py-2 text-sm rounded-lg border bg-background w-28"
                />

                <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={maxRating}
                    onChange={(e) => onFilter(setMaxRating)(e.target.value)}
                    placeholder="Max rating"
                    className="px-3 py-2 text-sm rounded-lg border bg-background w-28"
                />

                <select
                    value={faultCount}
                    onChange={(e) => onFilter(setFaultCount)(e.target.value)}
                    aria-label="At-fault count"
                    className="px-3 py-2 text-sm rounded-lg border bg-background"
                >
                    <option value="">All at-fault counts</option>
                    <option value="1">1 at fault</option>
                    <option value="2">2 at fault</option>
                    <option value="3">3+ at fault</option>
                </select>

                <label className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={blacklistedOnly}
                        onChange={(e) => onFilter(setBlacklistedOnly)(e.target.checked)}
                    />
                    Blacklisted only
                </label>
            </div>

            {/* Passenger table */}
            <Table
                row={['First Name', 'Last Name', 'Status', 'At Fault', '']}
                list={passengers}
                loading={loading}
                role="passenger"
                onToggleBlacklist={handleEdit}
                dataRender={[
                    {
                        accessor: 'first_name',
                        className: 'px-4 py-2 font-medium',
                        type: 'avatar',
                        profile_picture: 'passenger_profile.profile_picture',
                    },
                    { accessor: 'last_name', className: 'px-4 py-2 font-mono' },
                    { accessor: 'passenger_profile.status', className: 'px-4 py-2 capitalize' },
                    { accessor: 'passenger_fault_count', className: 'px-4 py-2' },
                ]}
                handleEdit={handleEdit}
                actionLoadingId={actionLoadingId}
            />

            {/* Pagination */}
            <Pagination page={page} setPage={setPage} totalPages={totalPages} />
        </div>
    )
}