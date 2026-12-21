import React, { useState } from 'react'

export function useDeleteBoundary(deleteRequest, onDeleted) {
    const [deleteError, setDeleteError] = useState(null)

    const handleDelete = async (id) => {
        setDeleteError(null)

        try {
            await deleteRequest(id)
            await onDeleted()
        } catch (err) {
            // handleError in utils/requests puts the response fields on err
            setDeleteError({
                message: err.related_objects
                    ? 'This boundary is still in use. Reassign or remove these records first:'
                    : err.error || err.detail || 'Failed to delete boundary.',
                related: Object.entries(err.related_objects ?? {}),
            })
        }
    }

    const clearError = () => setDeleteError(null)

    return { handleDelete, deleteError, clearError }
}

export default function DeleteBoundaryError({ error, onClose }) {
    if (!error) return null

    return (
        <div
            role="alert"
            className="mx-6 mb-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700"
        >
            <div className="flex items-start justify-between gap-3">
                <p className="font-medium">{error.message}</p>

                <button type="button" onClick={onClose} aria-label="Dismiss error">
                    ✕
                </button>
            </div>

            {error.related.length > 0 && (
                <ul className="mt-2 list-disc pl-5">
                    {error.related.map(([model, count]) => (
                        <li key={model}>
                            {model.replace(/([a-z])([A-Z])/g, '$1 $2')}: {count}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}