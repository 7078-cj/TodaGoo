
import React, { useCallback, useEffect, useState } from 'react'

import {
    ChevronLeft,
    ChevronRight,
    Loader2,
    RefreshCw,
} from 'lucide-react'

import { Button } from '@/components/ui/button'

import {
    getUserReports,
    getUserBookings,
} from '../../api/incident_reports'

import { Link } from 'react-router-dom'

function formatRoles(roles) {
    if (Array.isArray(roles)) {
        return roles
            .map(role => role.replaceAll('_', ' '))
            .join(', ')
    }

    return roles?.replaceAll('_', ' ') || 'N/A'
}

function formatDate(date) {
    if (!date) return 'N/A'

    return new Date(date).toLocaleString()
}

function formatStatus(status) {
    return status?.replaceAll('_', ' ') || 'N/A'
}

function PaginatedSection({
    title,
    fetchData,
    renderItem,
    emptyMessage,
}) {
    const [items, setItems] = useState([])
    const [page, setPage] = useState(1)
    const [count, setCount] = useState(0)
    const [hasNext, setHasNext] = useState(false)
    const [hasPrevious, setHasPrevious] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const loadData = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const response = await fetchData({ page })
            const data = response.data ?? response

            setItems(data.results ?? [])
            setCount(data.count ?? 0)
            setHasNext(Boolean(data.next))
            setHasPrevious(Boolean(data.previous))
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Failed to load data.'
            )

            setItems([])
            setCount(0)
            setHasNext(false)
            setHasPrevious(false)
        } finally {
            setLoading(false)
        }
    }, [fetchData, page])

    useEffect(() => {
        loadData()
    }, [loadData])

    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="font-semibold">{title}</h3>

                <span className="text-xs text-muted-foreground">
                    {count} total
                </span>
            </div>

            {loading ? (
                <div className="flex justify-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            ) : error ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 p-5 text-center">
                    <p className="text-sm text-destructive">
                        {error}
                    </p>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={loadData}
                    >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Retry
                    </Button>
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                    <p className="text-sm text-muted-foreground">
                        {emptyMessage}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {items.map(item => (
                        <div key={item.id}>
                            {renderItem(item)}
                        </div>
                    ))}
                </div>
            )}

            <div className="flex items-center justify-between border-t pt-4">
                <span className="text-xs text-muted-foreground">
                    Page {page}
                </span>

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!hasPrevious || loading}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!hasNext || loading}
                        onClick={() => setPage(p => p + 1)}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </section>
    )
}

function ReportCard({ report }) {
    return (
        <Link
            to={`/toda/reports?search=${report.id}`}
            className="block space-y-3 rounded-lg border p-4 transition-colors hover:bg-muted/50"
        >
            <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                    Report #{report.id}
                </span>

                <span className="rounded-full bg-muted px-2 py-1 text-xs capitalize">
                    {formatStatus(report.status)}
                </span>
            </div>

            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span className="capitalize">
                    {formatStatus(report.incident_types)}
                </span>

                <span>•</span>

                <span className="capitalize">
                    {formatStatus(report.severity)}
                </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <p className="text-xs text-muted-foreground">
                        Booking
                    </p>

                    <p className="text-sm font-medium">
                        #{report.booking_id}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-muted-foreground">
                        Involved as
                    </p>

                    <p className="text-sm font-medium capitalize">
                        {formatRoles(report.involved_as)}
                    </p>
                </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t pt-3">
                <span className="text-xs text-muted-foreground">
                    {formatDate(report.created_at)}
                </span>

                <span className="text-xs capitalize text-muted-foreground">
                    {formatStatus(report.verdict)}
                </span>
            </div>
        </Link>
    )
}

function BookingCard({ booking }) {
    return (
        <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                    Booking #{booking.id}
                </span>

                <span className="rounded-full bg-muted px-2 py-1 text-xs capitalize">
                    {formatStatus(booking.status)}
                </span>
            </div>

            <div className="flex items-center justify-between">
                <span className="text-sm capitalize text-muted-foreground">
                    {booking.type}
                </span>

                <span className="text-sm font-semibold">
                    ₱{Number(booking.price).toLocaleString()}
                </span>
            </div>

            <div className="space-y-3 text-sm">
                <div>
                    <p className="text-xs font-medium text-muted-foreground">
                        Pickup
                    </p>

                    <p>{booking.start_address || 'N/A'}</p>
                </div>

                <div>
                    <p className="text-xs font-medium text-muted-foreground">
                        Destination
                    </p>

                    <p>{booking.end_address || 'N/A'}</p>
                </div>

                {booking.passenger && (
                    <div>
                        <p className="text-xs font-medium text-muted-foreground">
                            Passenger
                        </p>

                        <p>{booking.passenger}</p>
                    </div>
                )}
            </div>

            <p className="border-t pt-3 text-xs text-muted-foreground">
                {formatDate(booking.created_at)}
            </p>
        </div>
    )
}

function UserActivitySection({ userId, section = 'all' }) {
    const fetchReports = useCallback(
        params => getUserReports(userId, params),
        [userId]
    )

    const fetchBookings = useCallback(
        params => getUserBookings(userId, params),
        [userId]
    )

    if (!userId) return null

    return (
        <div className="space-y-6">
            {(section === 'reports' || section === 'all') && (
                <PaginatedSection
                    key={`${userId}-reports`}
                    title="Incident Reports"
                    fetchData={fetchReports}
                    emptyMessage="No incident reports found."
                    renderItem={report => (
                        <ReportCard report={report} />
                    )}
                />
            )}

            {(section === 'bookings' || section === 'all') && (
                <PaginatedSection
                    key={`${userId}-bookings`}
                    title="Booking History"
                    fetchData={fetchBookings}
                    emptyMessage="No bookings found."
                    renderItem={booking => (
                        <BookingCard booking={booking} />
                    )}
                />
            )}
        </div>
    )
}

export default UserActivitySection
