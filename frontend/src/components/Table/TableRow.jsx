import React from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import colors from '../../constants/colors'
import Avatar from './Avatar'

function getNestedValue(obj, path) {
    if (!path) return undefined
    return path.split('.').reduce((value, key) => value?.[key], obj)
}

function Cell({ item, column, isFirst }) {
    const { accessor, className = '', type, profile_picture, last_name } = column
    const value = getNestedValue(item, accessor)

    let content

    if (type === 'avatar') {
        const image = getNestedValue(item, profile_picture)
        const fullName = [value, last_name ? getNestedValue(item, last_name) : null]
            .filter(Boolean)
            .join(' ')

        content = (
            <div className="flex items-center gap-3">
                <Avatar name={fullName} src={image} />
                <span className={className}>{fullName}</span>
            </div>
        )
    } else {
        content = <span className={className}>{value ?? ''}</span>
    }

    return <td className={`px-4 py-3 ${isFirst ? 'pl-6' : ''}`}>{content}</td>
}

function ActionButton({ label, icon: Icon, className = '', onClick }) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            onClick={(e) => {
                e.stopPropagation() // don't also open the profile modal
                onClick()
            }}
            className={`p-2 rounded-lg hover:bg-black/5 transition cursor-pointer ${className}`}
        >
            <Icon className="w-4 h-4" />
        </button>
    )
}

export default function TableRow({ item, columns = [], onView, onEdit = null, onDelete = null }) {
    return (
        <tr
            onClick={() => onView?.(item)}
            className={`border-b last:border-b-0 hover:bg-black/[0.02] transition ${
                onView ? 'cursor-pointer' : ''
            }`}
            style={{ borderColor: colors.border }}
        >
            {columns.map((column, i) => (
                <Cell key={column.accessor} item={item} column={column} isFirst={i === 0} />
            ))}

            {(onEdit || onDelete) && (
                <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                        {onEdit && (
                            <ActionButton label="Edit" icon={Pencil} onClick={() => onEdit(item)} />
                        )}
                        {onDelete && (
                            <ActionButton
                                label="Delete"
                                icon={Trash2}
                                className="text-destructive"
                                onClick={() => onDelete(item)}
                            />
                        )}
                    </div>
                </td>
            )}
        </tr>
    )
}