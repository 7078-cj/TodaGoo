import React, { useEffect, useState } from 'react'
import {
    getTODAGOODriverList,
    blackListTODAGOODriver,
    unBlackListTODAGOODriver,
} from '../api/todagoo_drivers'
import Table from '../components/Table'
import Pagination from '../components/Pagination'
import SearchFilter from '../components/SearchFilter'

export default function TodaGooDrivers() {
    const [drivers, setDrivers] = useState([])
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [loading, setLoading] = useState(false)
    const [actionLoadingId, setActionLoadingId] = useState(null)

    const [deleteTarget, setDeleteTarget] = useState(null)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)

    const [search, setSearch] = useState('')
    const [minRating, setMinRating] = useState('')
    const [maxRating, setMaxRating] = useState('')
    const [faultCount, setFaultCount] = useState('')
    const [blacklistedOnly, setBlacklistedOnly] = useState(false)

    const fetchDrivers = async (currentPage = page) => {
        try {
            setLoading(true)

            const params = new URLSearchParams()

            if (search) params.append('search', search)
            if (minRating) params.append('min_rating', minRating)
            if (maxRating) params.append('max_rating', maxRating)
            if (faultCount) params.append('fault_count', faultCount)
            if (blacklistedOnly) params.append('blacklisted', 'true')
            params.append('page', currentPage)

            const res = await getTODAGOODriverList(params.toString())

            setDrivers(res.results || [])
            setTotalPages(Math.max(1, Math.ceil((res.count || 0) / 10)))
        } catch (err) {
            console.error('Failed to fetch drivers:', err)
        } finally {
            setLoading(false)
        }
    }

    const handleEdit = async (driver) => {
        const isBlacklisted = driver.driver_profile.status === 'BLACKLISTED'
        // [SEC-H6] self-registered drivers start as PENDING; approving sets them ACTIVE
        const isPending = driver.driver_profile.status === 'PENDING'

        const fullName = `${driver.first_name} ${driver.last_name}`

        const confirmMsg = isPending
            ? `Approve ${fullName} as a driver?`
            : isBlacklisted
                ? `Remove ${fullName} from the blacklist?`
                : `Blacklist ${fullName}?`

        if (!window.confirm(confirmMsg)) return

        try {
            setActionLoadingId(driver.id)

            if (isBlacklisted || isPending) {
                await unBlackListTODAGOODriver(driver.id)
            } else {
                await blackListTODAGOODriver(driver.id)
            }

            await fetchDrivers(page)
        } catch (err) {
            console.error(err)
            alert('Failed to update driver status.')
        } finally {
            setActionLoadingId(null)
        }
    }

    // Fetch (debounced) when the page or any filter changes
    useEffect(() => {
        const handler = setTimeout(() => fetchDrivers(page), 300)
        return () => clearTimeout(handler)
    }, [page, search, minRating, maxRating, faultCount, blacklistedOnly])

    // Changing a filter goes back to page 1
    const onFilter = (setter) => (value) => {
        setter(value)
        setPage(1)
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 flex-wrap">
                <SearchFilter
                    search={search}
                    setSearch={onFilter(setSearch)}
                    placeholder="Search for Drivers....."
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

            <Table
                row={['First Name', 'Last Name', 'Status', 'At Fault', '']}
                list={drivers}
                role="driver"
                onToggleBlacklist={handleEdit}
                loading={loading}
                dataRender={[
                    { accessor: 'first_name', className: 'px-4 py-2 font-medium', profile_picture: 'driver_profile.profile_picture' },
                    { accessor: 'last_name', className: 'px-4 py-2 font-mono' },
                    { accessor: 'driver_profile.status', className: 'px-4 py-2 capitalize' },
                    { accessor: 'driver_fault_count', className: 'px-4 py-2' },
                ]}
                handleEdit={handleEdit}
                setDeleteTarget={setDeleteTarget}
                setDeleteOpen={setDeleteModalOpen}
                page={page}
                actionLoadingId={actionLoadingId}
            />

            <Pagination page={page} setPage={setPage} totalPages={totalPages} />
        </div>
    )
}